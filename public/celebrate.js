import { ART, PARTY, fill, line, oval } from './decor.js';

// From the quiz app (Thingamaquiz): confetti cannons and showpieces, drawn on a
// canvas over the TV view. Every theme has its own cannons, things to fire and finale.
//
// Distances are in units of 1% of the screen's height, and times in seconds.

// ---- artwork: paths in a 100 by 100 box, or [width, paths] if wider ----

const { snowflake, heart, confetti: paper, flower, bat, balloon } = ART;

const streamer = (c) => [line(c, 11, 'M50 6C10 20 90 32 50 48S10 78 50 94')];
const star = (c) => [fill(c, 'M50 4L63 37 98 39 71 61 80 95 50 76 20 95 29 61 2 39 37 37z')];
const dot = (c) => [fill(c, oval(50, 50, 40))];
const present = (c, ribbon = '#fff') => [
  fill(c, 'M14 44h72v50h-72zM8 28h84v18h-84z'),
  fill(ribbon, 'M42 28h16v66h-16z'),
  line(ribbon, 7, 'M50 27C36 2 14 8 22 20 26 27 40 27 50 27 60 27 74 27 78 20 86 8 64 2 50 27'),
];
const bauble = (c) => [
  fill('#f4d27a', 'M41 8h18v16h-18z'), fill(c, oval(50, 57, 37)),
  line('#ffffffb0', 6, 'M16 56Q33 68 50 56T84 56'),
];
const egg = (c) => [
  fill(c, 'M50 4C70 4 84 38 84 60a34 34 0 0 1-68 0C16 38 30 4 50 4z'),
  line('#fff', 7, 'M20 50l12-9 12 9 12-9 12 9 11-8M19 70l13-8 12 8 12-8 12 8 12-8'),
];
const pumpkin = (c) => [
  fill('#3f7a2a', 'M44 6h13v20h-13z'),
  fill(c, oval(28, 57, 25, 34) + oval(72, 57, 25, 34)), fill('#ff9440', oval(50, 57, 24, 36)),
  fill('#2a0f00', 'M22 52l12-17 12 17zM54 52l12-17 12 17zM20 62h60c-6 28-54 28-60 0z'),
];
const sweet = (c) => [
  fill(c, 'M30 50L4 28v44zM70 50L96 28v44z'), fill(c, oval(50, 50, 26)),
  line('#fff', 7, 'M40 32Q54 50 40 68M58 30Q72 50 58 70'),
];
const ghost = () => [
  fill('#f4f1ff', 'M14 94V46a36 40 0 0 1 72 0V94L74 83 62 94 50 83 38 94 26 83z'),
  fill('#1b1033', oval(37, 42, 6, 9) + oval(63, 42, 6, 9) + oval(50, 63, 7, 9)),
];
const bunny = (c) => [
  fill('#fff', oval(12, 68, 10)),
  fill(c, `${oval(38, 70, 28, 22)}${oval(70, 50, 18, 16)}M60 40C44 22 46 2 54 4 64 6 68 24 68 38zM70 38C64 18 72 0 79 4 87 9 82 28 77 40z`),
  fill('#ffb3d1', 'M61 34C54 22 52 10 55 10 60 12 64 24 65 34z'),
  fill(c, oval(26, 90, 17, 7) + oval(60, 89, 11, 6)),
  fill('#2b1b3d', oval(76, 47, 3)), fill('#ff6f9f', oval(88, 53, 3.4, 2.6)),
];
const reindeer = (x) => [
  line('#6b3d1e', 5, `M${x + 6} 64L${x - 6} 86M${x + 12} 66L${x + 8} 90M${x + 38} 64L${x + 52} 82M${x + 34} 66L${x + 44} 90`),
  fill('#8a5229', `${oval(x + 22, 58, 23, 11)}M${x + 34} 56L${x + 46} 30 ${x + 56} 36 ${x + 44} 64z${oval(x + 56, 34, 11, 7)}`),
  line('#d9b98a', 3, `M${x + 50} 28C${x + 46} 18 ${x + 40} 16 ${x + 38} 6M${x + 46} 18L${x + 52} 8M${x + 53} 28C${x + 55} 18 ${x + 60} 16 ${x + 62} 8`),
  fill('#fff', oval(x + 1, 52, 4)), fill('#ff2f2f', oval(x + 67, 33, 4)),
];
const sleigh = () => [320, [
  line('#ffd23f', 2.5, 'M104 56L300 48'),
  fill('#8a5a2b', oval(30, 36, 24, 26)), fill('#6d451f', 'M20 8h20l-4 9h-12z'),
  fill('#d81f2a', oval(78, 44, 18, 22)), fill('#ffdfc4', oval(80, 20, 10)),
  fill('#fff', 'M70 20h21c2 20-6 24-10 24s-12-6-11-24z'), fill('#ffdfc4', 'M75 17h14v7h-14z'),
  fill('#d81f2a', 'M68 15C70 0 84-2 92 12z'), fill('#fff', `M67 12h26v6h-26z${oval(66, 13, 4)}`),
  line('#d81f2a', 9, 'M84 38L104 48'), fill('#fff', oval(105, 49, 5)),
  fill('#b3121d', 'M2 36C8 52 20 54 60 54 90 54 100 50 116 34 122 58 112 80 92 80H26C8 80 0 62 2 36z'),
  line('#ffd23f', 4, 'M4 38C10 52 22 55 60 55 90 55 101 51 115 37M30 80v10M88 80v10M8 91H104C122 91 126 78 118 74'),
  ...reindeer(150), ...reindeer(235),
]];

// Cannons point straight up and turn about the middle of their base.
const tube = (body, stripe, rim) => [
  fill(body, 'M31 18h38l5 82H26z'),
  fill(stripe, 'M30 44L70 28 71 42 29 58zM28 72L72 56 73 70 27 86z'),
  fill(rim, 'M25 8h50v14h-50z'),
];
const popper = (body, stripe, rim) => [
  fill(body, 'M24 16h52L56 100H44z'), fill(stripe, 'M28 34h44l-4 15H32zM36 66h28l-4 15H40z'), fill(rim, `${oval(50, 16, 29, 8)}`),
];
const bottle = () => [
  fill('#1f6b3c', 'M42 8h16v24c0 12 12 14 12 30v38H30V62c0-16 12-18 12-30z'),
  fill('#ffd76a', 'M40 6h20v24h-20z'), fill('#f6eed8', 'M30 66h40v22h-40z'), fill('#d9a520', 'M30 74h40v6h-40z'),
];

// ---- what each theme fires, and its finale ----

// Light pieces shoot out and flutter down. Heavy ones are lobbed.
const light = (draw, colours, size, share = 1) => ({ draw, colours, size, share });
const flat = (draw, colours, size, share = 1) => ({ draw, colours, size, share, tumble: true });
const heavy = (draw, colours, size, share = 1) => ({ draw, colours, size, share, heavy: true });

const GOLD = ['#ffd76a', '#fff4cf', '#e8b93a', '#d7dcf0'];
const PINKS = ['#ff5c8a', '#ffc4d6', '#fff', '#ff86a8'];
const PASTELS = ['#ff8fb8', '#4cc9d6', '#ffcf5c', '#c9b6ff'];

const SHOWS = {
  classic: {
    cannon: popper('#dc2410', '#ffd60a', '#fff'),
    ammo: [flat(paper, PARTY, 3.4, 6), light(streamer, PARTY, 7, 2), light(star, ['#ffd60a'], 4)],
    finale: (show) => fireworks(show, PARTY),
  },
  christmas: {
    cannon: tube('#fff', '#e0212d', '#ffd23f'),
    ammo: [light(snowflake, ['#fff'], 5, 4), flat(paper, ['#ff4a3d', '#ffd23f', '#4fd66b', '#fff'], 3.2, 4),
      heavy(bauble, ['#ff4a3d', '#ffc21f', '#4db4ff'], 7, 1), heavy(present, ['#e0212d', '#4db4ff', '#ffc21f'], 8, 1)],
    finale: sleighRide,
  },
  newyear: {
    cannon: bottle(),
    ammo: [flat(paper, GOLD, 3.2, 5), light(streamer, GOLD, 7, 2), light(star, GOLD, 4.5, 2), light(dot, ['#fff4cf'], 2, 2)],
    finale: (show) => fireworks(show, ['#ffd76a', '#ff8fc7', '#8fe3ff', '#fff'], undefined, 14),
  },
  valentines: {
    cannon: tube('#ff86a8', '#fff', '#cf1230'),
    ammo: [light(heart, PINKS, 6, 5), flat(paper, PINKS, 3, 2), light(flower, ['#ff86a8', '#fff'], 5, 1)],
    finale: (show) => fireworks(show, PINKS, heartShape),
  },
  easter: {
    cannon: tube('#c9b6ff', '#ffe769', '#ff8fb8'),
    ammo: [light(flower, ['#ffb3d1', '#fff', '#c9b6ff'], 5.5, 4), flat(paper, PASTELS, 3.2, 3), heavy(egg, PASTELS, 8, 2)],
    finale: bunnyHop,
  },
  halloween: {
    cannon: tube('#1a0f2e', '#ff7a1a', '#ff9d2e'),
    ammo: [light(bat, ['#0c0716'], 8, 3), flat(paper, ['#ff9d2e', '#b98bff', '#f4f1ff'], 3.2, 3),
      heavy(sweet, ['#ff5c8a', '#b98bff', '#ff9d2e'], 7, 2), heavy(pumpkin, ['#ff7a1a'], 9, 1)],
    finale: haunting,
  },
  birthday: {
    cannon: popper('#ff6fa5', '#fff', '#5ce1e6'),
    ammo: [flat(paper, PARTY, 3.4, 5), light(streamer, PARTY, 7, 3), light(star, PARTY, 4.5, 2)],
    finale: balloonRelease,
  },
};

// The quiz's shows, matched to the looks here.
const LOOKS = { seaside: 'birthday', velvet: 'newyear', disco: 'classic', arcade: 'classic', christmas: 'christmas', clear: 'classic' };

const between = (low, high) => low + Math.random() * (high - low);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const heartShape = (a) => [16 * Math.sin(a) ** 3 / 17, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17];
const circle = (a) => [Math.cos(a), Math.sin(a)];

// A shell explodes into a ring of sparks. Heart shells keep their outline.
function firework(show, colours, shape = circle) {
  const x = between(0.1, 0.9) * show.width;
  const y = between(14, 48);
  const colour = pick(colours);
  const speed = between(38, 62);
  show.bang('firework');
  const count = 44;
  for (let i = 0; i < count; i++) {
    const [dx, dy] = shape((i / count) * 2 * Math.PI);
    const pace = speed * (shape === circle ? between(0.35, 1) : 1);
    show.add({ draw: dot, colour, size: 1.5, x, y, vx: dx * pace, vy: dy * pace, drag: 1.9, gravity: 9, life: between(1.3, 1.9), fade: 0.9 });
  }
}
function fireworks(show, colours, shape, count = 10) {
  for (let i = 0; i < count; i++) show.after(0.7 + i * 0.6 + between(0, 0.3), () => firework(show, colours, shape));
}

function sleighRide(show) {
  const time = 8;
  const size = 17;
  const at = (t) => ({ x: -35 + (show.width + 70) * (t / time), y: 17 + Math.sin(t * 1.6) * 5, turn: Math.cos(t * 1.6) * 0.07 });
  show.after(1, () => show.add({ draw: sleigh, size, life: time, path: at }));
  for (let t = 1.4; t < time - 1; t += 0.4) {
    show.after(1 + t, () => {
      const { x, y } = at(t);
      show.add({ draw: present, colour: pick(['#e0212d', '#4db4ff', '#ffc21f', '#4fd66b']), size: 7, x: x - 15, y: y + 7, vx: 12, vy: 0, spin: between(-2, 2), drag: 0.3, gravity: 32, life: 6 });
    });
  }
}

function bunnyHop(show) {
  ['#fff', '#d9b48f', '#fff', '#c7bfd6', '#f3d9b8'].forEach((colour, i) => {
    const size = between(17, 23);
    const hop = between(0.55, 0.7);
    const time = 8;
    show.after(0.6 + i * 0.9, () => show.add({
      draw: bunny, colour, size, life: time,
      path: (t) => {
        const swing = (t % hop) / hop;
        return { x: -15 + (show.width + 30) * (t / time), y: 97 - size / 2 - Math.sin(swing * Math.PI) * 15, turn: (swing - 0.5) * 0.5 };
      },
    }));
  });
}

function haunting(show) {
  for (let i = 0; i < 8; i++) {
    const x = ((i + between(0.2, 0.8)) / 8) * show.width;
    const time = between(5, 7);
    show.after(0.5 + (i * 3 % 8) * 0.5, () => show.add({
      draw: ghost, size: between(15, 24), life: time, alpha: 0.88,
      path: (t) => ({ x: x + Math.sin(t * 2 + i) * 6, y: 115 - 140 * (t / time), turn: Math.sin(t * 2.4 + i) * 0.14 }),
    }));
  }
  for (let i = 0; i < 24; i++) {
    const y = between(5, 70);
    const time = between(2.6, 4);
    const way = i % 2 ? 1 : -1;
    show.after(0.8 + i * 0.22, () => show.add({
      draw: bat, colour: '#0c0716', size: between(8, 15), life: time, flap: true,
      path: (t) => ({ x: show.width / 2 + way * (t / time - 0.5) * (show.width + 30), y: y + Math.sin(t * 5 + i) * 5, turn: 0 }),
    }));
  }
}

function balloonRelease(show) {
  for (let i = 0; i < 34; i++) {
    const x = between(0.02, 0.98) * show.width;
    const time = between(4.5, 7);
    show.after(0.5 + between(0, 3.5), () => show.add({
      draw: balloon, colour: pick(PARTY), size: between(14, 24), life: time,
      path: (t) => ({ x: x + Math.sin(t * 1.5 + i) * 4, y: 115 - 135 * (t / time), turn: Math.sin(t * 1.5 + i) * 0.12 }),
    }));
  }
}

// ---- cannons ----

const CANNON = 30;
function salvo(show, { cannon, ammo }, pieces, volleys) {
  const every = 2.4;
  const lead = 0.35; // time to roll into place
  const stay = lead + (volleys - 1) * every + 1.1;
  const bag = ammo.flatMap((kind) => Array(kind.share).fill(kind));
  for (const side of [-1, 1]) {
    const x = side < 0 ? show.width * 0.05 : show.width * 0.95;
    const aim = -side * Math.atan2(show.width * 0.42, 95); // from upright, towards the middle
    show.add({
      draw: () => cannon, key: 'cannon', size: CANNON, life: stay, base: true,
      path: (t) => {
        const arrive = Math.min(1, t / lead, (stay - t) / 0.35);
        const since = t < lead ? 9 : (t - lead) % every;
        const recoil = t < lead + (volleys - 1) * every + every ? 5 * Math.exp(-since * 7) : 0;
        return { x: x - Math.sin(aim) * recoil, y: 104 + (1 - arrive) * 45 + Math.cos(aim) * recoil, turn: aim };
      },
    });
    for (let v = 0; v < volleys; v++) {
      show.after(lead + v * every, () => {
        if (side < 0) show.bang('cannon'); // both fire together, so one bang
        for (let i = 0; i < pieces; i++) {
          const kind = pick(bag);
          const angle = aim + between(-0.3, 0.3);
          const speed = kind.heavy ? between(85, 135) : between(90, 265);
          show.add({
            draw: kind.draw, colour: pick(kind.colours), size: kind.size * between(0.75, 1.2), tumble: kind.tumble,
            x: x + Math.sin(aim) * CANNON * 0.85, y: 104 - Math.cos(aim) * CANNON * 0.85,
            vx: Math.sin(angle) * speed, vy: -Math.cos(angle) * speed,
            drag: kind.heavy ? 0.5 : 2.2, gravity: kind.heavy ? 75 : 42,
            turn: between(0, 6.3), spin: between(-4, 4), life: 7,
          });
        }
      });
    }
  }
}

// ---- the stage ----

const FADE = 0.3;
const MAX_PIXELS = 1280 * 720; // plenty for confetti, and TV sticks are slow
const still = matchMedia('(prefers-reduced-motion: reduce)');

// Runs celebrations on a canvas. `bang(kind)` is called as each one goes off,
// with 'cannon' or 'firework', for anyone who wants to add sound.
export function createCelebrations(canvas, { bang = () => {}, pieces = 75 } = {}) {
  const context = canvas.getContext('2d');
  let things = [];
  let queue = []; // { at, run }
  let clock = 0;
  let previous;
  let frame;
  let clearing = 0; // seconds left of fading out
  let scale = 1; // canvas pixels per unit
  let sprites = new Map();

  const show = {
    width: 100,
    bang,
    add: (thing) => things.push({ age: 0, turn: 0, phase: Math.random() * 6.3, ...thing }),
    after: (delay, run) => queue.push({ at: clock + delay, run }),
  };

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (w * h)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    scale = canvas.height / 100;
    show.width = canvas.width / scale;
    sprites = new Map();
  }

  // Drawing each shape once and stamping copies is far cheaper than redrawing it.
  function sprite({ draw, colour, key = draw, size }) {
    const id = sprites.get(key) ?? sprites.set(key, new Map()).get(key);
    const height = Math.ceil((size * scale) / 32) * 32; // so near sizes share one
    const name = `${colour} ${height}`;
    if (id.has(name)) return id.get(name);
    const art = draw(colour);
    const [width, paths] = typeof art[0] === 'number' ? art : [100, art];
    const image = document.createElement('canvas');
    image.height = height;
    image.width = Math.ceil((height * width) / 100);
    const pen = image.getContext('2d');
    pen.scale(height / 100, height / 100);
    pen.lineCap = 'round';
    for (const p of paths) {
      const shape = new Path2D(p.d);
      if (p.fill !== 'none') { pen.fillStyle = p.fill; pen.fill(shape); }
      if (p.stroke) { pen.strokeStyle = p.stroke; pen.lineWidth = p['stroke-width']; pen.stroke(shape); }
    }
    id.set(name, image);
    return image;
  }

  function move(p, dt) {
    p.age += dt;
    if (p.path) { Object.assign(p, p.path(p.age)); return; }
    const slow = Math.exp(-p.drag * dt);
    p.vx *= slow;
    p.vy = p.vy * slow + p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.turn += (p.spin ?? 0) * dt;
  }

  function paint(p, fade) {
    const image = sprite(p);
    const height = p.size * scale;
    const width = (height * image.width) / image.height;
    const left = p.life - p.age;
    context.globalAlpha = fade * (p.alpha ?? 1) * (p.fade ? Math.min(1, left / p.fade) : 1);
    context.setTransform(1, 0, 0, 1, p.x * scale, p.y * scale);
    context.rotate(p.turn);
    if (p.tumble) context.scale(1, Math.cos(p.age * 7 + p.phase));
    if (p.flap) context.scale(1, 0.75 + 0.25 * Math.sin(p.age * 22 + p.phase));
    context.drawImage(image, -width / 2, p.base ? -height : -height / 2, width, height);
  }

  function step(now) {
    const dt = Math.min(0.05, (now - (previous ?? now)) / 1000); // no leaps after a stutter
    previous = now;
    clock += dt;
    const due = queue.filter((q) => q.at <= clock);
    queue = queue.filter((q) => q.at > clock);
    for (const q of due) q.run();
    if (clearing) {
      clearing = Math.max(0, clearing - dt);
      if (!clearing) things = [];
    }
    for (const p of things) move(p, dt);
    things = things.filter((p) => p.age < p.life && (p.path || p.y < 115));

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
    context.clearRect(0, 0, canvas.width, canvas.height);
    const fade = clearing ? clearing / FADE : 1;
    for (const p of things) paint(p, fade);
    if (things.length || queue.length) frame = requestAnimationFrame(step);
    else frame = undefined;
  }

  // Clears the screen quickly, for when the next question is due.
  function stop() {
    queue = [];
    if (things.length) clearing ||= FADE;
  }

  function start(theme, big) {
    if (still.matches || document.hidden) return;
    queue = [];
    things = [];
    clearing = 0;
    resize();
    const plan = SHOWS[LOOKS[theme]] ?? SHOWS.classic;
    salvo(show, plan, pieces, big ? 3 : 1);
    if (big) plan.finale(show);
    if (!frame) { previous = undefined; frame = requestAnimationFrame(step); }
  }

  addEventListener('resize', () => { if (frame) resize(); });
  return {
    correct: (theme) => start(theme, false),
    winner: (theme) => start(theme, true),
    stop,
  };
}
