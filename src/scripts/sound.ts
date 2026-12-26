import { play, setMuted, start } from 'tonette/vanilla';

// Every press has a sound of its own, named by `data-sound` on the element. The dark mode switch
// sounds by itself, lower for off. Nothing sounds while scrolling, and links that leave the site
// are silent. It is all off until someone turns it on, on the postcard or in the header, and this
// browser remembers. In development a panel at the bottom right changes the sounds.

const KEY = 'sounds';
const button = document.querySelector<HTMLButtonElement>('.mute')!;
let on = false;

function set(next: boolean) {
  on = next;
  setMuted(!on);
  document.documentElement.classList.toggle('sounds', on);
  button.setAttribute('aria-pressed', `${on}`);
}

function read() {
  try {
    set(localStorage.getItem(KEY) === 'on');
  } catch {
    set(on); // storage is blocked
  }
}

function choose(next: boolean) {
  set(next);
  try {
    if (on) localStorage.setItem(KEY, 'on');
    else localStorage.removeItem(KEY);
  } catch {}
}

read();
start();
addEventListener('storage', read);
button.addEventListener('click', () => {
  choose(!on);
  if (on) play('toggle');
});
document.querySelector('.loud')?.addEventListener('click', () => {
  choose(true);
  play('swipe');
});
