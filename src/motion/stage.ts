import { behind, COUNT, HERO, makeCareer, scenes, type Job, type Label, type Moment, type Scene } from './scenes';

// The dots are drawn on one canvas over the whole window. Each scene plays inside a box on the
// page: the postcard, the stamp on its back, or the stage beside the text.

const canvas = document.querySelector<HTMLCanvasElement>('.dots')!;
const ctx = canvas.getContext('2d')!;
const root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const style = getComputedStyle(root);
const accent = style.getPropertyValue('--accent').trim();
const body = getComputedStyle(document.body);
const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const boxes = { card: find('.hold'), stamp: find('.stamp'), stage: find('.stage') };
const card = find('.card');

const career = makeCareer(JSON.parse(canvas.dataset.jobs!) as Job[]);
const all: Record<string, { scene: Scene; labels?: (ex: number) => Label[]; poster: number }> = {
  // `poster` is the moment shown to people who prefer reduced motion.
  card: { scene: scenes.postcard, poster: 5 },
  stamp: { scene: scenes.ripple, poster: 1 },
  orlok: { scene: scenes.launcher, poster: 3.4 },
  gots: { scene: scenes.lanes, poster: 5 },
  projects: { scene: scenes.gather, poster: 0 },
  career: { ...career, poster: 0 },
  writing: { scene: scenes.metro, poster: 2 },
  reading: { scene: scenes.shelf, poster: 2.5 },
  contact: { scene: scenes.filter, poster: 6 },
};

interface Dot {
  now: number[]; // x, y, w, h, a
  speed: number[];
  lap: number;
  visit: number;
}

/** Where the scene plays: its middle, the size of a unit, and how much of the ink is the postcard's. */
interface Frame {
  x: number;
  y: number;
  unit: number;
  pen: number;
}
const KEYS = ['x', 'y', 'unit', 'pen'] as const;

let section = 'intro';
let name = 'card';
/** On phones: the empty part of the page where the scene plays */
let band: HTMLElement | null = null;
/** Goes up with every change of scene or place */
let visit = 0;
let began = 0;
let labelFade = 0;
let mouse: { x: number; y: number } | null = null;
let running = 0;
let last = 0;
let frame: Frame = { x: 0, y: 0, unit: 1, pen: 1 };
/** What is left of the way from the last box to this one */
const rest: Frame = { x: 0, y: 0, unit: 0, pen: 0 };
let half = { ex: 5, ey: 5 };

// The postcard
let turned = false;
let angle = 0; // 0 is the front, 180 the back
let spin = 0;
let folding = 1; // how much the dots follow the card as it turns

const dots: Dot[] = Array.from({ length: COUNT }, () => ({
  now: [0, 0, 0, 0, 0],
  speed: [0, 0, 0, 0, 0],
  lap: 0,
  visit: 0,
}));

const boxOf = (scene: string) => (scene === 'card' || scene === 'stamp' ? boxes[scene] : (band ?? boxes.stage));

// On phones the page has no stage. A page with room to spare has a band for the scene. On a full one
// the dots go behind the text, in a scene made for that.
const phone = () => !boxes.stage.clientHeight && name in behind;
const narrow = () => phone() && !band;
const sceneOf = () => (narrow() ? behind[name] : all[name].scene);
const header = find('.top');

function measure(): Frame {
  if (narrow()) {
    const [w, h] = [canvas.clientWidth, innerHeight - header.offsetHeight];
    const unit = Math.min(w, h) / 10;
    half = { ex: w / unit / 2, ey: h / unit / 2 };
    return { x: w / 2, y: innerHeight - h / 2, unit, pen: 0 };
  }
  const r = boxOf(name).getBoundingClientRect();
  const unit = Math.max(1, Math.min(r.width, r.height) / 10);
  half = { ex: r.width / unit / 2, ey: r.height / unit / 2 };
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, unit, pen: name === 'card' || name === 'stamp' ? 1 : 0 };
}

function follow(dt: number) {
  const to = measure();
  const left = Math.exp(-dt * 5.5);
  for (const k of KEYS) frame[k] = to[k] + (rest[k] *= left);
}

function change(next: string, room: HTMLElement | null = null) {
  if (next === name && room === band) return;
  name = next;
  band = room;
  visit++;
  canvas.classList.toggle('behind', phone());
  const to = measure();
  for (const k of KEYS) rest[k] = frame[k] - to[k];
  began = performance.now() / 1000;
  labelFade = 0;
}

let scrolled = scrollY / innerHeight;
const gutter = () => parseFloat(getComputedStyle(find('.text')).paddingLeft) || 24;
const moment = (t: number): Moment => ({
  t,
  ...half,
  drift: scrolled,
  gutter: gutter() / frame.unit,
  pointer: name === 'stamp' && mouse ? near((mouse.x - frame.x) / frame.unit, (mouse.y - frame.y) / frame.unit) : null,
});
const near = (x: number, y: number) => (Math.abs(x) < 6 && Math.abs(y) < 6 ? { x, y } : null);

function resize() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(canvas.clientWidth * ratio);
  canvas.height = Math.round(canvas.clientHeight * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (still.matches) settle();
}

/** The page's ink, or the postcard's pen, or something in between on the way from one to the other */
function inkNow() {
  const page = body.color.match(/[\d.]+/g)!.map(Number);
  const pen = [35, 38, 43];
  return `rgb(${pen.map((v, k) => Math.round(page[k] + (v - page[k]) * Math.min(1, Math.max(0, frame.pen)))).join()})`;
}

const tilt = () => -1.6 + (angle / 180) * 2.4;

function draw() {
  const { x: cx, y: cy, unit } = frame;
  const ink = inkNow();
  const turn = (angle * Math.PI) / 180;
  const lean = name === 'card' ? (tilt() * Math.PI) / 180 : 0;
  ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);

  const put = (i: number) => {
    const [x, y, w, h, a] = dots[i].now;
    if (a < 0.01 || w < 0.001) return;
    let [px, py, pw, ph] = [x * unit, y * unit, Math.max(0, w * unit), Math.max(0, h * unit)];
    if (name === 'card') {
      // Turn with the card, with the same perspective as in Postcard.astro
      const deep = 2600 / (2600 + px * Math.sin(turn));
      const flat = 1 + (Math.cos(turn) * deep - 1) * folding;
      [px, py, pw] = [px * flat, py * (1 + (deep - 1) * folding), pw * Math.abs(flat)];
      [px, py] = [px * Math.cos(lean) - py * Math.sin(lean), px * Math.sin(lean) + py * Math.cos(lean)];
    }
    ctx.globalAlpha = Math.min(1, a);
    ctx.fillStyle = i === HERO ? accent : ink;
    ctx.beginPath();
    // Round ends for dots and words, square corners for the pieces of a picture.
    const radius = Math.abs(w - h) > 0.12 && h > 0.4 ? 0 : Math.min(pw, ph) / 2;
    ctx.roundRect(cx + px - pw / 2, cy + py - ph / 2, pw, ph, radius);
    ctx.fill();
  };
  for (let i = 0; i < COUNT; i++) if (i !== HERO) put(i);
  put(HERO);

  const labels = !narrow() && all[name].labels?.(half.ex);
  if (labels && labelFade > 0.01) {
    ctx.globalAlpha = labelFade * 0.62;
    ctx.fillStyle = ink;
    ctx.font = `500 ${canvas.clientWidth < 600 ? 12 : 14}px "Instrument Sans Variable", sans-serif`;
    ctx.textBaseline = 'middle';
    for (const l of labels) {
      ctx.textAlign = l.align;
      ctx.fillText(l.text, cx + l.x * unit, cy + l.y * unit);
    }
  }
}

function turnCard(dt: number) {
  const goal = turned ? 180 : 0;
  spin += (46 * (goal - angle) - 13.5 * spin) * dt;
  angle += spin * dt;
  if (still.matches || (Math.abs(goal - angle) < 0.05 && Math.abs(spin) < 0.5)) [angle, spin] = [goal, 0];
  card.style.transform = `rotate(${tilt()}deg) rotateY(${angle}deg)`;
  if (section !== 'intro') return;
  const side = angle < 90 ? 'card' : 'stamp';
  if (side === name) return;
  if (name === 'card') {
    // Edge on, the dots are in one line. They go on to the stamp from there.
    for (const d of dots) d.now[0] *= Math.cos((angle * Math.PI) / 180);
  }
  folding = 0;
  change(side);
}

function step(seconds: number) {
  const dt = Math.min(0.034, seconds - last || 0.016);
  last = seconds;
  turnCard(dt);
  follow(dt);
  folding += (1 - folding) * Math.min(1, dt * 5);
  const t = seconds - began;
  scrolled += (scrollY / innerHeight - scrolled) * Math.min(1, dt * 6);
  const m = moment(t);
  labelFade += ((all[name].labels && t > 0.9 ? 1 : 0) - labelFade) * Math.min(1, dt * 5);

  const scene = sceneOf();
  dots.forEach((d, i) => {
    // Dots leave for a new scene one after another, not all at once.
    if (d.visit !== visit && t > ((i * 37) % COUNT) * 0.004) d.visit = visit;
    if (d.visit !== visit) return;
    const to = scene(i, m);
    const goal = [to.x, to.y, to.w, to.h, to.a];
    const lap = to.lap ?? 0;
    // A dot that has gone round starts again on the other side.
    if (lap !== d.lap && narrow()) {
      d.now = [...goal.slice(0, 4), 0];
      d.speed.fill(0);
    } else if (lap !== d.lap && Math.abs(goal[0] - d.now[0]) + Math.abs(goal[1] - d.now[1]) > 3 && d.now[4] < 0.35) {
      d.now = goal;
      d.speed.fill(0);
    }
    d.lap = lap;
    // A spring that settles without bouncing
    for (let k = 0; k < 5; k++) {
      const pull = 70 * (goal[k] - d.now[k]) - 16.5 * d.speed[k];
      d.speed[k] += pull * dt;
      d.now[k] += d.speed[k] * dt;
    }
  });
  draw();
}

/** Reduced motion: show each scene as a still picture. */
function settle() {
  turnCard(0);
  for (const k of KEYS) rest[k] = 0;
  follow(0);
  folding = 1;
  const m = moment(all[name].poster);
  dots.forEach((d, i) => {
    const to = sceneOf()(i, m);
    d.now = [to.x, to.y, to.w, to.h, to.a];
  });
  labelFade = 1;
  draw();
}

function loop(ms: number) {
  step(ms / 1000);
  running = requestAnimationFrame(loop);
}

function start() {
  cancelAnimationFrame(running);
  if (still.matches) return settle();
  if (!document.hidden) running = requestAnimationFrame(loop);
}

/** Called while scrolling with the section being read. */
export function show(next: string, room: HTMLElement | null) {
  section = next;
  if (next !== 'intro' && all[next]) change(next, room);
  if (next === 'intro' && name !== 'card' && name !== 'stamp') change(angle < 90 ? 'card' : 'stamp');
  if (still.matches) settle();
}

/** Turns the postcard to its back, or to its front again. */
export function flip(back: boolean) {
  turned = back;
  root.classList.toggle('turned', back);
}

addEventListener('pointermove', (e) => {
  mouse = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY };
});
document.addEventListener('visibilitychange', start);
still.addEventListener('change', start);
new MutationObserver(() => still.matches && draw()).observe(root, { attributeFilter: ['class'] });
new ResizeObserver(resize).observe(canvas);

root.classList.add('moving');
// A page opened further down starts with its card already turned.
if (scrollY > innerHeight * 0.3) angle = 180;
began = performance.now() / 1000;
frame = measure();
dots.forEach((d, i) => (d.now = [Math.cos(i * 2.4) * 9, Math.sin(i * 2.4) * 9, 0.2, 0.2, 0]));
resize();
start();
