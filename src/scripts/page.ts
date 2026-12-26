import { flip, show } from '../motion/stage';
import { bandOf, go } from './pages';

const intro = document.querySelector<HTMLElement>('#intro')!;
const sections = [...document.querySelectorAll<HTMLElement>('main section')];
const links = [...document.querySelectorAll<HTMLAnchorElement>('.top nav a')];

// The postcard turns a little after leaving one side, so it is under way while the page still moves.
let back = false;
const turn = intro.querySelector<HTMLElement>('.turn:not(.loud)')!;
const turned = () => (back = scrollY > innerHeight * (back ? 0.75 : 0.16));

// The section being read sets the scene for the dots and is marked in the header.
function mark() {
  flip(turned());
  turn.dataset.sound = back ? 'open' : 'swipe';
  const end = scrollY >= document.documentElement.scrollHeight - innerHeight - 2;
  const current = end ? sections.at(-1)! : (sections.findLast((s) => s.getBoundingClientRect().top < innerHeight * 0.62) ?? intro);
  show(current.id, bandOf(current));
  const tab = current.dataset.tab ?? current.id;
  links.forEach((a) => (a.hash === `#${tab}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
}
addEventListener('scroll', mark, { passive: true });
new ResizeObserver(mark).observe(document.body);

turn.addEventListener('click', () => go(1));
intro.querySelector('.loud')!.addEventListener('click', () => {
  go(1);
  // This button has gone, so the keyboard goes on from the other one.
  turn.focus({ preventScroll: true });
});
intro.querySelector('.front')!.addEventListener('click', () => go(1));
// Tabbing to a link on the back shows the back.
intro.querySelector('.back')!.addEventListener('focusin', () => !back && go(1));

const clocks = [...document.querySelectorAll<SVGTextElement>('.clock')].map((el) => ({
  el,
  time: new Intl.DateTimeFormat('en-US', { timeZone: el.dataset.zone, hour: 'numeric', minute: '2-digit' }),
}));
const tick = () => clocks.forEach(({ el, time }) => (el.textContent = time.format(new Date()).toLowerCase()));
tick();
setInterval(tick, 10_000);
