import { hillside } from './hillside.js';
// The wide pictures and the lower part of the portrait pictures have the
// same composition. Work in a single 1600 × 800 coordinate system for both.
const reader = `
  M94 594 Q95 580 112 572 Q119 569 137 576 L166 587
  Q208 594 239 584 Q246 572 249 582 Q265 574 264 583 L283 585
  Q292 576 302 578 Q314 564 335 564 Q390 535 452 509
  L508 470 C523 457 580 465 625 465 L717 342
  C739 315 742 301 771 301 C798 300 806 312 847 354
  Q840 337 856 333 L823 254 L828 255 L837 249
  Q882 261 888 278 C909 256 966 240 1002 235 L1008 242 L1017 241
  L1032 287 Q1048 266 1069 265 L1117 254
  C1108 225 1111 215 1109 188 L1112 162 Q1117 121 1138 99
  C1141 81 1150 74 1184 71 C1209 68 1251 92 1256 124
  L1244 173 C1262 168 1240 209 1225 215 Q1217 231 1226 257
  C1258 272 1302 275 1319 309 Q1345 337 1329 401 L1315 461
  Q1282 532 1253 535 Q1216 547 1151 542
  C1102 548 1079 604 1007 613 L943 626 L852 625
  Q819 642 779 644 L765 603 Q750 605 734 644 L696 651
  L688 641 L668 661 L629 669 Q630 697 609 694
  C560 694 467 703 398 691 Q381 688 387 666
  Q391 648 409 646 L454 638 Q491 618 509 606
  Q513 582 535 586 L552 576 L581 532 L528 574 Q440 623 314 668
  L297 675 Q294 705 239 693 Q96 644 94 594 Z
  M742 502 L761 476 L773 506 Z`;

// All solid surfaces share a transform. The soft margin hides the former
// silhouette in the stationary sky plate at both extremes of the pan.
const land = `M0 537 L60 532 170 550 306 534 400 539 452 509
  L508 470 C523 457 580 465 625 465 L717 342
  C739 315 742 301 771 301 C798 300 806 312 847 354
  L823 254 L837 249 Q882 261 888 278 C909 256 966 240 1002 235
  L1017 241 1032 287 Q1048 266 1069 265 L1117 254
  C1108 225 1111 215 1109 188 L1112 162 Q1117 121 1138 99
  C1141 81 1150 74 1184 71 C1209 68 1251 92 1256 124
  L1244 173 1254 207 1275 178 1300 168 1320 173 1335 156 1366 167
  1390 192 1425 189 1475 226 1522 216 1600 241 V800 H0Z`;
const town = 'M842 678L896 645L1056 620L1160 622L1220 644L1300 620L1478 606L1500 692L1380 707L1100 716L844 707Z';
function mask(path, stroke, blur) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 800">
    <filter id="soft" x="-25%" y="-50%" width="150%" height="200%"><feGaussianBlur stdDeviation="${blur}"/></filter>
    <path fill="white" stroke="white" stroke-width="${stroke}"
      stroke-linejoin="round" filter="url(#soft)" d="${path}"/>
  </svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function initScene(container, onHover, onPlay) {
  container.innerHTML = `
    <div class="sc-frame">
      <div class="sc-photo">
        <div class="sc-back"></div>
        <div class="sc-sky">
          <i class="sc-vapor"></i><i class="sc-vapor"></i><i class="sc-vapor"></i>
        </div>
        <div class="sc-front"></div><div class="sc-town"></div><div class="sc-sign-wrap"></div>
      </div>
      <svg class="sc-target" viewBox="0 0 1600 800">
        <path fill="transparent" fill-rule="evenodd" d="${reader}" role="button"
              tabindex="0" aria-label="Играть в «Уничтожь манипуляции»"/>
      </svg>
    </div>`;
  const frame = container.querySelector('.sc-frame');
  const photo = frame.querySelector('.sc-photo');
  const target = frame.querySelector('.sc-target path');
  frame.style.setProperty('--matte', mask(land, 38, 4));
  frame.style.setProperty('--town', mask(town, 6, 6));
  const desktop = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let mode, requested, current, previous, resizeTimer, distance = 1;

  async function loadPhoto(url, theme) {
    requested = url;
    const image = new Image();
    image.fetchPriority = 'high';
    image.src = url;
    try {
      await image.decode();
    } catch (error) {
      if (requested === url) {
        requested = null;
        console.warn('Фон не загрузился', url, error);
      }
      return;
    }
    if (requested !== url) return;
    if (previous) previous.remove();
    if (current && photo.dataset.theme !== theme && !calm.matches) {
      const ghost = previous = photo.cloneNode(true);
      frame.insertBefore(ghost, target.ownerSVGElement);
      const fade = ghost.animate([{opacity: 1}, {opacity: 0}], {duration: 500, fill: 'both'});
      fade.onfinish = () => ghost.remove();
    }
    current = url;
    photo.dataset.theme = theme;
    photo.style.setProperty('--photo', `url("${url}")`);
  }

  function layout() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h || !mode) return;
    const mobile = w / h <= 23 / 20;
    const hairline = w >= 1560 ? 111 : w > 1050 ? 99 : 85;
    const pad = desktop.matches ? Math.ceil(Math.min(w * .009, 15)) : 0;
    const width = mobile
      ? Math.max(w + pad * 2, h * 9 / 16)
      : Math.max(w + Math.max(12, pad * 2), Math.min(w * 1.37, (h - hairline + 5) * 2 / .914));
    const height = width * (mobile ? 16 / 9 : .5);
    distance = Math.max(0, Math.min(pad - 1, width * .0049));
    const top = mobile ? h - height : Math.max(h - height + 5, hairline - height * .086, -5);
    const left = Math.min(-pad, (w - width) * (mobile ? .24 : .27), w * .978 - width * .831);
    const end=Math.round((w-left)/width*1600);
    const sign=photo.querySelector('.sc-sign-wrap');
    const key=end+':'+mobile;
    if(sign.dataset.crop!==key){
      sign.dataset.crop=key;
      sign.innerHTML=hillside(end,mobile);
    }
    frame.classList.toggle('sc-portrait', mobile);
    frame.style.setProperty('--sky-scale', -Math.max(1, (top + 6) / (height * .065)));
    Object.assign(frame.style, {
      width: width + 'px', height: height + 'px',
      left: left + 'px', top: top + 'px'
    });
    const widths = mobile ? [576, 864, 1296, 1728] : [1600, 2048, 2880, 3840];
    const size = widths.find(n => n >= width * devicePixelRatio * .94) ?? widths.at(-1);
    const url = new URL(`./photos/${mode}${mobile ? '-mobile' : ''}-${size}.webp`, import.meta.url).href;
    clearTimeout(resizeTimer);
    if (requested === url) return;
    if (!current || photo.dataset.theme !== mode) loadPhoto(url, mode);
    else resizeTimer = setTimeout(() => loadPhoto(url, mode), 85);
  }

  function motion(x) {
    const shift = distance * x;
    frame.style.setProperty('--near', 'translate3d(' + shift + 'px,0,0)');
    frame.style.setProperty('--buildings', 'translate3d(' + (shift * 1.22) + 'px,0,0)');
  }
  function reset() {
    motion(0);
    onHover(null);
  }
  window.addEventListener('pointermove', e => {
    if (document.body.classList.contains('playing') || container.inert || e.pointerType !== 'mouse' || !desktop.matches || calm.matches) return;
    motion(e.clientX * 2 / innerWidth - 1);
  }, {passive: true});
  document.documentElement.addEventListener('pointerleave', reset);
  window.addEventListener('blur', reset);
  desktop.addEventListener('change', () => { reset(); layout(); });
  calm.addEventListener('change', reset);

  function hover(e) {
    if (desktop.matches && e.pointerType === 'mouse') onHover({x: e.clientX, y: e.clientY});
  }
  target.addEventListener('pointerenter', hover);
  target.addEventListener('pointermove', hover);
  target.addEventListener('pointerleave', () => onHover(null));
  function play(e) {
    if (!desktop.matches || e.pointerType === 'touch') return;
    onHover(null);
    const rect=target.ownerSVGElement.getBoundingClientRect();
    onPlay({
      x: e.detail ? e.clientX : rect.x + rect.width * .59,
      y: e.detail ? e.clientY : rect.y + rect.height * .42,
      rect, night: (photo.dataset.theme || mode) === 'night'
    });
  }
  target.addEventListener('click', play);
  target.addEventListener('keydown', e => {
    if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      play(e);
    }
  });
  new ResizeObserver(layout).observe(container);
  window.addEventListener('resize', layout);
  return {
    setTheme(theme) { mode = theme; layout(); },
    playFromButton(event) {
      if (!desktop.matches || event.pointerType === 'touch') return;
      event.preventDefault();
      play(event);
    }
  };
}
