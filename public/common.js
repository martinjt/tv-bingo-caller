import qrcode from './qrcode.js';
import { letterFor, spoken } from './calls.js';

// The first half comes from the quiz app (Thingamaquiz). The TV page uses this
// file too, in elderly browsers, so keep to plain syntax.

// Where the app lives, with a trailing slash. It may be under a path, such as
// https://example.com/quiz/, so every URL is built from this.
export const appUrl = new URL('.', import.meta.url).href;

export const $ = (id) => document.getElementById(id);

// Builds an element. Text always goes in as text, so names cannot inject markup.
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === false) continue;
    if (key === 'vars') for (const [name, v] of Object.entries(value)) el.style.setProperty(`--${name}`, v);
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat().filter((c) => c !== undefined && c !== null && c !== false && c !== ''));
  return el;
}

// Redraws a region only when its data changed, so focus and animations survive.
const drawn = new WeakMap();
export function region(el, data, draw) {
  const key = JSON.stringify(data);
  if (drawn.get(el) === key) return;
  drawn.set(el, key);
  el.textContent = '';
  el.append(...[draw()].flat().filter(Boolean));
}

export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const codeFromPath = () => location.pathname.split('/').pop().toUpperCase();
export const api = (code, action) => appUrl + 'api/bingos/' + code + '/' + action;

export async function post(url, body, hostKey) {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: Object.assign({ 'content-type': 'application/json' }, hostKey && { authorization: 'Bearer ' + hostKey }),
      body: JSON.stringify(body || {}),
    });
    const data = await res.json();
    return res.ok ? data : { error: data.error };
  } catch (e) {
    return { error: 'Could not reach the bingo. Check your connection and try again.' };
  }
}

// The bingos this browser runs, newest first: [{ code, hostKey, name }].
const SAVED = 'bingo.saved';
export function savedBingos() {
  try {
    const list = JSON.parse(localStorage.getItem(SAVED));
    return Array.isArray(list) ? list.filter((b) => b && b.code && b.hostKey) : [];
  } catch (e) {
    return [];
  }
}
function store(list) {
  try { localStorage.setItem(SAVED, JSON.stringify(list.slice(0, 100))); } catch (e) { /* private mode */ }
}
export function rememberBingo({ code, hostKey, name }) {
  store([{ code, hostKey, name }].concat(savedBingos().filter((b) => b.code !== code)));
}
// The key matters: a code can be used again once its bingo has gone.
export function forgetBingo({ code, hostKey }) {
  store(savedBingos().filter((b) => b.code !== code || b.hostKey !== hostKey));
}

// Asks first. Resolves with { cancelled }, { error } or { ok }.
export async function deleteBingo({ code, hostKey, name }) {
  if (!confirm(`Delete ${name}? This ends it on every TV. You cannot undo this.`)) return { cancelled: true };
  const result = await post(api(code, 'delete'), {}, hostKey);
  if (result.ok) forgetBingo({ code, hostKey });
  return result;
}

export function showError(form, message) {
  const el = form.querySelector('.error');
  el.textContent = message || '';
  el.hidden = !message;
}

// Your own sets of calls, kept in this browser: [{ id, name, pack, calls }].
export const mySets = {
  all() { try { return JSON.parse(localStorage.getItem('bingo-sets')) || []; } catch (e) { return []; } },
  find(id) { return (id && this.all().find((s) => s.id === id)) || null; },
  put(set) { this.keep(this.all().filter((s) => s.id !== set.id).concat(set)); },
  remove(id) { this.keep(this.all().filter((s) => s.id !== id)); },
  keep(list) { localStorage.setItem('bingo-sets', JSON.stringify(list)); },
};

export const withoutScheme = (url) => url.replace(/^https?:\/\//, '');

export function qr(text) {
  const code = qrcode(0, 'M');
  code.addData(text);
  code.make();
  const n = code.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (code.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `-4 -4 ${n + 8} ${n + 8}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `QR code for ${text}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', d);
  svg.append(path);
  return svg;
}

/**
 * A live stream that notices when a phone has been asleep. onStatus gets
 * 'open', 'lost' or 'missing'. Returns a function that closes it.
 */
export function listen(address, onData, onStatus) {
  let es;
  let timer;
  let tries = 0;
  let stopped = false;
  function open() {
    clearTimeout(timer);
    if (es) es.close();
    const mine = new EventSource(address);
    es = mine;
    mine.onmessage = (e) => { tries = 0; onStatus('open'); onData(JSON.parse(e.data)); };
    mine.onerror = async () => {
      if (stopped || es !== mine) return;
      onStatus('lost');
      if (mine.readyState !== 2) return; // the browser is retrying
      // Refused: has the bingo gone, or is the server just restarting?
      const res = await fetch(address.replace(/\/events.*/, '')).catch(() => null);
      const missing = res && res.status === 404 && /json/.test(res.headers.get('content-type'));
      if (stopped || es !== mine) return;
      if (missing) onStatus('missing');
      else timer = setTimeout(open, Math.min(10000, 500 * 2 ** tries++));
    };
  }
  const wake = () => { if (document.visibilityState === 'visible') open(); };
  document.addEventListener('visibilitychange', wake);
  open();
  return () => { stopped = true; clearTimeout(timer); document.removeEventListener('visibilitychange', wake); es.close(); };
}

export function ball(balls, n) {
  return h('span', { class: 'ball' }, h('span', { class: 'face' }, letterFor(balls, n) && h('small', {}, letterFor(balls, n)), h('b', {}, String(n))));
}

/** Fills `box` with every number, in rows of ten, or BINGO columns for 75 balls. */
export function drawBoard(box, balls, called) {
  if (box.dataset.balls !== String(balls)) {
    box.textContent = '';
    box.dataset.balls = balls;
    if (balls === 75) 'BINGO'.split('').forEach((l) => box.append(h('b', { class: 'head' }, l)));
    for (let i = 0; i < balls; i++) {
      const n = balls === 75 ? (i % 5) * 15 + Math.floor(i / 5) + 1 : i + 1;
      const c = h('span', { class: 'cell', 'data-n': n }, String(n));
      box.append(c);
    }
  }
  const last = called[called.length - 1];
  box.querySelectorAll('.cell').forEach((c) => {
    const n = Number(c.dataset.n);
    c.classList.toggle('hit', called.indexOf(n) >= 0);
    c.classList.toggle('last', n === last);
  });
}

// ---- Sound. Browsers hold it back until somebody touches the page. ----
const audio = window.AudioContext ? new AudioContext() : null;
export const soundBlocked = () => !!audio && audio.state !== 'running';
export function onSound(fn) { if (audio) audio.onstatechange = fn; }
['pointerdown', 'keydown'].forEach((e) => addEventListener(e, () => { if (audio && audio.state !== 'running') audio.resume(); }));

let playing = null;
let turn = 0;
// As the quiz app does before it reads a question out. It also wakes up a TV's
// sound, which can otherwise miss what comes next.
function chime() {
  [[660, 0, 0.12], [990, 0.1, 0.25]].forEach(([pitch, after, length]) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const t = audio.currentTime + after;
    osc.type = 'triangle';
    osc.frequency.value = pitch;
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(t);
    osc.stop(t + length);
  });
}

// Measures what is really coming out, for the TV to report.
function listenIn(source, report) {
  const meter = audio.createAnalyser();
  const samples = new Uint8Array(meter.fftSize);
  const from = audio.currentTime;
  let peak = 0;
  source.connect(meter);
  const timer = setInterval(() => {
    meter.getByteTimeDomainData(samples);
    for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i] - 128));
  }, 50);
  setTimeout(() => {
    clearInterval(timer);
    report('played, peak ' + peak + ' of 128, clock moved ' + (audio.currentTime - from).toFixed(1) + 's of ' + source.buffer.duration.toFixed(1) + 's, ' + audio.state);
  }, source.buffer.duration * 1000 + 600);
}

/** With `report`, plays the way the TV does: a chime first, then says how it went. */
export async function playClip(path, report) {
  const mine = ++turn;
  if (playing) { playing.stop(); playing = null; }
  if (window.speechSynthesis && speechSynthesis.speaking) speechSynthesis.cancel();
  if (!audio) return false;
  const ready = audio.currentTime + 0.35;
  if (report && audio.state === 'running') chime();
  const res = await fetch(path);
  if (!res.ok) { if (report) report('no clip: ' + res.status); return false; }
  const buffer = await audio.decodeAudioData(await res.arrayBuffer());
  if (mine !== turn) return true; // something newer is being said
  if (audio.state !== 'running') return false;
  playing = audio.createBufferSource();
  playing.buffer = buffer;
  playing.connect(audio.destination);
  playing.start(Math.max(ready, audio.currentTime));
  if (report) listenIn(playing, report);
  return true;
}

/** Calls the latest number, in the ElevenLabs voice if there is one, or the device's own. */
export async function speak(state, report) {
  const n = state.called[state.called.length - 1];
  if (!n) return;
  const mine = turn + 1;
  if (await playClip(api(state.code, 'say/' + n), report).catch((e) => { if (report) report('failed: ' + e.message); return false; })) return;
  if (mine !== turn || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(spoken(state, n));
  u.lang = 'en-GB';
  u.rate = 0.9;
  const voice = speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-') === 'en-GB');
  if (voice) u.voice = voice;
  speechSynthesis.speak(u);
}

/** Tells you when there is something new to say: a fresh number, or a repeat. */
export function announcer() {
  let before = null;
  return (s) => {
    const was = before;
    before = { count: s.called.length, repeat: s.repeat, code: s.code };
    if (!was || was.code !== s.code) return '';
    if (s.called.length === was.count + 1) return 'number';
    if (s.repeat > was.repeat) return 'repeat';
    return '';
  };
}

export function keepAwake() {
  if (!('wakeLock' in navigator)) return;
  const ask = () => { if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').catch(() => {}); };
  document.addEventListener('visibilitychange', ask);
  document.addEventListener('click', ask, { once: true });
  ask();
}
