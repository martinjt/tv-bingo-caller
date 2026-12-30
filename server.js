import http from 'node:http';
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { randomInt, timingSafeEqual } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, callerFor, publicState, act, isAction } from './game.js';
import { createVoice } from './voice.js';
import { spoken } from './public/calls.js';
import { span, flush, SpanKind } from './telemetry.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const DAY = 86_400_000;
const MAX_GAMES = 5000;
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'; // no vowels, so no accidental words

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2' };
const FILES = {
  '/': 'public/home.html',
  '/host': 'public/host.html',
  '/tv': 'public/tv.html',
  '/font.woff2': 'node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2',
  '/qrcode.js': 'node_modules/qrcode-generator/dist/qrcode.mjs',
};
for (const f of ['app.css', 'themes.css', 'tv.css', 'home.js', 'host.js', 'cast.js', 'tv.js', 'calls.js', 'phrases.js', 'voices.js', 'common.js', 'decor.js', 'celebrate.js', 'favicon.svg']) FILES[`/${f}`] = `public/${f}`;
for (const [name, path] of Object.entries({
  lilita: '@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2',
  limelight: '@fontsource/limelight/files/limelight-latin-400-normal.woff2',
  righteous: '@fontsource/righteous/files/righteous-latin-400-normal.woff2',
  silkscreen: '@fontsource/silkscreen/files/silkscreen-latin-400-normal.woff2',
  christmas: '@fontsource/mountains-of-christmas/files/mountains-of-christmas-latin-700-normal.woff2',
  outfit: '@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2',
})) FILES[`/fonts/${name}.woff2`] = `node_modules/${path}`;

export function createApp({ dataDir, publicUrl = '', castAppId = '', elevenLabs, version = 'dev' } = {}) {
  // Where the app lives if it is not at the root, such as /bingo.
  const basePath = publicUrl ? new URL(publicUrl).pathname.replace(/\/+$/, '') : '';
  const csp = `default-src 'self'; script-src 'self'${castAppId ? ' https://www.gstatic.com' : ''}; connect-src 'self'${castAppId ? ' https: ws: wss:' : ''}; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`;
  if (castAppId && !/^[0-9A-F]{8}$/i.test(castAppId)) throw new Error('CAST_APP_ID should be 8 hex characters');
  const voice = elevenLabs?.apiKey ? createVoice({ ...elevenLabs, dir: dataDir && join(dataDir, 'audio') }) : undefined;
  const tag = encodeURIComponent(version);
  const games = new Map();
  const viewers = new Map(); // game id -> Set of { res, role }
  const beats = new Set(); // heartbeats of open streams
  const timers = new Map(); // game id -> auto-call interval
  const store = dataDir && join(dataDir, 'bingos.json');

  if (store) {
    try {
      for (const g of JSON.parse(readFileSync(store, 'utf8'))) games.set(g.code, { name: 'Bingo', own: null, speaker: '', from: [], cast: [], ...g, ...(['phone', 'tv'].includes(g.voice) && { voice: 'auto' }), auto: 0 });
    } catch (e) {
      if (e.code !== 'ENOENT') console.error('Could not load saved games:', e.message);
    }
  }
  let saveTimer;
  let saving = Promise.resolve();
  function save() {
    clearTimeout(saveTimer);
    saveTimer = undefined;
    if (!store) return saving;
    saving = saving.then(async () => {
      await mkdir(dataDir, { recursive: true });
      await writeFile(`${store}.tmp`, JSON.stringify([...games.values()]), { mode: 0o600 });
      await rename(`${store}.tmp`, store);
    }).catch((e) => console.error('Could not save games:', e.message));
    return saving;
  }
  const saveSoon = () => { saveTimer ??= setTimeout(save, 500); };

  const event = (res, data) => res.write(`data: ${JSON.stringify(data)}\n\n`);
  function stateOf(g) {
    const tvs = [...viewers.get(g.code) ?? []].filter((v) => v.role === 'tv');
    return { ...publicState(g), tvs: tvs.length, tvSound: !tvs.length ? 'none' : tvs.some((v) => v.sound) ? 'ready' : 'blocked' };
  }
  function broadcast(g) {
    const s = stateOf(g);
    for (const v of viewers.get(g.code) ?? []) event(v.res, v.role === 'tv' ? { ...s, heard: v.sound } : s);
  }
  // ---- Calling out loud ----
  const say = (g, n) => span('say', { 'bingo.own_calls': !!g.own, 'bingo.pack': g.pack }, async () =>
    voice.speak(spoken(g, n), callerFor(g, n, await voice.voices()) || await voice.usual()), SpanKind.INTERNAL);
  // Gets the next couple of calls made before they are needed, so there is no
  // wait. Not sent to any screen, as they give away what is coming.
  const preparing = new Set();
  async function prepare(g) {
    if (!voice || g.voice === 'off' || preparing.has(g.code) || !viewers.has(g.code)) return;
    preparing.add(g.code);
    try {
      for (let ahead = 0; ahead < 2 && games.has(g.code) && g.pos + ahead < g.balls; ahead++) await say(g, g.order[g.pos + ahead]);
    } catch (e) {
      console.error('Could not make a call:', e.message);
    } finally { preparing.delete(g.code); }
  }

  function setTimer(g) {
    clearInterval(timers.get(g.code)?.t);
    timers.delete(g.code);
    if (!g.auto) return;
    const t = setInterval(() => span('auto-call', { 'bingo.auto_seconds': g.auto }, () => apply(g, 'next', {}), SpanKind.INTERNAL), g.auto * 1000);
    timers.set(g.code, { t, auto: g.auto });
  }
  function apply(g, type, args) {
    const changed = act(g, type, args);
    if (!changed) return;
    // Calling a number by hand restarts the countdown to the next automatic one.
    if (type === 'next' || g.auto !== (timers.get(g.code)?.auto ?? 0)) setTimer(g);
    broadcast(g);
    saveSoon();
    prepare(g);
  }

  function end(g) {
    clearInterval(timers.get(g.code)?.t);
    timers.delete(g.code);
    games.delete(g.code);
    for (const v of viewers.get(g.code) ?? []) { event(v.res, { ended: true }); v.res.end(); }
    viewers.delete(g.code);
    saveSoon();
  }

  function openStream(req, res, onClose) {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
    res.write('retry: 2000\n\n');
    const beat = setInterval(() => res.write(': hi\n\n'), 20_000);
    beats.add(beat);
    res.on('close', () => { clearInterval(beat); beats.delete(beat); onClose(); });
  }

  const json = (res, status, body) => {
    res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify(body));
  };
  async function body(req) {
    let s = '';
    req.setEncoding('utf8');
    for await (const c of req) {
      s += c;
      if (s.length > 40_000) throw Object.assign(new Error('Too large'), { status: 413 });
    }
    let v;
    try { v = JSON.parse(s || '{}'); } catch { /* handled below */ }
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw Object.assign(new Error('Bad JSON'), { status: 400 });
    return v;
  }
  function owns(req, g) {
    const given = Buffer.from((req.headers.authorization ?? '').replace(/^Bearer /, ''));
    const real = Buffer.from(g.hostKey);
    return given.length === real.length && timingSafeEqual(given, real);
  }

  function gameStream(req, res, g, role, screen) {
    const v = { res, role, screen, sound: false };
    if (!viewers.has(g.code)) viewers.set(g.code, new Set());
    const set = viewers.get(g.code);
    if (set.size >= 50) return json(res, 503, { error: 'Too many screens on this game' });
    set.add(v);
    openStream(req, res, () => {
      set.delete(v);
      if (!set.size) viewers.delete(g.code);
      // Nobody is watching or controlling: stop calling into an empty room.
      if (!set.size && g.auto) { g.auto = 0; g.rev++; setTimer(g); }
      if (role === 'tv') broadcast(g);
    });
    if (role === 'tv') broadcast(g); else event(res, stateOf(g));
    prepare(g);
  }

  const unspoken = (e) => {
    console.error('Voice:', e.message);
    throw Object.assign(new Error(e.message), { status: 502 });
  };
  function clip(res, id) {
    const bytes = voice.clip(id);
    if (!bytes) return json(res, 502, { error: 'That recording has gone' });
    res.writeHead(200, { 'content-type': 'audio/mpeg', 'cache-control': 'no-store', 'content-length': bytes.length });
    res.end(bytes);
  }

  async function api(req, res, path, query, s) {
    if (req.method === 'GET' && path === '/config.json') return json(res, 200, { publicUrl: publicUrl.replace(/\/+$/, ''), castAppId });
    if (req.method === 'POST' && path === '/api/bingos') {
      if (games.size >= MAX_GAMES) return json(res, 503, { error: 'Too many games' });
      const setup = await body(req);
      let code;
      do code = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join(''); while (games.has(code));
      const g = createGame(code, setup);
      games.set(g.code, g);
      saveSoon();
      return json(res, 201, { code: g.code, hostKey: g.hostKey, name: g.name });
    }
    // Which of the bingos a browser remembers are still going, and how they stand.
    if (req.method === 'POST' && path === '/api/bingos/running') {
      const { bingos } = await body(req);
      const mine = (Array.isArray(bingos) ? bingos : []).slice(0, 100)
        .map((b) => games.get(b?.code)).filter((g, i) => g && g.hostKey === bingos[i].hostKey);
      return json(res, 200, { running: mine.map((g) => { const { name, called, balls, tvs } = stateOf(g); return { code: g.code, name, called: called.length, balls, tvs }; }) });
    }
    if (req.method === 'GET' && path === '/api/voices') return json(res, 200, { voices: voice ? await voice.voices().catch(unspoken) : [] });
    const sample = /^\/api\/voices\/(\w+)\/sample$/.exec(path);
    if (sample && req.method === 'GET' && voice) {
      const who = sample[1] === 'usual' ? await voice.usual().catch(unspoken) : sample[1];
      if (!(await voice.voices().catch(unspoken)).some((v) => v.id === who)) return json(res, 404, { error: 'No such voice' });
      return clip(res, await voice.speak(spoken({ balls: 90, pack: 'classic' }, 22), who).catch(unspoken));
    }
    // Only the number just called, so this cannot be used to look ahead or run up a bill.
    const saying = /^\/api\/bingos\/([A-Za-z]{4})\/say\/(\d+)$/.exec(path);
    if (saying && req.method === 'GET') {
      const g = games.get(saying[1].toUpperCase());
      if (!voice || !g || !g.pos || g.order[g.pos - 1] !== Number(saying[2])) return json(res, 404, { error: 'Nothing to say' });
      return clip(res, await say(g, g.order[g.pos - 1]).catch(unspoken));
    }
    const m = /^\/api\/bingos\/([A-Za-z]{4})(?:\/(\w+))?$/.exec(path);
    const g = m && games.get(m[1].toUpperCase());
    if (!g) return json(res, 404, { error: 'No such bingo' });
    if (!m[2] && req.method === 'GET') return json(res, 200, stateOf(g));
    if (!m[2] || req.method !== 'POST') return json(res, 405, { error: 'Use POST' });
    // A TV says whether its browser is letting it make a noise. TVs have no key.
    if (m[2] === 'sound') {
      const { screen, on, heard } = await body(req);
      const v = [...viewers.get(g.code) ?? []].find((w) => w.role === 'tv' && screen && w.screen === screen);
      if (v && v.sound !== (on === true)) { v.sound = on === true; broadcast(g); }
      if (v && typeof heard === 'string') {
        console.log('TV sound:', JSON.stringify({ heard: heard.slice(0, 200), browser: String(req.headers['user-agent']).slice(0, 200) }));
        s.setAttribute('bingo.tv_heard', heard.slice(0, 200));
      }
      return json(res, 200, { ok: true });
    }
    if (!owns(req, g)) return json(res, 403, { error: 'That link cannot control this bingo' });
    const args = await body(req);
    if (m[2] === 'delete') {
      end(g);
      return json(res, 200, { ok: true });
    }
    if (!isAction(m[2])) return json(res, 404, { error: 'Unknown action' });
    apply(g, m[2], args);
    s.setAttributes({ 'bingo.action': m[2], 'bingo.called': g.pos, 'bingo.balls': g.balls, 'bingo.theme': g.theme, 'bingo.pack': g.pack, 'bingo.own_calls': !!g.own, 'bingo.auto_seconds': g.auto });
    return json(res, 200, stateOf(g));
  }

  async function file(req, res, path) {
    let data = await readFile(join(ROOT, FILES[path]));
    const ext = FILES[path].split('.').pop().replace('mjs', 'js');
    // Scripts and styles have the version in their address, so that a browser or a
    // cache on the way can never mix files from two versions.
    if (ext === 'html') data = data.toString().replace(/((?:src|href)="[\w./]+\.(?:js|css))"/g, `$1?v=${tag}"`).replace('%VERSION%', () => version);
    if (ext === 'js') data = data.toString().replace(/((?:from |import\()'\.\/[\w-]+\.js)'/g, `$1?v=${tag}'`);
    res.writeHead(200, {
      'content-type': TYPES[ext],
      'cache-control': ext === 'woff2' ? 'public, max-age=604800' : 'private, no-store',
      ...(ext === 'html' && { 'content-security-policy': csp }),
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  }

  const server = http.createServer(async (req, res) => {
    res.setHeader('x-content-type-options', 'nosniff');
    res.setHeader('referrer-policy', 'no-referrer');
    const fail = (e) => {
      if (!e.status) console.error(e);
      if (res.headersSent) res.destroy(); else json(res, e.status ?? 500, { error: e.status ? e.message : 'Something went wrong' });
    };
    try {
      const [rawPath, search] = req.url.split('?');
      if (basePath && rawPath === basePath) {
        res.writeHead(308, { location: `${basePath}/` }); // relative links need the slash
        return res.end();
      }
      // A proxy may pass the path on whole, or strip the app's part of it.
      const local = basePath && rawPath.startsWith(`${basePath}/`) ? rawPath.slice(basePath.length) : rawPath;
      const path = local.replace(/^\/(host|tv)\/[A-Za-z]{4}$/, '/$1');
      if (local === '/host' || local === '/tv') return json(res, 404, { error: 'Not found' });
      const query = new URLSearchParams(search);
      if (path === '/healthz') return res.end('ok');
      // Streams stay open for hours, so they are not wrapped in a request span.
      const live = req.method === 'GET' && /^\/api\/bingos\/([A-Za-z]{4})\/events$/.exec(path);
      if (live) {
        const g = games.get(live[1].toUpperCase());
        return g ? gameStream(req, res, g, query.get('role') === 'tv' ? 'tv' : 'phone', query.get('screen')) : json(res, 404, { error: 'No such bingo' });
      }
      const isFile = Object.hasOwn(FILES, path);
      const route = isFile ? path : path.replace(/^(\/api\/(?:bingos|voices)\/)[^/]+/, '$1:id').replace(/\/say\/.*/, '/say/:n');
      const known = isFile || path === '/config.json' || path.startsWith('/api/');
      await span(`${req.method} ${known ? route : 'unknown'}`, { 'http.request.method': req.method, 'http.route': known ? route : 'unknown' }, async (s) => {
        try {
          if ((path.startsWith('/api/') || path === '/config.json')) await api(req, res, path, query, s);
          else if (isFile && ['GET', 'HEAD'].includes(req.method)) await file(req, res, path);
          else json(res, 404, { error: 'Not found' });
        } catch (e) {
          if (!e.status) s.recordException(e);
          fail(e);
        }
        s.setAttribute('http.response.status_code', res.statusCode);
      });
    } catch (e) { fail(e); }
  });

  const sweep = setInterval(() => {
    for (const g of games.values()) {
      if (Date.now() - g.touched > 2 * DAY && !viewers.has(g.code)) { games.delete(g.code); saveSoon(); }
    }
  }, 600_000);
  sweep.unref();

  server.stop = async () => {
    clearInterval(sweep);
    for (const { t } of timers.values()) clearInterval(t);
    for (const b of beats) clearInterval(b);
    const closed = new Promise((r) => server.close(r));
    server.closeAllConnections();
    await closed;
    await save();
  };
  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const app = createApp({ dataDir: process.env.DATA_DIR || join(ROOT, 'data'), publicUrl: process.env.PUBLIC_URL,
    castAppId: process.env.CAST_APP_ID,
    version: process.env.APP_VERSION || undefined,
    elevenLabs: {
      apiKey: process.env.ELEVENLABS_API_KEY,
      model: process.env.ELEVENLABS_MODEL || undefined,
      dailyCharacters: Number(process.env.ELEVENLABS_DAILY_CHARACTERS) || undefined,
    },
  });
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => console.log(`Bingo caller on http://localhost:${port}`));
  for (const sig of ['SIGTERM', 'SIGINT']) process.once(sig, async () => {
    await app.stop();
    await Promise.race([flush(), new Promise((r) => setTimeout(r, 2000))]);
    process.exit(0);
  });
}
