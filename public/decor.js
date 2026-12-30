import { h } from './common.js';

// Theme artwork for the TV, shared with the quiz app (Thingamaquiz). Drawn here rather than with emoji, which look
// different, or are missing, on some TVs.

function svg(viewBox, paths, attrs = {}) {
  const make = (tag, props) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(props)) node.setAttribute(key, value);
    return node;
  };
  const root = make('svg', { viewBox, ...attrs });
  root.append(...paths.map((p) => make('path', p)));
  return root;
}

export const fill = (colour, d) => ({ d, fill: colour });
export const line = (colour, width, d) => ({ d, fill: 'none', stroke: colour, 'stroke-width': width, 'stroke-linecap': 'round' });
export const oval = (x, y, rx, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0z`;
const spokes = (count, draw) => Array.from({ length: count }, (_, i) => {
  const angle = (i * 2 * Math.PI) / count;
  return draw((along, across = 0) => [
    50 + along * Math.cos(angle) - across * Math.sin(angle),
    50 + along * Math.sin(angle) + across * Math.cos(angle),
  ].map((n) => n.toFixed(1)).join(' '));
}).join('');

// ---- things that drift about, each in a 100 by 100 box ----

const snowflake = () => [line('#fff', 7, spokes(6, (at) => `M50 50L${at(44)}M${at(26)}L${at(38, 12)}M${at(26)}L${at(38, -12)}`))];
const heart = (c) => [fill(c, 'M50 90C8 60 2 38 13 22 24 7 43 12 50 29 57 12 76 7 87 22 98 38 92 60 50 90z')];
const burst = (c) => [line(c, 3, spokes(12, (at) => `M${at(16)}L${at(34)}M${at(42)}L${at(46)}`))];
const confetti = (c) => [fill(c, 'M30 15h40v70h-40z')];
const flower = (c) => [
  fill(c, spokes(5, (at) => { const [x, y] = at(25).split(' ').map(Number); return oval(x, y, 20); })),
  fill('#ffd60a', oval(50, 50, 13)),
];
const bat = () => [fill('#0c0716', 'M50 40L45 28 42 39C32 29 18 27 1 35 12 40 16 48 17 60 24 53 31 54 36 62 41 57 47 61 50 73 53 61 59 57 64 62 69 54 76 53 83 60 84 48 88 40 99 35 82 27 68 29 58 39L55 28z')];
const balloon = (c) => [
  line('#fff', 2, 'M50 70C44 80 56 88 50 99'),
  fill(c, `${oval(50, 36, 28, 34)}M44 76L50 67 56 76z`),
  line('#ffffffa0', 5, 'M33 34C33 24 38 17 45 14'),
];

// Also fired from the cannons in celebrate.js.
export const ART = { snowflake, heart, confetti, flower, bat, balloon };

// ---- things that hang along the top, drawn around the point they hang from ----

const bulb = (c, x, y) => [fill('#20303a', `M${x - 3} ${y - 2}h6v6h-6z`), { ...fill(c, `M${x - 4} ${y + 4}h8c5 9 1 16-4 19-5-3-9-10-4-19z`), class: 'bulb' }];
const flag = (c, x, y) => [fill(c, `M${x - 15} ${y - 2}h30l-15 25z`)];
export const PARTY = ['#ffd60a', '#ff6fa5', '#5ce1e6', '#b8f35d', '#ffa552'];

const gull = (c) => [line(c, 9, 'M6 44C20 22 38 26 50 50 62 26 80 22 94 44')];
const spark = (c) => [fill(c, 'M50 4C54 38 62 46 96 50 62 54 54 62 50 96 46 62 38 54 4 50 38 46 46 38 50 4z')];
// Drawn on an 11 by 8 grid, like the original.
const invader = (c) => [fill(c, ['00100000100', '00010001000', '00111111100', '01101110110', '11111111111', '10111111101', '10100000101', '00011011000']
  .flatMap((row, y) => [...row].map((on, x) => (on === '1' ? `M${x * 9} ${y * 9 + 14}h9.3v9.3h-9.3z` : ''))).join(''))];

const DECOR = {
  seaside: { pieces: { draw: gull, colours: ['#fff'], count: 9, motion: 'fly', size: [5, 11] } },
  velvet: { pieces: { draw: spark, colours: ['#ffe9b8', '#e9b949'], count: 22, motion: 'rise', size: [1.5, 4] } },
  disco: { pieces: { draw: burst, colours: ['#ffe14d', '#17c9c3', '#fff', '#ff9ad5'], count: 10, motion: 'burst', size: [24, 46] } },
  arcade: { pieces: { draw: invader, colours: ['#7dff9a', '#ff3fa4', '#4de1ff'], count: 12, motion: 'fly', size: [5, 10] } },
  christmas: {
    pieces: { draw: snowflake, colours: ['#fff'], count: 26, motion: 'fall', size: [2.5, 6] },
    garland: { draw: bulb, colours: ['#ff4a3d', '#ffd23f', '#4fd66b', '#4db4ff'], cord: '#20303a' },
    ground: fill('#fff', 'M0 40V22C150 2 300 6 470 20S760 34 930 14 1280 4 1420 18 1550 24 1600 14V40z'),
  },
};

// Spread evenly but not in a pattern: multiples of an irrational number,
// keeping the fraction, never bunch up.
const scatter = (i, by) => ((i + 1) * by) % 1;

function pieces({ draw, colours, count, motion, size: [small, large] }) {
  return Array.from({ length: count }, (_, i) => {
    const time = 14 + scatter(i, 0.618) * 14;
    return h('span', {
      class: `piece ${motion}`,
      vars: {
        x: `${(scatter(i, 0.7549) * 100).toFixed(1)}vw`,
        y: `${(scatter(i, 0.5698) * 88).toFixed(1)}vh`,
        size: `${(small + scatter(i, 0.4142) * (large - small)).toFixed(1)}vh`,
        time: `${time.toFixed(1)}s`,
        delay: `${(-scatter(i, 0.3247) * time).toFixed(1)}s`,
      },
    }, svg('0 0 100 100', draw(colours[i % colours.length])));
  });
}

const SWAGS = 8;
function garland({ draw, colours, cord }) {
  const spots = [[25, 10], [75, 21], [125, 21], [175, 10]]; // on the curve below
  return h('div', { class: 'garland' }, Array.from({ length: SWAGS }, (_, n) => svg('0 0 200 48', [
    line(cord, 2.5, 'M0 0Q100 48 200 0'),
    ...spots.flatMap(([x, y], i) => draw(colours[(n * spots.length + i) % colours.length], x, y)),
  ])));
}

// Everything to draw behind the TV view for a theme. Big and clear has nothing.
export function decor(theme) {
  const d = DECOR[theme];
  if (!d) return [];
  return [
    ...pieces(d.pieces),
    d.ground && svg('0 0 1600 40', [d.ground], { class: 'ground', preserveAspectRatio: 'none' }),
    d.garland && garland(d.garland),
  ].filter(Boolean);
}
