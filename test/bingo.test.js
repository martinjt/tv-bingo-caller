import http from 'node:http';
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server.js';
import { createGame, callerFor, act, publicState } from '../game.js';
import { PACKS, callOf, letterFor } from '../public/calls.js';
import { parsePhrases, readText, toCsv } from '../public/phrases.js';

async function boot(t, opts) {
  const app = createApp(opts);
  await new Promise((r) => app.listen(0, '127.0.0.1', r));
  t.after(() => app.stop());
  return Object.assign(app, { base: `http://127.0.0.1:${app.address().port}` });
}
const make = (base) => fetch(`${base}/api/bingos`, { method: 'POST' }).then((r) => r.json());
const post = (base, g, action, body, token = g.hostKey) => fetch(`${base}/api/bingos/${g.code}/${action}`, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(body ?? {}) });
async function stream(t, url) {
  const c = new AbortController();
  t.after(() => c.abort());
  const res = await fetch(url, { signal: c.signal });
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = '';
  return async () => {
    for (;;) {
      const m = /^data: (.*)\n\n/m.exec(buf);
      if (m) { buf = buf.slice(m.index + m[0].length); return JSON.parse(m[1]); }
      const { value, done } = await reader.read();
      if (done) throw new Error('closed');
      buf += value;
    }
  };
}

test('every pack has 90 different calls with an emoji', () => {
  for (const [id, p] of Object.entries(PACKS)) {
    assert.equal(p.calls.length, 90, id);
    assert.equal(new Set(p.calls.map((c) => c.text)).size, 90, id);
    for (const c of p.calls) { assert.match(c.icon, /\p{Extended_Pictographic}/u, c.text); assert.ok(c.text); }
  }
});

test('a game calls every number once, for 90 and 75 balls', () => {
  const g = createGame('TEST');
  for (const balls of [90, 75]) {
    act(g, 'new', { balls });
    for (let i = 0; i < balls; i++) assert.ok(act(g, 'next', { count: i }));
    assert.equal(act(g, 'next'), false);
    assert.deepEqual([...publicState(g).called].sort((a, b) => a - b), Array.from({ length: balls }, (_, i) => i + 1));
  }
  assert.deepEqual([1, 15, 16, 75].map((n) => letterFor(75, n)), ['B', 'B', 'I', 'O']);
});

test('a double tap calls one number, and undo puts it back', () => {
  const g = createGame('TEST');
  act(g, 'next', { count: 0 });
  assert.equal(act(g, 'next', { count: 0 }), false);
  const [first] = publicState(g).called;
  act(g, 'undo');
  assert.deepEqual(publicState(g).called, []);
  act(g, 'next');
  assert.deepEqual(publicState(g).called, [first]);
});

test('only the phone that made the game can control it, and nobody sees what is coming', async (t) => {
  const { base } = await boot(t);
  const g = await make(base);
  assert.equal((await post(base, g, 'next', {}, 'wrong')).status, 403);
  assert.equal((await post(base, g, 'constructor')).status, 404);
  const s = await (await post(base, g, 'next')).json();
  assert.equal(s.called.length, 1);
  assert.ok(!('order' in s) && !('hostKey' in s));
});

test('a TV follows along', async (t) => {
  const { base } = await boot(t);
  const g = await make(base);
  assert.match(g.code, /^[A-Z]{4}$/);
  const tv = await stream(t, `${base}/api/bingos/${g.code.toLowerCase()}/events?role=tv`);
  assert.equal((await tv()).tvs, 1);
  await post(base, g, 'next');
  assert.equal((await tv()).called.length, 1);
  await post(base, g, 'set', { theme: 'disco', pack: 'tech', voice: 'nope' });
  const s = await tv();
  assert.deepEqual([s.theme, s.pack, s.voice], ['disco', 'tech', 'auto']);
});

test('automatic calling runs on the server and stops for bingo', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { base } = await boot(t);
  const g = await make(base);
  const tv = await stream(t, `${base}/api/bingos/${g.code}/events?role=tv`);
  await tv();
  await post(base, g, 'set', { auto: 5 });
  await tv();
  t.mock.timers.tick(5000);
  assert.equal((await tv()).called.length, 1);
  await post(base, g, 'win', { on: true });
  assert.equal((await tv()).auto, 0);
  t.mock.timers.tick(20000);
  assert.equal((await (await post(base, g, 'repeat')).json()).called.length, 1);
});

test('games survive a restart', async (t) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'bingo-'));
  t.after(() => rm(dataDir, { recursive: true }));
  const one = await boot(t, { dataDir });
  const g = await make(one.base);
  const before = await (await post(one.base, g, 'next')).json();
  await one.stop();
  const two = await boot(t, { dataDir });
  const after = await (await post(two.base, g, 'repeat')).json();
  assert.deepEqual(after.called, before.called);
});

test('the pages have the same addresses as the quiz, at the root or under a path', async (t) => {
  const { base } = await boot(t);
  for (const f of ['', 'host/ABCD', 'tv/abcd', 'tv/CAST', 'app.css', 'tv.css', 'host.js', 'qrcode.js', 'font.woff2', 'fonts/lilita.woff2', 'healthz']) assert.equal((await fetch(`${base}/${f}`)).status, 200, f);
  for (const f of ['server.js', 'host', 'tv', 'host/ABCDE', 'api/bingos/ABCD']) assert.equal((await fetch(`${base}/${f}`)).status, 404, f);
  for (const f of ['', 'host/ABCD', 'tv/ABCD']) assert.match(await (await fetch(`${base}/${f}`)).text(), /class="version">dev</, f);
  assert.match((await fetch(`${base}/`)).headers.get('content-security-policy'), /script-src 'self';/);
  const under = await boot(t, { publicUrl: 'https://example.com/bingo/', version: 'v1.2.3' });
  assert.match(await (await fetch(`${under.base}/bingo/`)).text(), /class="version">v1\.2\.3</);
  const bare = await fetch(`${under.base}/bingo`, { redirect: 'manual' });
  assert.deepEqual([bare.status, bare.headers.get('location')], [308, '/bingo/']);
  for (const f of ['bingo/', 'bingo/host/ABCD', 'bingo/app.css', 'tv/ABCD']) assert.equal((await fetch(`${under.base}/${f}`)).status, 200, f);
  assert.equal((await (await fetch(`${under.base}/bingo/config.json`)).json()).publicUrl, 'https://example.com/bingo');
});

test('no script or style is asked for without its version', async (t) => {
  const { base } = await boot(t, { version: 'v1.2.3' });
  const seen = new Set();
  const visit = async (address) => {
    if (seen.has(address)) return;
    seen.add(address);
    const res = await fetch(address);
    assert.equal(res.status, 200, address);
    assert.equal(res.headers.get('cache-control'), 'private, no-store');
    for (const [, next] of (await res.text()).matchAll(/["']([\w./]*\w\.(?:js|css)(?:\?[^"']*)?)["']/g)) {
      assert.ok(next.endsWith('?v=v1.2.3'), `${next} in ${address}`);
      await visit(new URL(next, address).href);
    }
  };
  for (const page of ['', 'host/ABCD', 'tv/ABCD']) await visit(`${base}/${page}`);
  assert.ok(seen.size > 14, [...seen].join());
});

test('the home page only hears about bingos it has the key for', async (t) => {
  const { base } = await boot(t);
  const [a, b] = [await make(base), await make(base)];
  await post(base, a, 'next');
  const ask = (bingos) => fetch(`${base}/api/bingos/running`, { method: 'POST', body: JSON.stringify({ bingos }) }).then((r) => r.json());
  assert.deepEqual(await ask([null, { code: b.code, hostKey: 'wrong' }, { code: 'ZZZZ', hostKey: 'x' }, a]), { running: [{ code: a.code, name: 'Bingo', called: 1, balls: 90, tvs: 0 }] });
  assert.deepEqual(await ask('nonsense'), { running: [] });
});

test('several bingos run side by side, each with its own set-up', async (t) => {
  const { base } = await boot(t);
  const start = (b) => fetch(`${base}/api/bingos`, { method: 'POST', body: JSON.stringify(b) }).then((r) => r.json());
  const [a, b] = await Promise.all([start({ name: '  Nan\'s   bingo ', theme: 'velvet', pack: 'british', balls: 75, voice: 'here' }), start({ name: 7, theme: 'nope', balls: 12 })]);
  await post(base, a, 'next');
  const see = async (g) => (await fetch(`${base}/api/bingos/${g.code}`)).json();
  const [sa, sb] = [await see(a), await see(b)];
  assert.deepEqual([sa.name, sa.theme, sa.pack, sa.balls, sa.voice, sa.called.length], ["Nan's bingo", 'velvet', 'british', 75, 'here', 1]);
  assert.deepEqual([sb.name, sb.theme, sb.pack, sb.balls, sb.called.length], ['Bingo', 'seaside', 'classic', 90, 0]);
  assert.ok(!('hostKey' in sa) && !('order' in sa));
  assert.equal((await post(base, a, 'next', {}, b.hostKey)).status, 403);
  const tv = await stream(t, `${base}/api/bingos/${a.code}/events?role=tv`);
  await tv();
  assert.equal((await post(base, a, 'delete')).status, 200);
  assert.deepEqual(await tv(), { ended: true });
  assert.equal((await fetch(`${base}/api/bingos/${a.code}`)).status, 404);
  assert.equal((await see(b)).name, 'Bingo');
});

test('lists of calls are read however people write them', () => {
  const read = (s, o) => parsePhrases(s, o).calls;
  const ducks = { icon: '', text: 'Two little ducks' };
  for (const s of ['22, Two little ducks', '22 Two little ducks', '22. Two little ducks', '22 - Two little ducks', '22: Two little ducks', '22\tTwo little ducks', '22|Two little ducks']) assert.deepEqual(read(s), { 22: ducks }, s);
  assert.deepEqual(read('1, 👁️ Kelly\n2, Ducks | 🦆'), { 1: { icon: '👁️', text: 'Kelly' }, 2: { icon: '🦆', text: 'Ducks' } });
  assert.deepEqual(read('Kelly\n\n2 little ducks\nTea, vicar?'), { 1: { icon: '', text: 'Kelly' }, 2: { icon: '', text: '2 little ducks' }, 3: { icon: '', text: 'Tea, vicar?' } });
  assert.deepEqual(read('number,call\r\n7,"Lucky, ""seven"""\r\n8,Gate, garden\r\n', { csv: true }), { 7: { icon: '', text: 'Lucky, "seven"' }, 8: { icon: '', text: 'Gate, garden' } });
  assert.deepEqual(read('5;Alive\n6;Dozen', { csv: true })[6], { icon: '', text: 'Dozen' });
  assert.deepEqual(parsePhrases('1, a\n91, too big\n0, no\n2,').skipped, ['91, too big', '0, no', '2,']);
  for (const p of Object.values(PACKS)) assert.deepEqual(Object.values(read(toCsv(p.calls), { csv: true })), p.calls, p.name);
  assert.equal(readText(new Uint8Array([80, 75, 0, 1]).buffer), null);
  assert.equal(readText(new Uint8Array([99, 97, 102, 233]).buffer), 'café');
});

test('a bingo can use its own calls, with gaps filled from a ready-made set', async (t) => {
  const { base } = await boot(t);
  const all = Object.fromEntries(Array.from({ length: 90 }, (_, i) => [i + 1, { icon: '🦆', text: 'é'.repeat(200) }]));
  const g = await fetch(`${base}/api/bingos`, { method: 'POST', body: JSON.stringify({ own: { id: 'x', name: 'Ours', calls: { 22: { icon: '🦆', text: ' Quack ' }, 91: { text: 'no' }, 3: { text: 5 } } } }) }).then((r) => r.json());
  let s = await (await fetch(`${base}/api/bingos/${g.code}`)).json();
  assert.deepEqual(s.own, { id: 'x', name: 'Ours', calls: { 22: { icon: '🦆', text: 'Quack' } } });
  assert.equal(callOf(s, 22).text, 'Quack');
  assert.equal(callOf(s, 1).text, "Kelly's eye");
  s = await (await post(base, g, 'set', { own: { calls: all } })).json();
  assert.equal(s.own.calls[90].text, 'é'.repeat(80));
  s = await (await post(base, g, 'set', { theme: 'disco' })).json();
  assert.ok(s.own, 'changing something else keeps them');
  s = await (await post(base, g, 'set', { own: null })).json();
  assert.equal(s.own, null);
  assert.equal((await post(base, g, 'set', { own: 'x'.repeat(50_000) })).status, 413);
});

test('calls are made ahead of time, once each, in the tone of a bingo caller', async (t) => {
  const asked = [];
  const eleven = http.createServer(async (req, res) => {
    let b = ''; for await (const c of req) b += c;
    if (req.url.startsWith('/v2/voices')) return res.end(JSON.stringify({ voices: [{ voice_id: 'american1', name: 'Al', labels: { accent: 'american', gender: 'male' } }, { voice_id: 'british22', name: 'Bert', labels: { accent: 'british', gender: 'male' } }] }));
    asked.push({ url: req.url, key: req.headers['xi-api-key'], ...JSON.parse(b) });
    res.end('mp3');
  });
  await new Promise((r) => eleven.listen(0, '127.0.0.1', r));
  t.after(() => { eleven.close(); eleven.closeAllConnections(); });
  const until = async (ok) => { for (let i = 0; i < 100 && !ok(); i++) await new Promise((r) => setTimeout(r, 10)); assert.ok(ok()); };
  const { base } = await boot(t, { elevenLabs: { apiKey: 'secret', baseUrl: `http://127.0.0.1:${eleven.address().port}` } });
  const g = await make(base);
  assert.equal(asked.length, 0);
  const watch = await stream(t, `${base}/api/bingos/${g.code}/events`);
  assert.ok(!JSON.stringify(await watch()).includes('secret'));
  await until(() => asked.length === 2);
  assert.match(asked[0].url, /british22/);
  assert.match(asked[0].text, /^\[cheeky, upbeat British bingo hall caller\] \S/);
  const { called: [n] } = await (await post(base, g, 'next')).json();
  assert.ok(asked[0].text.endsWith(`${n}!`));
  const clip = await fetch(`${base}/api/bingos/${g.code}/say/${n}`);
  assert.deepEqual([clip.status, clip.headers.get('content-type'), await clip.text()], [200, 'audio/mpeg', 'mp3']);
  await until(() => asked.length === 3);
  assert.equal((await fetch(`${base}/api/bingos/${g.code}/say/${n}`)).status, 200);
  assert.equal(asked.length, 3, 'nothing is paid for twice');
  assert.equal((await fetch(`${base}/api/bingos/${g.code}/say/${n === 5 ? 6 : 5}`)).status, 404);
  assert.equal((await fetch(`${base}/api/voices/nobody123/sample`)).status, 404);
});

test('random and accent callers all get a turn, and a number keeps its voice', () => {
  const voices = ['british1', 'british2', 'british3'].map((id) => ({ id, accent: 'british' })).concat({ id: 'aussie01', accent: 'australian' });
  const g = createGame('TEST', { speaker: 'accent:british' });
  const said = g.order.slice(0, 30).map((n) => callerFor(g, n, voices));
  for (const id of ['british1', 'british2', 'british3']) assert.equal(said.filter((v) => v === id).length, 10);
  assert.ok(said.every((v, i) => v !== said[i - 1]));
  assert.deepEqual(g.order.slice(0, 30).map((n) => callerFor(g, n, voices)), said);
  act(g, 'set', { speaker: 'random', from: ['aussie01', 'aussie01', 'no'] });
  assert.deepEqual(g.from, ['aussie01']);
  assert.equal(callerFor(g, 5, voices), 'aussie01');
  act(g, 'set', { from: [] });
  assert.equal(new Set(g.order.map((n) => callerFor(g, n, voices))).size, 4);
  act(g, 'set', { speaker: 'accent:klingon' });
  assert.equal(callerFor(g, 5, voices), '', 'nobody has it, so the usual caller');
  act(g, 'set', { speaker: '<b>' });
  assert.equal(g.speaker, 'accent:klingon');
  assert.ok(!('cast' in publicState(g)));
});

test('the admin page knows whether a TV can speak', async (t) => {
  const { base } = await boot(t);
  const g = await make(base);
  const admin = await stream(t, `${base}/api/bingos/${g.code}/events`);
  assert.equal((await admin()).tvSound, 'none');
  const tv = await stream(t, `${base}/api/bingos/${g.code}/events?role=tv&screen=abc`);
  assert.equal((await tv()).heard, false);
  assert.equal((await admin()).tvSound, 'blocked');
  const sound = (body) => fetch(`${base}/api/bingos/${g.code}/sound`, { method: 'POST', body: JSON.stringify(body) });
  await sound({ on: true });
  await sound({ screen: 'abc', on: true });
  assert.equal((await admin()).tvSound, 'ready');
  assert.equal((await tv()).heard, true);
});
