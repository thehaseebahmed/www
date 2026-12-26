// Cuts the sections into pages exactly one screen tall, so scrolling always lands on whole
// things: the front of the postcard, its back, then each section, with long lists carried over
// to a page of their own. Touch lands by CSS scroll snapping. A turn of the wheel, a flick on a
// trackpad or a key moves one page. If something doesn't fit a screen, the page scrolls as usual.

const root = document.documentElement;
const postcard = document.querySelector<HTMLElement>('.postcard')!;
const text = document.querySelector<HTMLElement>('.text')!;
const sections = [...text.querySelectorAll<HTMLElement>('section')];

/** Things that stay together on a page */
type Unit = HTMLElement[];
const top = (u: Unit) => Math.min(...u.map((el) => el.getBoundingClientRect().top));
const bottom = (u: Unit) => Math.max(...u.map((el) => el.getBoundingClientRect().bottom));

const PAD = 22;
/** On phones, room left over on a page goes to the dots: a band above the text, then one below it on the next page */
const BAND = { least: 120, most: 250, gap: 14 };
const stage = document.querySelector<HTMLElement>('.stage')!;
let bands: HTMLElement[] = [];
let shifted: HTMLElement[] = [];
let measured = '';

/** The parts of a section, as large as fit. A heading stays with what follows it. */
function split(el: Element, room: number): Unit[] {
  const parts: Unit[] = [];
  let heading: HTMLElement[] = [];
  for (const child of el.children as HTMLCollectionOf<HTMLElement>) {
    if (/^H\d$/.test(child.tagName)) heading.push(child);
    else if (!heading.length && (child.matches('.list') || (child.offsetHeight > room && child.children.length > 1)))
      parts.push(...split(child, room));
    else {
      parts.push([...heading, child]);
      heading = [];
    }
  }
  return parts;
}

function fill(units: Unit[], room: number) {
  const pages: Unit[][] = [];
  for (const u of units) {
    const page = pages.at(-1);
    if (page && bottom(u) - top(page[0]) <= room) page.push(u);
    else pages.push([u]);
  }
  return pages;
}

/** Sizes a project's demo so that it shares one page with its text. The text gives up a paragraph if that leaves the demo too small. */
function fit(section: HTMLElement, room: number) {
  const [words, demo] = section.children as HTMLCollectionOf<HTMLElement>;
  const left = () => {
    const beside = demo.offsetTop < words.offsetTop + words.offsetHeight;
    return room - (beside ? 0 : words.offsetHeight + parseFloat(getComputedStyle(demo).marginTop));
  };
  section.classList.remove('brief');
  section.classList.toggle('brief', left() < 400);
  demo.style.setProperty('--high', `${Math.floor(left())}px`);
}

function clear() {
  root.classList.remove('paged');
  document.querySelectorAll('.stop').forEach((s) => s.remove());
  bands.forEach((b) => b.remove());
  bands = [];
  shifted.forEach((el) => (el.style.translate = ''));
  shifted = [];
  sections.forEach((s) => (s.style.height = ''));
}

const addStop = (parent: HTMLElement, y: number) => {
  const stop = document.createElement('i');
  stop.className = 'stop';
  stop.style.top = `${y}px`;
  parent.append(stop);
};

export function paginate(force = false) {
  const height = postcard.getBoundingClientRect().height;
  const key = [text.clientWidth, height].join();
  if (!force && key === measured) return;
  const place = measured ? current() : -1;
  measured = key;
  clear();
  root.classList.add('paged');

  const room = height - PAD * 2;
  sections.forEach((s) => 'whole' in s.dataset && fit(s, room));
  const plan = sections.map((section) => {
    const units = 'whole' in section.dataset ? [[...section.children] as Unit] : split(section, room);
    const pages = fill(units, room);
    // Share a list out evenly, rather than leaving one item on the last page
    let even = pages;
    for (let r = room - 16; r > 0; r -= 16) {
      const next = fill(units, r);
      if (next.length > pages.length) break;
      even = next;
    }
    return { section, pages: even, from: section.getBoundingClientRect().top };
  });
  const tall = ({ pages }: { pages: Unit[][] }) => pages.some((p) => bottom(p.at(-1)!) - top(p[0]) > room + 1);
  if (height < 200 || plan.some(tall)) return clear();

  // Measure everything before moving anything
  let count = 0;
  const moves = plan.flatMap(({ section, pages, from }) =>
    pages.map((page, n) => {
      const start = top(page[0]);
      const free = height - (bottom(page.at(-1)!) - start);
      const size = Math.min(BAND.most, free - PAD * 2 - BAND.gap);
      const band = !stage.clientHeight && size >= BAND.least && { size, above: count++ % 2 === 0 };
      const taken = band ? band.size + BAND.gap : 0;
      const edge = (free - taken) / 2;
      const lead = edge + (band && band.above ? taken : 0);
      const at = n * height + (band && band.above ? edge : height - edge - size);
      return { section, n, els: page.flat(), by: n * height + lead - (start - from), band, at };
    }),
  );
  for (const { section, n, els, by, band, at } of moves) {
    els.forEach((el) => (el.style.translate = `0 ${by}px`));
    shifted.push(...els);
    addStop(section, n * height);
    if (!band) continue;
    const el = document.createElement('i');
    el.className = 'band';
    el.dataset.page = `${n}`;
    el.style.cssText = `top: ${at}px; height: ${band.size}px`;
    section.append(el);
    bands.push(el);
  }
  plan.forEach(({ section, pages }) => (section.style.height = `${pages.length * height}px`));
  const intro = document.querySelector<HTMLElement>('#intro')!;
  addStop(intro, 0);
  addStop(intro, height);

  if (place >= 0) scrollTo({ top: stops()[Math.min(place, stops().length - 1)], behavior: 'instant' });
}

/** The room for the dots on the page of this section that is in view, if it has any */
export function bandOf(section: HTMLElement) {
  const height = postcard.offsetHeight;
  const page = Math.max(0, Math.round((innerHeight - height - section.getBoundingClientRect().top) / height));
  return bands.find((b) => b.parentElement === section && b.dataset.page === `${page}`) ?? null;
}

/** Where scrolling comes to rest */
const stops = () =>
  [...document.querySelectorAll<HTMLElement>('.stop')]
    .map((s) => Math.round(s.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(s).scrollMarginTop)))
    .sort((a, b) => a - b);

function current() {
  const away = stops().map((y) => Math.abs(y - scrollY));
  return away.indexOf(Math.min(...away));
}

let movedAt = -Infinity;
let target = -1;

/** Moves one page on, or back */
export function go(by: 1 | -1) {
  const all = stops();
  if (!all.length) return scrollBy({ top: by * innerHeight * 0.8 });
  // Pressed again on the way there, it goes on from where it was heading.
  const from = performance.now() - movedAt < 700 && target >= 0 ? target : current();
  target = Math.min(all.length - 1, Math.max(0, from + by));
  movedAt = performance.now();
  scrollTo({ top: all[target] });
}

let lastWheel = 0;
let lastSize = 0;
addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || !root.classList.contains('paged') || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    const now = performance.now();
    const size = Math.abs(e.deltaY);
    // A trackpad keeps sending ever smaller turns after the fingers have left. Those don't count.
    const fresh = now - lastWheel > 140 || size > lastSize * 1.4 + 3 || (size >= lastSize && size >= 50);
    lastWheel = now;
    lastSize = size;
    if (size && fresh && now - movedAt > 700) go(e.deltaY > 0 ? 1 : -1);
  },
  { passive: false },
);

addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !root.classList.contains('paged')) return;
  if (e.key === ' ' && (e.target as Element).closest('button')) return;
  const by = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key] as 1 | -1 | undefined;
  if (!by) return;
  e.preventDefault();
  go(by);
});

paginate();
// A link to a section, now that the sections are where they belong
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
document.fonts.ready.then(() => paginate(true));
new ResizeObserver(() => paginate()).observe(text);
new ResizeObserver(() => paginate()).observe(postcard);
