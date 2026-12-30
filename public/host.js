import { AUTO_SECONDS, PACKS, THEMES, VOICES, callFor, callOf } from './calls.js';
import { setUpCast } from './cast.js';
import { $, announcer, api, appUrl, ball, codeFromPath, deleteBingo, drawBoard, forgetBingo, h, keepAwake, listen, mySets, playClip, post, qr, region, rememberBingo, showError, speak, withoutScheme } from './common.js';
import { fillVoices, getVoices, voiceTicks } from './voices.js';
import { parsePhrases, readText, splitIcon, toCsv } from './phrases.js';

const code = codeFromPath();
const hostKey = location.hash.slice(1);
const news = announcer();
let state;

const button = (style, label, onclick, extra) => h('button', { class: `btn ${style}`, type: 'button', onclick, ...extra }, label);
const say = (text) => { $('notice').textContent = text ?? ''; $('notice').hidden = !text; };

// ---- talking to the server ----

let busy = false;
async function run(action, body) {
  if (busy) return false;
  busy = true;
  const answer = await post(api(code, action), body, hostKey);
  busy = false;
  if (answer.error) { say(answer.error); setTimeout(() => say(), 5000); if (state) render(state); return false; }
  render(answer);
  return true;
}
const act = (action, body) => () => run(action, body);

function gone(text) {
  stop();
  forgetBingo({ code, hostKey });
  say(text);
  $('notice').append(' ', h('a', { href: appUrl }, 'Go to the home page'));
  document.body.classList.add('gone');
}
const stop = listen(api(code, 'events'), (s) => (s.ended ? gone('This bingo has been deleted.') : render(s, true)), (status) => {
  if (status === 'missing') gone('This bingo has ended.'); else say(status === 'lost' && 'Reconnecting…');
});

// ---- the stage: what was just called, and the button for the next one ----

function stage(s) {
  const n = s.called.at(-1);
  if (s.win) {
    return [
      h('h2', {}, 'Somebody has shouted!'), h('p', { class: 'stage-question' }, 'Check their ticket against the numbers.'),
      h('div', { class: 'row big' }, button('yellow', 'Carry on playing', act('win', { on: false })), button('white', 'New game', act('new'))),
    ];
  }
  const call = n && callOf(s, n);
  const before = s.called.slice(-6, -1).reverse();
  const done = s.called.length >= s.balls;
  return [
    h('div', { class: 'now' }, h('span', { 'data-theme': s.theme }, ball(s.balls, n ?? '?')), h('div', {},
      call?.icon && h('p', { class: 'icon' }, call.icon),
      h('h2', {}, call ? call.text : 'Ready when you are'),
      before.length > 0 && h('p', { class: 'answer' }, `Before that: ${before.join(', ')}`))),
    h('div', { class: 'row big-row' }, done
      ? button('yellow', 'That was the last ball. New game', act('new'))
      : button('yellow', n ? 'Next number' : 'First number', act('next', { count: s.called.length }), { id: 'next' })),
    h('div', { class: 'row' },
      button('white', 'Bingo!', act('win', { on: true }), { disabled: !n }),
      button('quiet', 'Say it again', act('repeat'), { disabled: !n }),
      button('quiet', 'Undo', act('undo', { count: s.called.length }), { disabled: !n })),
  ];
}

function render(s, fromStream) {
  if (state && s.rev < state.rev && !fromStream) return;
  // Also covers a link opened on another device, whose own calls can then be edited here.
  if (!state || state.name !== s.name) rememberBingo({ code, hostKey, name: s.name });
  if (s.own && !mySets.find(s.own.id)) mySets.put({ ...s.own, pack: s.pack });
  state = s;
  document.body.dataset.phase = s.win ? 'result' : 'lobby';
  document.title = `${s.name}: bingo caller`;
  $('title').textContent = s.name;
  $('code').textContent = s.code;
  const next = document.activeElement?.id === 'next';
  region($('stage'), [s.called, s.balls, s.win, s.theme, s.called.length && callOf(s, s.called.at(-1))], () => stage(s));
  if (next) $('next')?.focus(); // so a keyboard or clicker can keep going
  $('count').textContent = `${s.called.length} of ${s.balls}`;
  drawBoard($('board'), s.balls, s.called);
  $('tvs').textContent = s.tvs ? `Showing on ${s.tvs === 1 ? 'one screen' : `${s.tvs} screens`}` : 'Not on a screen yet.';
  $('tvs').className = s.tvs ? 'badge-tv' : '';
  for (const id of ['theme', 'voice', 'auto']) $(id).value = s[id];
  drawVoices();
  drawCalls();
  // Wait for the ball to land on the TV, so as not to give the number away.
  const what = news(s);
  const here = s.voice === 'here' || (s.voice === 'auto' && s.tvSound !== 'ready');
  $('tv-sound').hidden = s.voice !== 'auto' || s.tvSound !== 'blocked';
  if (what && here) setTimeout(() => speak(s), what === 'number' && s.tvs ? 900 : 0);
}

// ---- panels ----

const options = (of) => Object.entries(of).map(([id, label]) => h('option', { value: id }, label));
$('theme').append(...options(THEMES));
$('voice').append(...options(VOICES));
$('auto').append(...AUTO_SECONDS.map((n) => h('option', { value: n }, n ? `Every ${n} seconds` : 'Off')));
for (const id of ['theme', 'voice', 'speaker']) $(id).addEventListener('change', () => run('set', { [id]: $(id).value }));
$('auto').addEventListener('change', () => run('set', { auto: Number($('auto').value) }));
$('home').href = appUrl;

for (const balls of [90, 75]) {
  $(`new${balls}`).addEventListener('click', () => {
    if (!state?.called.length || confirm('Start a new game? This clears every number called so far.')) run('new', { balls });
  });
}
$('delete').addEventListener('click', async () => {
  const { ok, error } = await deleteBingo({ code, hostKey, name: $('title').textContent });
  if (ok) location.replace(appUrl);
  else showError($('delete-panel'), error);
});

// ---- the caller's voice ----

let voices = [];
const ticks = () => [...$('voice-list').querySelectorAll('input')];
const ticked = () => ticks().filter((box) => box.checked).map((box) => box.value);
function noteTicks() {
  const n = ticked().length;
  $('voice-from-note').textContent = !n ? 'Using all of them. Tick some to use only those.'
    : n === 1 ? 'Only one is ticked, so it calls every number.' : `Using the ${n} you have ticked.`;
}
function drawVoices() {
  if (!voices.length || !state) return;
  if (document.activeElement !== $('speaker')) $('speaker').value = state.speaker;
  $('voice-from').hidden = state.speaker !== 'random';
  if (!$('voice-list').contains(document.activeElement)) for (const box of ticks()) box.checked = state.from.includes(box.value);
  noteTicks();
}
let sendingTicks;
function sendTicks() {
  noteTicks();
  clearTimeout(sendingTicks); // so quick ticking is sent once
  sendingTicks = setTimeout(async () => { if (!await run('set', { from: ticked() })) sendTicks(); }, 400);
}
async function loadVoices() {
  voices = await getVoices();
  if (!voices.length) return;
  fillVoices($('speaker'), voices);
  $('voice-list').append(...voiceTicks(voices, sendTicks));
  $('voice-off').hidden = true;
  $('voice-controls').hidden = false;
  drawVoices();
}
loadVoices().catch(() => {});

// Somebody the current choice could give you.
function sampleVoice() {
  const { value } = $('speaker');
  const from = ticked();
  const pool = value === 'random' ? voices.filter((v) => !from.length || from.includes(v.id)) : voices.filter((v) => `accent:${v.accent}` === value);
  return pool.length ? pool[Math.floor(Math.random() * pool.length)].id : value || 'usual';
}
$('sample').addEventListener('click', async () => {
  $('sample').disabled = true;
  const ok = await playClip(`${appUrl}api/voices/${sampleVoice()}/sample`).catch(() => false);
  $('sample').disabled = false;
  $('voice-warning').hidden = ok;
  $('voice-warning').textContent = 'That voice could not be played. Try again, or pick another.';
});

// ---- the TV ----

async function setUpTv() {
  const { publicUrl, castAppId } = await fetch(`${appUrl}config.json`).then((r) => r.json()).catch(() => ({}));
  const here = `${appUrl}tv/${code}`;
  const there = publicUrl ? `${publicUrl}/tv/${code}` : here;
  $('open-tv').href = here;
  $('tv-url').textContent = withoutScheme(there);
  $('qr').append(qr(there));
  $('local-warning').hidden = !/^(localhost|127\.|\[::1\])/.test(new URL(there).hostname);
  setUpCast({ button: $('cast'), help: $('cast-help'), tvUrl: here, code, castAppId });
}
setUpTv();

// ---- which calls to use: a ready-made set, or your own ----

function drawCalls() {
  region($('calls'), mySets.all().map((s) => [s.id, s.name]), () => [
    ...Object.entries(PACKS).map(([id, p]) => h('option', { value: id }, p.name)),
    ...mySets.all().map((s) => h('option', { value: `own:${s.id}` }, `${s.name} (your own)`)),
  ]);
  $('calls').value = state.own ? `own:${state.own.id}` : state.pack;
  $('calls-edit').hidden = !state.own;
}
const useSet = (set) => run('set', { pack: set.pack, own: { id: set.id, name: set.name, calls: set.calls } });
$('calls').addEventListener('change', () => {
  const picked = $('calls').value;
  if (picked.startsWith('own:')) useSet(mySets.find(picked.slice(4))); else run('set', { pack: picked, own: null });
});

// ---- writing your own ----

let editing;
let dirty = false;
$('base').append(...Object.entries(PACKS).map(([id, p]) => h('option', { value: id }, p.name)));
const fields = Array.from({ length: 90 }, (_, i) => h('input', {
  maxlength: 100, autocomplete: 'off', enterkeyhint: 'next',
  onkeydown(e) { if (e.key === 'Enter') { e.preventDefault(); fields[(i + 1) % 90].focus(); } },
}));
$('calls-list').append(...fields.map((f, i) => h('label', {}, String(i + 1), f)));

const joined = (c) => (c ? `${c.icon ? `${c.icon} ` : ''}${c.text}` : '');
const showBase = () => fields.forEach((f, i) => { f.placeholder = joined(callFor($('base').value, i + 1)); });
$('base').addEventListener('change', showBase);
$('calls-form').addEventListener('input', (e) => {
  if (e.target === $('list')) $('import-button').disabled = !$('list').value.trim(); else dirty = true;
});

function edit(set) {
  editing = set?.id ?? Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(16).padStart(2, '0')).join('');
  dirty = false;
  $('set-name').value = set?.name ?? '';
  $('base').value = set?.pack ?? state?.pack ?? 'classic';
  showBase();
  fields.forEach((f, i) => { f.value = joined(set?.calls[i + 1]); });
  $('list').value = $('calls-note').textContent = '';
  $('import').open = !set;
  $('calls-delete').hidden = !set;
  showError($('calls-form'));
  $('calls-box').showModal();
  $('calls-box').scrollTop = 0;
}
$('calls-new').addEventListener('click', () => edit());
$('calls-edit').addEventListener('click', () => edit(mySets.find(state.own.id)));

function typed() {
  const calls = {};
  fields.forEach((f, i) => { const c = splitIcon(f.value); if (c.text) calls[i + 1] = c; });
  return calls;
}
function fillFrom(text, csv) {
  const { calls, skipped } = parsePhrases(text, { csv });
  const found = Object.keys(calls);
  for (const n of found) fields[n - 1].value = joined(calls[n]);
  if (found.length) dirty = true;
  $('calls-note').textContent = !found.length ? 'No calls found in that. Put one on each line, like: 22, Two little ducks'
    : `Filled in ${found.length} of 90.${skipped.length ? ` Skipped ${skipped.length === 1 ? '1 line' : `${skipped.length} lines`}, starting with “${skipped[0].slice(0, 40)}”.` : ''} Check them below, then save.`;
}
$('import-button').addEventListener('click', () => fillFrom($('list').value, false));
$('file').addEventListener('change', async (e) => {
  const [file] = e.target.files;
  if (!file) return;
  const text = file.size > 1_000_000 ? null : readText(await file.arrayBuffer());
  e.target.value = '';
  if (text === null) $('calls-note').textContent = 'That is not a plain list. From a spreadsheet, save it as CSV and try again.';
  else fillFrom(text, /\.csv$/i.test(file.name));
});
// The whole list, blanks filled from the ready-made set, to change in a spreadsheet and load back in.
$('download').addEventListener('click', () => {
  const mine = typed();
  const all = fields.map((_, i) => mine[i + 1] ?? callFor($('base').value, i + 1));
  const href = URL.createObjectURL(new Blob([toCsv(all)], { type: 'text/csv' }));
  h('a', { href, download: 'bingo-calls.csv' }).click();
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
});
$('calls-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const calls = typed();
  if (!Object.keys(calls).length) return showError(e.target, 'Fill in at least one call first.');
  const set = { id: editing, name: $('set-name').value.trim() || 'My calls', pack: $('base').value, calls };
  try { mySets.put(set); } catch { return showError(e.target, 'This browser is not letting the page save anything. Try a normal, not private, window.'); }
  if (!await useSet(set)) return showError(e.target, 'Saved in this browser, but the bingo could not be updated. Try saving again.');
  $('calls-box').close();
});
const abandon = () => { if (!dirty || confirm('Close without saving your calls?')) $('calls-box').close(); };
$('calls-cancel').addEventListener('click', abandon);
$('calls-box').addEventListener('cancel', (e) => { e.preventDefault(); abandon(); });
$('calls-delete').addEventListener('click', async () => {
  if (!confirm('Delete this set of calls?') || !await run('set', { own: null })) return;
  mySets.remove(editing);
  drawCalls();
  $('calls-box').close();
});

keepAwake();
