import { randomBytes, randomInt } from 'node:crypto';
import { RANDOM, isVoiceId } from './voice.js';
import { PACKS, THEMES, VOICES, AUTO_SECONDS } from './public/calls.js';

export function shuffled(n) {
  const a = Array.from({ length: n }, (_, i) => i + 1);
  for (let i = n - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const clean = (v, max) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, max).join('').trim() : '');
const cleanName = (v) => clean(v, 40);

// Somebody's own calls: { id, name, calls: { 22: { icon, text } } }
function cleanOwn(own) {
  if (!own || typeof own !== 'object' || !own.calls || typeof own.calls !== 'object') return null;
  const calls = {};
  for (let n = 1; n <= 90; n++) {
    const text = clean(own.calls[n]?.text, 80);
    if (text) calls[n] = { icon: clean(own.calls[n].icon, 12), text };
  }
  if (!Object.keys(calls).length) return null;
  return { id: clean(own.id, 40), name: cleanName(own.name) || 'My calls', calls };
}

/** A new bingo, set up with whichever of name, theme, pack, voice and balls are given. */
export function createGame(code, setup = {}) {
  const g = {
    code,
    hostKey: randomBytes(18).toString('base64url'),
    name: 'Bingo',
    order: shuffled(90),
    pos: 0,
    balls: 90,
    theme: 'seaside',
    pack: 'classic',
    own: null,
    voice: 'auto', // where calls are heard: see VOICES
    speaker: '', // an ElevenLabs voice, 'random', 'accent:british', or '' for the usual one
    from: [], // the voices random may pick from, or none for any
    cast: [], // [number, voice] for each random pick, so a number keeps its voice
    auto: 0,
    win: false,
    repeat: 0,
    rev: 1,
    touched: Date.now(),
  };
  ACTIONS.set(g, setup);
  ACTIONS.new(g, setup);
  return g;
}

// What screens may see. The undrawn order stays on the server so nobody can peek.
export function publicState(g) {
  const { code, name, balls, theme, pack, own, voice, speaker, from, auto, win, repeat, rev } = g;
  return { code, name, balls, theme, pack, own, voice, speaker, from, auto, win, repeat, rev, called: g.order.slice(0, g.pos) };
}

/**
 * Who calls number `n`, given the voices there are. Random picks come from the
 * voices used least, so they all get a turn, and never the same one twice running.
 */
export function callerFor(g, n, voices) {
  if (g.speaker !== RANDOM && !g.speaker.startsWith('accent:')) return g.speaker;
  const ticked = voices.filter((v) => g.from.includes(v.id));
  const pool = (g.speaker !== RANDOM ? voices.filter((v) => `accent:${v.accent}` === g.speaker) : ticked.length ? ticked : voices).map((v) => v.id);
  if (!pool.length) return '';
  const known = g.cast.find(([number]) => number === n)?.[1];
  if (pool.includes(known)) return known;
  g.cast = g.cast.filter(([number]) => number !== n);
  const last = g.cast.at(-1)?.[1];
  const uses = (id) => g.cast.filter(([, used]) => used === id).length;
  const others = pool.filter((id) => id !== last || pool.length === 1);
  const least = Math.min(...others.map(uses));
  const ready = others.filter((id) => uses(id) === least);
  const picked = ready[randomInt(ready.length)];
  g.cast.push([n, picked]);
  return picked;
}

const oneOf = (list, v) => list.includes(v);

const ACTIONS = {
  // `count` is how many numbers the phone thought had been called, so that a
  // double tap or a retried request cannot call two numbers.
  next(g, { count }) {
    if (count !== undefined && count !== g.pos) return false;
    if (g.pos >= g.balls) return false;
    g.pos++;
    g.win = false;
    if (g.pos >= g.balls) g.auto = 0;
  },
  // The number goes back on top, so it is the next one out again.
  undo(g, { count }) {
    if (count !== undefined && count !== g.pos) return false;
    if (!g.pos) return false;
    g.pos--;
    g.win = false;
    g.auto = 0;
  },
  repeat(g) {
    if (!g.pos) return false;
    g.repeat++;
  },
  win(g, { on }) {
    g.win = !!on;
    if (g.win) g.auto = 0;
  },
  new(g, { balls }) {
    if (oneOf([75, 90], balls)) g.balls = balls;
    g.order = shuffled(g.balls);
    g.cast = [];
    g.pos = 0;
    g.win = false;
    g.auto = 0;
  },
  set(g, { name, theme, pack, own, voice, speaker, from, auto }) {
    if (cleanName(name)) g.name = cleanName(name);
    if (oneOf(Object.keys(THEMES), theme)) g.theme = theme;
    if (oneOf(Object.keys(PACKS), pack)) g.pack = pack;
    if (own !== undefined) g.own = cleanOwn(own);
    if (oneOf(Object.keys(VOICES), voice)) g.voice = voice;
    if (speaker === '' || speaker === RANDOM || isVoiceId(speaker) || /^accent:[\w -]{1,40}$/.test(speaker)) {
      if (speaker !== g.speaker) g.cast = [];
      g.speaker = speaker;
    }
    if (Array.isArray(from)) g.from = [...new Set(from.filter(isVoiceId))].slice(0, 100);
    if (oneOf(AUTO_SECONDS, auto)) {
      g.auto = g.pos < g.balls ? auto : 0;
      if (g.auto) g.win = false;
    }
  },
};

export const isAction = (type) => Object.hasOwn(ACTIONS, type);

/** Applies an action. Returns true if anything may have changed. */
export function act(g, type, args = {}) {
  g.touched = Date.now();
  if (ACTIONS[type](g, args) === false) return false;
  g.rev++;
  return true;
}
