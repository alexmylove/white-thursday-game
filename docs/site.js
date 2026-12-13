import { initScene } from './scene.js';

const root = document.documentElement;
const bar = document.querySelector('header');
const burger = document.querySelector('#burger');
const dialog = document.querySelector('dialog');
const cursor = document.querySelector('.game-cursor');
const choices = document.querySelectorAll('[data-mode]');
const compact = matchMedia('(max-width: 1050px)');
const scene = initScene(document.querySelector('#scene'), hover, openGame);
document.querySelector('.primary').addEventListener('click', event => scene.playFromButton(event));

function hover(point) {
  cursor.hidden = !point || dialog.open || bar.classList.contains('expanded');
  if (cursor.hidden) return;
  cursor.style.transform = 'translate3d(' + point.x + 'px,' + point.y + 'px,0)';
  cursor.classList.toggle('flip-x', point.x > innerWidth - 360);
  cursor.classList.toggle('flip-y', point.y > innerHeight - 122);
}

let releaseGame;
let session=0;
async function openGame(origin) {
  if (dialog.open || bar.classList.contains('expanded')) return;
  const token=++session;
  document.body.classList.add('playing');
  dialog.innerHTML = '<div class="loading-screen pending"><img alt="" src="./book.svg"><strong role="status">Загружаем игру…</strong><button>На сайт</button></div>';
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.showModal();
  try {
    const game = await import('./game/arcade.js');
    await game.ready;
    if (!dialog.open || session!==token) return;
    releaseGame=game.mount(dialog, origin.night, origin);
  } catch(error) {
    if (session!==token) return;
    console.error(error);
    dialog.innerHTML='<div class="loading-screen">Не удалось открыть игру. Обнови страницу.<button>На сайт</button></div>';
    dialog.querySelector('button').onclick=()=>dialog.close();
  }
}
dialog.addEventListener('close', () => {
  // A modal restores focus to its SVG opener. Don't leave a bounding box over the photo.
  if(document.activeElement?.matches('.sc-target path')) document.activeElement.blur();
  session++;
  releaseGame?.();
  releaseGame=null;
  dialog.replaceChildren();
  document.body.classList.remove('playing');
});

function menu(open) {
  hover(null);
  bar.classList.toggle('expanded', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  document.querySelector('#scene').inert = open;
}
burger.addEventListener('click', () => menu(!bar.classList.contains('expanded')));
function placeNavigation() {
  menu(false);
  const links = document.querySelector('#navigation');
  if (compact.matches) bar.append(links);
  else bar.insertBefore(links, document.querySelector('.tools'));
}
compact.addEventListener('change', placeNavigation);
placeNavigation();
document.addEventListener('click', event => {
  if (bar.classList.contains('expanded') && (!bar.contains(event.target) || event.target.closest('a'))) menu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && bar.classList.contains('expanded')) {
    menu(false);
    burger.focus();
  }
});
bar.addEventListener('focusout', event => {
  if (event.relatedTarget && !bar.contains(event.relatedTarget) && bar.classList.contains('expanded')) menu(false);
});

let mode = 'auto';
function syncTheme() {
  const hour = new Date().getHours();
  const theme = mode === 'auto' ? (hour >= 7 && hour < 23 ? 'day' : 'night') : mode;
  for (const button of choices) button.setAttribute('aria-pressed', String(mode === button.dataset.mode));
  if (root.dataset.theme === theme) return;
  root.dataset.theme = theme;
  document.querySelector('meta[name=theme-color]').content = theme === 'night' ? '#101729' : '#50668d';
  scene.setTheme(theme);
}
for (const button of choices) {
  button.addEventListener('click', () => {
    mode = button.dataset.mode;
    syncTheme();
  });
}
function clock() {
  syncTheme();
  setTimeout(clock, 60000 - Date.now() % 60000 + 10);
}
window.addEventListener('pageshow', syncTheme);
document.addEventListener('visibilitychange', syncTheme);
clock();
