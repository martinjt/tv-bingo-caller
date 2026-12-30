// Turns a pasted or uploaded list into calls. Takes "22, Two little ducks" in
// most of the ways people write it, or plain calls in order from 1.

const EMOJI = '(?:\\p{RI}{2}|\\p{Extended_Pictographic}[\\p{M}\\p{Emoji_Modifier}\\p{Extended_Pictographic}\\u200d\\ufe0f]*)';
const LEADING = new RegExp(`^(${EMOJI})\\s*(.+)$`, 'u');
const ONLY = new RegExp(`^${EMOJI}$`, 'u');

/** "🦆 Two little ducks" becomes { icon: '🦆', text: 'Two little ducks' }. */
export function splitIcon(value) {
  const s = value.replace(/\s+/g, ' ').trim();
  const [, icon = '', text = s] = LEADING.exec(s) ?? [];
  return { icon, text: [...text].slice(0, 80).join('').trim() };
}

export function parsePhrases(input, { csv = false } = {}) {
  const text = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const comma = text.includes(',') || !text.includes(';') ? ',' : ';'; // Excel uses ; in much of Europe
  const rows = (csv ? parseCsv(text, comma) : text.split('\n').map((line) => line.split(/[\t|]/)))
    .map((cells) => cells.map((c) => c.trim()).filter(Boolean))
    .filter((cells) => cells.length)
    .map(readRow);
  if (rows.length && /^(number|no\.?|ball|#|calls?|phrases?)\b/i.test(rows[0].whole) && rows[0].n === undefined) rows.shift();

  // Mostly numbered: go by the numbers. Otherwise the order says which is which,
  // and a line like "2 little ducks" is a call that happens to start with a number.
  const numbered = rows.filter((r) => r.n !== undefined).length >= rows.length / 2;
  const calls = {};
  const skipped = [];
  rows.forEach((r, i) => {
    const n = numbered ? r.n : i + 1;
    const call = splitIcon(numbered ? r.rest ?? '' : r.whole);
    if (r.icon) call.icon = r.icon;
    if (n >= 1 && n <= 90 && call.text) calls[n] = call; else skipped.push(r.whole);
  });
  return { calls, skipped };
}

function readRow(cells) {
  const icon = cells.length > 1 && ONLY.test(cells.at(-1)) ? cells.at(-1) : '';
  const words = icon ? cells.slice(0, -1) : cells;
  const whole = words.join(', ');
  if (/^\d+$/.test(words[0])) return { n: Number(words[0]), rest: words.slice(1).join(', '), whole, icon };
  const m = /^(\d+)(?:\s*[,;:.)=–—-]\s*|\s+)(.+)$/.exec(whole);
  return m ? { n: Number(m[1]), rest: m[2], whole, icon } : { whole, icon };
}

function parseCsv(text, comma) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const endRow = () => { row.push(cell); rows.push(row); row = []; cell = ''; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === comma) { row.push(cell); cell = ''; }
    else if (c === '\n') endRow();
    else cell += c;
  }
  endRow();
  return rows;
}

/** The mark at the start tells Excel it is UTF-8, so the emoji survive. */
export const toCsv = (calls) => `\uFEFFnumber,call,emoji\r\n${calls.map((c, i) => `${i + 1},"${c.text.replaceAll('"', '""')}",${c.icon}\r\n`).join('')}`;

/** A file's text, or null if it is not text, such as a spreadsheet saved as .xlsx. */
export function readText(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes.includes(0)) return null;
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return new TextDecoder('windows-1252').decode(bytes); }
}
