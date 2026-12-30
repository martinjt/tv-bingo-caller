import { PACKS, THEMES, VOICES } from './calls.js';
import { $, appUrl, deleteBingo, forgetBingo, h, mySets, post, region, rememberBingo, savedBingos, showError } from './common.js';
import { fillVoices, getVoices } from './voices.js';

$('code').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });
$('join').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = $('code').value;
  if (code.length !== 4) return showError(e.target, 'The code is four letters.');
  location.href = `${appUrl}tv/${code}`;
});

const options = (of) => Object.entries(of).map(([id, label]) => h('option', { value: id }, label));
$('theme').append(...options(THEMES));
$('voice').append(...options(VOICES));
$('calls').append(...Object.entries(PACKS).map(([id, p]) => h('option', { value: id }, p.name)),
  ...mySets.all().map((s) => h('option', { value: `own:${s.id}` }, `${s.name} (your own)`)));

// Start from what was picked last time.
const LAST = 'bingo.last';
const PICKS = ['theme', 'calls', 'balls', 'voice', 'speaker'];
let last = {};
try { last = JSON.parse(localStorage.getItem(LAST)) ?? {}; } catch { /* nothing useful saved */ }
const restore = (id) => { if ([...$(id).options].some((o) => o.value === last[id])) $(id).value = last[id]; };
PICKS.forEach(restore);
getVoices().then((voices) => {
  if (!voices.length) return;
  fillVoices($('speaker'), voices);
  restore('speaker');
  $('caller').hidden = false;
}).catch(() => { /* the usual caller, then */ });

$('create').addEventListener('submit', async (e) => {
  e.preventDefault();
  const picked = $('calls').value;
  const own = picked.startsWith('own:') ? mySets.find(picked.slice(4)) : null;
  const made = await post(`${appUrl}api/bingos`, {
    name: $('name').value || $('name').placeholder, theme: $('theme').value, pack: own?.pack ?? picked, own, balls: Number($('balls').value), voice: $('voice').value, speaker: $('speaker').value,
  });
  if (made.error) return showError(e.target, made.error);
  rememberBingo(made);
  try { localStorage.setItem(LAST, JSON.stringify(Object.fromEntries(PICKS.map((id) => [id, $(id).value])))); } catch { /* private mode */ }
  location.href = `${appUrl}host/${made.code}#${made.hostKey}`;
});

// ---- bingos this browser runs ----

let running = [];
function renderSaved() {
  const list = savedBingos();
  $('saved').hidden = !list.length;
  region($('saved-list'), [list, running], () => list.map((bingo) => {
    const now = running.find((r) => r.code === bingo.code);
    return h('li', {},
      h('a', { class: 'name', href: `${appUrl}host/${bingo.code}#${bingo.hostKey}` }, now?.name ?? bingo.name,
        h('small', {}, `Code ${bingo.code}${now ? `, ${now.called} of ${now.balls} called${now.tvs ? ', on the TV' : ''}` : ''}`)),
      h('button', { class: 'btn quiet', type: 'button', 'aria-label': `Delete ${bingo.name}`, onclick: () => remove(bingo) }, 'Delete'));
  }));
}

async function remove(bingo) {
  const { error, cancelled } = await deleteBingo(bingo);
  if (cancelled) return;
  showError($('saved'), error);
  renderSaved();
}

// Drops any that have expired or been deleted elsewhere. If the server cannot
// be reached they all stay.
async function refreshSaved() {
  renderSaved();
  const list = savedBingos();
  if (!list.length) return;
  const answer = await post(`${appUrl}api/bingos/running`, { bingos: list.map(({ code, hostKey }) => ({ code, hostKey })) });
  if (!answer.running) return;
  running = answer.running;
  for (const bingo of list) if (!running.some((r) => r.code === bingo.code)) forgetBingo(bingo);
  renderSaved();
}

addEventListener('pageshow', refreshSaved); // also runs on coming back with the back button
addEventListener('storage', renderSaved); // another tab made or deleted one
