// The choice of who calls the numbers, on the home and admin pages.
import { appUrl, h } from './common.js';

const label = (v) => (v.about ? `${v.name} (${v.about})` : v.name);
const capital = (s) => s[0].toUpperCase() + s.slice(1);

/** The voices to offer. Empty if the server has no ElevenLabs key. */
export async function getVoices() {
  const res = await fetch(`${appUrl}api/voices`);
  const { voices = [] } = await res.json();
  return voices;
}

export function fillVoices(select, voices) {
  const accents = [...new Set(voices.map((v) => v.accent).filter(Boolean))].sort();
  const count = (a) => voices.filter((v) => v.accent === a).length;
  select.replaceChildren(
    h('option', { value: '' }, 'The usual caller'),
    h('option', { value: 'random' }, 'Random for each number'),
    h('optgroup', { label: 'By accent' }, accents.map((a) => h('option', { value: `accent:${a}` },
      count(a) > 1 ? `${capital(a)}, random from ${count(a)} voices` : capital(a)))),
    h('optgroup', { label: 'One voice' }, voices.map((v) => h('option', { value: v.id }, label(v)))));
}

/** Tick boxes for the voices that random may pick from. */
export const voiceTicks = (voices, onchange) => voices.map((v) =>
  h('label', {}, h('input', { type: 'checkbox', value: v.id, onchange }), label(v)));
