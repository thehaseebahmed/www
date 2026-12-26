// One hundred dots. Every scene says where each of them should be at a given moment, and
// stage.ts moves them there. Distances are in units: the stage is always at least 10 by 10.

export const COUNT = 100;
/** The one coloured dot. Every scene gives it something to do. */
export const HERO = 44;

export interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Opacity */
  a: number;
  /** Changes when a dot leaves one side and comes back on the other, so it jumps instead of flying back. */
  lap?: number;
}

export interface Label {
  text: string;
  x: number;
  y: number;
  align: 'left' | 'right';
}

export interface Moment {
  /** Seconds since the scene began */
  t: number;
  /** Half the stage's width and height */
  ex: number;
  ey: number;
  pointer: { x: number; y: number } | null;
  /** How far the page has moved the background, in units */
  drift: number;
  /** How much of the page has been read, from 0 to 1 */
  read: number;
}

export interface Job {
  org: string;
  from: number;
  to: number;
}

export type Scene = (i: number, m: Moment) => Spot;

const TAU = Math.PI * 2;
/** A steady pseudo-random number from 0 to 1 */
const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
const dot = (x: number, y: number, size: number, a = 1, lap = 0): Spot => ({ x, y, w: size, h: size, a, lap });
const ease = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};
/** Fades in at 0 and out at 1 */
const edges = (p: number, width = 0.12) => ease(Math.min(p, 1 - p) / width);

const GAP = 0.94;
const grid = (i: number) => ({ x: ((i % 10) - 4.5) * GAP, y: (Math.floor(i / 10) - 4.5) * GAP });

/** The front of the postcard, on a card that is wider than tall and on one that is taller. In the card's own pixels, 30 to a unit. */
const CARDS = {
  wide: {
    size: [480, 300],
    route: [150, 62, 210, 12, 290, 16, 350, 60],
    water: { from: 292, to: 454, y: 220 },
    // What the stars keep clear of
    clear: [[36, 40, 86, 96], [100, 62, 160, 220], [60, 84, 190, 220], [30, 150, 230, 220], [284, 66, 462, 220], [140, 22, 210, 72], [180, 8, 330, 42], [310, 20, 366, 70]],
    sky: 200,
  },
  tall: {
    size: [300, 450],
    route: [138, 46, 236, 30, 290, 146, 180, 220],
    water: { from: 114, to: 276, y: 380 },
    clear: [[30, 24, 84, 80], [90, 44, 170, 260], [50, 68, 190, 260], [10, 134, 226, 260], [100, 218, 290, 400], [130, 34, 210, 70], [190, 40, 270, 210], [160, 200, 250, 240]],
    sky: 380,
  },
};
const starsOf = ({ size, clear, sky }: typeof CARDS.wide | typeof CARDS.tall) => {
  const found: number[][] = [];
  let n = 5;
  while (found.length < 47) {
    // Of a handful of free places, the one furthest from the other stars
    let best = [0, 0];
    let room = -1;
    for (let tries = 0; tries < 12; ) {
      const [x, y] = [14 + noise(n++) * (size[0] - 28), 12 + noise(n++) * (sky - 12)];
      if (clear.some(([l, t, r, b]) => x > l && x < r && y > t && y < b)) continue;
      tries++;
      const d = Math.min(...found.map(([a, b]) => Math.hypot(a - x, b - y)), 999);
      if (d > room) [best, room] = [[x, y], d];
    }
    found.push(best);
  }
  return found;
};
const stars = { wide: starsOf(CARDS.wide), tall: starsOf(CARDS.tall) };

/** The postcard: the way from Pakistan to Amsterdam, the stars and the canal. The coloured dot makes the trip. */
const postcard: Scene = (i, { t, ex, ey }) => {
  const kind = ex > ey ? 'wide' : 'tall';
  const { size, route, water } = CARDS[kind];
  const put = (x: number, y: number, w: number, h = w, a = 1): Spot => ({
    x: (x - size[0] / 2) / 30,
    y: (y - size[1] / 2) / 30,
    w: w / 30,
    h: h / 30,
    a,
  });
  const along = (p: number) =>
    [0, 1].map(
      (k) => (1 - p) ** 3 * route[k] + 3 * (1 - p) ** 2 * p * route[k + 2] + 3 * (1 - p) * p * p * route[k + 4] + p ** 3 * route[k + 6],
    );
  if (i === HERO) {
    const [x, y] = along(ease(Math.abs(((t / 7 + 1.15) % 2) - 1) * 1.3 - 0.15));
    return put(x, y, 14);
  }
  const n = i > HERO ? i - 1 : i;
  if (n < 22) {
    const [x, y] = along(n / 21);
    return put(x, y, 4);
  }
  if (n < 52) {
    const [row, k] = [Math.floor((n - 22) / 10), (n - 22) % 10];
    const x = water.from + 8 + row * 5 + k * ((water.to - water.from - 24) / 9) + Math.sin(t * 0.8 + row * 2) * 4;
    return put(x, water.y + row * 7, 9 - row * 1.5, 2, 0.85 - row * 0.2);
  }
  const [x, y] = stars[kind][n - 52];
  return put(x, y, 2 + noise(n) * 1.6, undefined, 0.35 + 0.4 * Math.sin(t * (0.6 + noise(n + 5)) + n) ** 2);
};

/** The stamp on the back: a calm grid with a ripple that starts at the coloured dot, or at the pointer. */
const ripple: Scene = (i, { t, pointer }) => {
  const { x, y } = grid(i);
  const from = pointer ?? grid(HERO);
  const d = Math.hypot(x - from.x, y - from.y);
  const wave = Math.sin(d * 1.05 - t * 1.7) * 0.5 + 0.5;
  if (i === HERO) return dot(x, y, 0.62);
  return dot(x, y, 0.16 + 0.4 * wave * wave);
};

/** Orlok: every few letters typed leave fewer rows, until one is left. The coloured dot is on the pick. */
const LEFT = [[0, 1, 2, 3, 4], [1, 3, 4], [3]];
const launcher: Scene = (i, { t }) => {
  const c = t % 9;
  const typed = Math.max(0, Math.min(9, Math.floor((c - 1.4) * 2)));
  const left = LEFT[typed < 3 ? 0 : typed < 6 ? 1 : 2];
  const rowY = (place: number) => -1.25 + place * 0.98;
  if (i === HERO) return dot(-3.25, rowY(0), 0.56);
  const n = i > HERO ? i - 1 : i;
  if (n === 0) return { x: 0, y: rowY(0), w: 7.7, h: 0.86, a: 0.12 };
  if (n < 10) return dot(-3.25 + (n - 1) * 0.36, -2.75, 0.24, n <= typed ? 1 : 0);
  if (n < 35) {
    const [row, piece] = [Math.floor((n - 10) / 5), (n - 10) % 5];
    const place = left.indexOf(row);
    const shown = place < 0 ? 0 : 1;
    const y = rowY(Math.max(0, place));
    const name = 1.3 + noise(row + 3) * 1.3;
    if (piece === 0) return dot(-3.25, y, 0.46, place > 0 ? 1 : 0);
    if (piece === 1) return { x: -2.7 + name / 2, y, w: name, h: 0.24, a: shown };
    if (piece === 2) return { x: -2.45 + name + 0.5, y, w: 1, h: 0.24, a: shown * 0.35 };
    return dot(2.95 + (piece - 3) * 0.4, y, 0.22, shown * 0.35);
  }
  const [x, y] = outline((n - 35) / 64, 8.6, 7);
  return dot(x, y + 0.1, 0.18);
};

/** Gots: evidence comes in from two sides that never meet. The coloured dot weighs it, and drops what doesn't count. */
const lanes: Scene = (i, { t, ex }) => {
  if (i === HERO) return dot(Math.sin(t * 0.7) * 0.45, 0, 1.5 + Math.sin(t * 2.1) * 0.08);
  const n = i > HERO ? i - 1 : i;
  const side = n % 2 ? 1 : -1;
  const row = Math.floor(n / 2) % 5;
  const reach = Math.min(ex - 0.4, 8.2);
  const along = Math.floor(n / 10) / 10 + noise(row * 2 + side) + t * (0.06 + 0.012 * noise(row + side * 9));
  const p = along % 1;
  const dropped = noise(n + 300) > 0.7 ? ease((p - 0.62) / 0.3) : 0;
  const y = (row - 2) * 1.5 * (1 - ease((p - 0.35) / 0.6));
  const size = side < 0 ? 0.42 : 0.3;
  return dot(side * (reach - p * (reach - 0.7)), y + dropped * 3, size, edges(p, 0.07) * (1 - dropped), Math.floor(along));
};

/** Smaller things: little dots around a big one. */
const gather: Scene = (i, { t }) => {
  if (i === HERO) return dot(0, 0, 3.1 + Math.sin(t * 1.6) * 0.16);
  const ring = i % 3;
  const angle = (Math.floor(i / 3) / 33) * TAU + t * (0.1 - ring * 0.035) + ring * 0.09;
  const radius = 2.7 + ring * 0.8 + Math.sin(t * 1.6 - ring * 0.7) * 0.1;
  return dot(Math.cos(angle) * radius, Math.sin(angle) * radius, 0.34 - ring * 0.09, 1 - ring * 0.25);
};

/** A point on the edge of a rectangle around the middle, for `p` from 0 to 1 */
function outline(p: number, w: number, h: number) {
  const d = p * 2 * (w + h);
  if (d < w) return [d - w / 2, -h / 2];
  if (d < w + h) return [w / 2, d - w - h / 2];
  if (d < 2 * w + h) return [w * 1.5 + h - d, h / 2];
  return [-w / 2, 1.5 * h + 2 * w - d];
}

/** Career: the years on a line. Each job climbs one step. */
export const makeCareer = (jobs: Job[]) => {
  const start = Math.min(...jobs.map((j) => j.from));
  const end = Math.max(...jobs.map((j) => j.to));
  const steps = [...jobs].sort((a, b) => a.from - b.from);
  const reach = (ex: number) => Math.min(ex - 0.7, 8.2);
  const height = (n: number) => (steps.length / 2 - 0.5 - n) * 1.25;

  const scene: Scene = (i, { t, ex }) => {
    // The coloured dot is today, at the very end of the line.
    const n = i === HERO ? COUNT - 1 : i === COUNT - 1 ? HERO : i;
    const year = start + ((n + 0.5) / COUNT) * (end - start);
    const step = steps.findLastIndex((j) => j.from <= year);
    const r = reach(ex);
    const size = Math.min(0.3, ((2 * r) / COUNT) * 1.9);
    const pass = Math.exp(-(((((t * 0.16) % 1.3) - n / COUNT) * 14) ** 2));
    return dot(-r + ((n + 0.5) / COUNT) * 2 * r, height(step), i === HERO ? 0.5 : size * (0.75 + 0.75 * pass));
  };
  const labels = (ex: number): Label[] => {
    const r = reach(ex);
    const at = (year: number) => -r + ((year - start) / (end - start)) * 2 * r;
    return steps.map((j, n) => {
      const late = at(j.from) > 0;
      return { text: j.org, x: late ? at(j.from) - 0.35 : at(j.to) + 0.35, y: height(n), align: late ? 'right' : 'left' };
    });
  };
  return { scene, labels };
};

/** Contact: a filter coffee. Hot water drips through the cone and the jug fills up. */
const STEP = 0.46;
const brew = (() => {
  const spots: { x: number; y: number; glass: boolean }[] = [];
  const rows = (counts: number[], top: number, glass: boolean) =>
    counts.forEach((n, row) => {
      for (let k = 0; k < n; k++) spots.push({ x: (k - (n - 1) / 2) * STEP, y: top + row * STEP, glass });
    });
  rows([10, 8, 6, 4], -3.1, false);
  rows([7], -1.15, false);
  rows([6, 8, 9, 9, 8], 1.5, true);
  return spots;
})();
const JUG = { top: 1.5, bottom: 1.5 + STEP * 4 };

const filter: Scene = (i, { t }) => {
  // The coloured dot is a drop of coffee.
  const n = i === HERO ? COUNT - 1 : i === COUNT - 1 ? HERO : i;
  if (n < brew.length) {
    const { x, y, glass } = brew[n];
    const level = JUG.bottom - (JUG.bottom - JUG.top + STEP) * ease((t % 14) / 10) * (1 - ease((t % 14) - 13));
    return dot(x, y, 0.38, glass ? 0.16 + 0.84 * ease((y - level) / STEP + 0.5) : 1);
  }
  const k = n - brew.length;
  if (n >= COUNT - 4) {
    const along = t * 0.55 + (COUNT - 1 - n) / 4;
    const p = along % 1;
    return dot(0, -0.75 + p * p * 1.95, 0.3, edges(p, 0.1), Math.floor(along));
  }
  const plume = k % 3;
  const along = Math.floor(k / 3) / 7 + t * 0.09 + plume * 0.05;
  const p = along % 1;
  const sway = Math.sin(p * 4 + t * 0.8 + plume * 1.4) * (0.1 + p * 0.25);
  return dot((plume - 1) * 1.1 + sway, -3.5 - p * 1.35, 0.24 * (1 - p * 0.5), edges(p, 0.3), Math.floor(along));
};

/** Writing: a metro map, for the post about Paris and Istanbul. */
const metro: Scene = (i, { t, ex }) => {
  const reach = Math.min(ex - 0.4, 8.5);
  if (i < 45) {
    const angle = (i / 45) * TAU + t * 0.12;
    return dot(Math.cos(angle) * 3, Math.sin(angle) * 3, 0.3);
  }
  const line = i < 73 ? 0 : 1;
  const [k, n] = line === 0 ? [i - 45, 28] : [i - 73, 27];
  const along = k / n + t * (line === 0 ? 0.035 : 0.045);
  const p = along % 1;
  const lap = Math.floor(along);
  const x = (p * 2 - 1) * (line === 0 ? reach : -reach);
  // Straight, then a 45 degree change of track around the middle
  const bend = Math.max(-1.6, Math.min(1.6, x));
  const y = line === 0 ? bend : -bend * 1.35;
  return dot(x, y, 0.3, edges(p, 0.08), lap);
};

/** Reading: three shelves of books. The coloured one is being read, so it keeps coming off the shelf. */
const BOOKS = 11;
const shelf: Scene = (i, { t }) => {
  const width = 0.62;
  const book = (row: number, n: number) => {
    const h = 1.35 + noise(row * 31 + n) * 0.7;
    return { x: (n - (BOOKS - 1) / 2) * 0.76, h, foot: -1.35 + row * 2.75 };
  };
  if (i === HERO) {
    const { x, h, foot } = book(1, 6);
    const p = (t % 7) / 7;
    const out = ease(p / 0.16) * (1 - ease((p - 0.72) / 0.16));
    return { x, y: foot - h / 2 - out * 0.75, w: width, h, a: 1 };
  }
  const n = i > HERO ? i - 1 : i;
  if (n >= 66) {
    // The shelves themselves
    const k = n - 66;
    return dot(((k % BOOKS) - (BOOKS - 1) / 2) * 0.76, book(Math.floor(k / BOOKS), 0).foot + 0.24, 0.17);
  }
  const k = n % 33;
  const [row, place] = [Math.floor(k / BOOKS), k % BOOKS];
  const { x, h, foot } = book(row, place);
  if (row === 1 && place === 6) return dot(x, foot - h / 2, 0.1, 0);
  // A pale cover, with its title down the spine
  if (n < 33) return { x, y: foot - h / 2, w: width, h, a: 0.13 + noise(k + 70) * 0.16 };
  return { x, y: foot - h * 0.56, w: 0.13, h: h * (0.35 + noise(k + 9) * 0.25), a: 1 };
};

/** Phones: two strings of dots behind the text. They keep to the sides, and are faint where they cross it. The coloured dot shows how far down the page you are. */
const weave: Scene = (i, { t, ex, ey, drift, read }) => {
  const side = ex - 0.29;
  if (i === HERO) return dot(side, (read * 2 - 1) * (ey - 0.6), 0.34);
  const n = i > HERO ? i - 1 : i;
  const string = n % 2;
  const span = 2 * ey + 2;
  const along = (Math.floor(n / 2) + string * 0.5) / 50 - drift / span;
  const lap = Math.floor(along);
  const swing = Math.sin(along * span * 0.5 + t * 0.16 + string * Math.PI);
  const x = Math.tanh(swing * 3.6) * side;
  const near = ease((Math.abs(x) / side - 0.93) / 0.05);
  return dot(x, (along - lap - 0.5) * span, 0.1 + 0.1 * noise(n + 40), (0.09 + 0.71 * near) * edges(along - lap, 0.03), lap);
};

export const scenes = { weave, postcard, ripple, launcher, lanes, gather, filter, metro, shelf };
