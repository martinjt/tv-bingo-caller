import { callOf, spokenNumber } from './calls.js';
import { $, api, codeFromPath, h, ball, drawBoard, listen, speak, soundBlocked, onSound, announcer, keepAwake, post } from './common.js';

// This page only shows things. Numbers are called from the admin page.
const NAMESPACE = 'urn:x-cast:bingo.caller';
const news = announcer();
const screen = Math.random().toString(36).slice(2) + Date.now().toString(36);
let stop = null;
let state = null;

const say = (text) => { $('notice').textContent = text; $('notice').hidden = !text; };

function watch(code) {
  if (stop) stop();
  const quit = listen(api(code, 'events?role=tv&screen=' + screen), (s) => {
    if (s.ended) {
      quit();
      $('play').hidden = $('win').hidden = $('hint').hidden = true;
      if (party) party.stop();
      return say('This bingo has ended.');
    }
    say('');
    show(s);
  }, (status) => {
    if (status === 'open') return;
    if (status === 'missing') quit();
    say(status === 'missing' ? 'There is no bingo with the code ' + code + '.' : 'Reconnecting…');
  });
  stop = quit;
}

let past = '';
function show(s) {
  state = s;
  const what = news(s);
  document.body.dataset.theme = s.theme;
  $('play').hidden = false;
  const n = s.called[s.called.length - 1];
  const key = [n, s.balls, n ? callOf(s, n).icon + callOf(s, n).text : s.name, s.theme].join();
  if (key !== past || what) {
    past = key;
    $('big').textContent = '';
    $('big').append(ball(s.balls, n || '?'));
    const icon = n ? callOf(s, n).icon : '';
    if (icon) $('big').append(h('span', { id: 'icon' }, icon));
    $('call').textContent = n ? callOf(s, n).text : s.name + ': eyes down!';
    if (n) $('call').append(h('span', { id: 'how' }, spokenNumber(s, n)));
    fit();
    const c = document.body.classList;
    c.remove('drop', 'again');
    void document.body.offsetWidth; // restart the animation
    if (what === 'number') { c.add('drop'); reel(s, n); parade(icon, n); }
    if (what === 'repeat') c.add('again');
  }
  $('past').textContent = '';
  s.called.slice(-6, -1).reverse().forEach((p) => $('past').append(ball(s.balls, p)));
  drawBoard($('board'), s.balls, s.called);
  $('name').textContent = s.name;
  $('left').textContent = s.called.length ? s.called.length + ' called, ' + (s.balls - s.called.length) + ' to go' : s.balls + ' balls in the bag';
  $('win').hidden = !s.win;
  if (s.win !== won) {
    won = s.win;
    if (won) $('parade').textContent = '';
    if (party) { if (won) party.winner(s.theme); else party.stop(); }
  }
  if (what === 'number' && party && !s.win) party.stop();
  dress(s.theme);
  if (what && s.voice === 'auto' && !soundBlocked()) setTimeout(() => speak(s, report), what === 'number' ? 800 : 0);
  soundHint();
}

// Shrink long calls until they fit their space.
function fit() {
  const c = $('call');
  for (let size = 12; size >= 4; size -= 0.5) {
    c.style.fontSize = size + 'vmin';
    if (c.scrollWidth <= c.clientWidth + 1 && c.offsetHeight <= room()) break;
  }
}
function room() {
  const stage = document.querySelector('.stage');
  return stage.clientHeight - $('big').offsetHeight - $('past').offsetHeight - window.innerHeight * 0.05;
}
window.addEventListener('resize', () => { if (state) fit(); });
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { if (state) fit(); });

// ---- Animations ----
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The number spins like a fruit machine while the ball drops in.
let reeling;
function reel(s, n) {
  clearInterval(reeling);
  const face = $('big').querySelector('b');
  if (calm) return;
  const until = Date.now() + 850;
  reeling = setInterval(() => {
    const over = Date.now() >= until;
    face.textContent = over ? n : 1 + Math.floor(Math.random() * s.balls);
    if (over) clearInterval(reeling);
  }, 70);
}

// Then whatever the call is about takes over the screen: it floats up, rains
// down, marches across or bursts out of the ball, depending on the number.
const WAYS = ['up', 'down', 'march', 'pop'];
let clearing;
function parade(icon, n) {
  $('parade').textContent = '';
  clearTimeout(clearing);
  if (!icon || calm) return;
  const way = WAYS[n % WAYS.length];
  const count = way === 'march' ? 9 : 14;
  for (let i = 0; i < count; i++) {
    const c = h('span', { class: way }, icon);
    const set = (k, v) => c.style.setProperty('--' + k, v);
    set('x', (way === 'march' ? 0 : (i * 61.8 + n * 7) % 96) + 'vw');
    set('dx', Math.cos((i / count) * 6.283) * 90 + 'vmin');
    set('dy', Math.sin((i / count) * 6.283) * 70 + 'vmin');
    set('turn', ((i * 97) % 90) - 45 + 'deg');
    c.style.fontSize = 7 + ((i * 5) % 7) + 'vmin';
    c.style.animationDelay = 1 + (way === 'pop' ? 0 : way === 'march' ? i * 0.22 : ((i * 0.37) % 1.2)) + 's';
    $('parade').append(c);
  }
  clearing = setTimeout(() => { $('parade').textContent = ''; }, 7000);
}

// Drifting decorations and confetti cannons. Loaded separately, so that a TV
// too old to run them still shows the numbers.
let won = false;
let party = null;
let decor = null;
let dressed = '';
function dress(theme) {
  if (!decor || dressed === theme) return;
  dressed = theme;
  $('scenery').textContent = '';
  decor(theme).forEach((d) => $('scenery').append(d));
}
import('./decor.js').then((m) => { decor = m.decor; dress(document.body.dataset.theme); }).catch(() => {});
import('./celebrate.js').then((m) => {
  party = m.createCelebrations($('celebrate'));
  if (won) party.winner(document.body.dataset.theme);
}).catch(() => {});

// ---- Sound and full screen, which browsers only allow after a click ----
// How each call went, for the server's log: nobody can look inside a cast TV.
function report(heard) { post(api(state.code, 'sound'), { screen, on: !soundBlocked(), heard }); }
// The server is told, so that the admin device can speak if this cannot.
function soundHint() {
  if (!state) return;
  $('hint').hidden = !(state.voice === 'auto' && soundBlocked());
  if (state.heard === soundBlocked()) post(api(state.code, 'sound'), { screen, on: !soundBlocked() });
}
onSound(soundHint);
document.addEventListener('click', () => {
  if (document.fullscreenEnabled && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
});
let still;
document.addEventListener('mousemove', () => {
  document.body.classList.add('moved');
  clearTimeout(still);
  still = setTimeout(() => document.body.classList.remove('moved'), 3000);
});

// ---- Running as a Chromecast app: the phone sends the game to show ----
if (codeFromPath() === 'CAST') {
  const s = document.createElement('script');
  s.src = 'https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js';
  s.onload = () => {
    const f = window.cast.framework;
    const context = f.CastReceiverContext.getInstance();
    context.addCustomMessageListener(NAMESPACE, (e) => { if (e.data && e.data.code) watch(e.data.code); });
    const options = new f.CastReceiverOptions();
    options.disableIdleTimeout = true; // there is no video, so it would otherwise close
    options.customNamespaces = { [NAMESPACE]: f.system.MessageType.JSON };
    context.start(options);
  };
  document.head.append(s);
}

keepAwake();
if (codeFromPath() !== 'CAST') watch(codeFromPath());
