import { board, bindHUD, bindAuto, codeFor } from './hud.js';
import { phrases } from './phrases.js';
import { createGame, maxFireLevel } from './engine.js';
import { paintWorld } from './render.js';
import { soundtrack } from './audio.js';

const css=document.createElement('link');
css.rel='stylesheet';
css.href=new URL('./arcade.css',import.meta.url);
export const ready=new Promise((resolve,reject)=>{
  css.onload=resolve;css.onerror=reject;document.head.append(css);
}).then(()=>document.fonts.load('16px Arcade','ИГРАТЬ 0123456789'));

const art = {
  sound:'M2 9h4l6-5v16l-6-5H2zm14-1q4 4 0 8m3-11q7 7 0 14',
  muted:'M2 9h4l6-5v16l-6-5H2zm14 0 6 6m-6 0 6-6',
  pause:'M7 5h2v14H7zM15 5h2v14h-2z',
  exit:'M5 5l14 14m0-14L5 19',
  music:'M9 17V6L21 3v12M9 17a3.5 2.5 0 1 1-7 0 3.5 2.5 0 1 1 7 0M21 15a3.5 2.5 0 1 1-7 0 3.5 2.5 0 1 1 7 0'
};
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+art[name]+'"/></svg>';
const btn = (name,label)=>'<button data-ui="'+name+'" aria-label="'+label+'" title="'+label+'">'+icon(name)+'</button>';
const help = `<div class="guide">
  <span><kbd>A</kbd><kbd>D</kbd> Бег</span>
  <span><kbd>Пробел</kbd> Прыжок</span>
  <span><kbd>ЛКМ</kbd> Стрелять</span>
  <span><kbd>ПКМ</kbd><kbd>Q</kbd> Кольца огня</span>
  <span><kbd>Esc</kbd> Пауза</span>
</div>`;
const front = `<div class="arc" data-phase="intro">
  <canvas aria-label="Игровое поле"></canvas>
  ${board}
  <span class="credit">♫ Pufino · Stadium Rock</span>
  <div class="arc-tools">
    <button role="switch" aria-checked="false" class="autoFire" aria-label="Автоогонь"><i></i>Автоогонь</button>
    <input type="file" accept="audio/*,.mp3,.ogg,.m4a,.wav" hidden>
    ${btn('music','Выбрать музыку с компьютера')}${btn('sound','Выключить звук')}${btn('pause','Пауза')}${btn('exit','Вернуться на сайт')}
  </div>
  <div class="arc-start">
    <p class="arc-offer">Выиграй промокод на Белый четверг</p>
    <h2><span>УНИЧТОЖЬ</span><em>МАНИПУЛЯЦИИ</em></h2>
    <div class="prizes"><b>1 000 очков · −5%</b><b>5 000 очков · −10%</b></div>
    <button class="action" data-ui="start">ИГРАТЬ</button>
  </div>
  ${help}
  <div class="veil" hidden>
    <div class="result">
      <h2></h2>
      <p class="arc-stats"></p>
      <p class="arc-message"></p>
      <button class="coupon" title="Скопировать промокод" hidden></button>
      <p class="coupon-help" hidden>Вставь его в окне оплаты Белого четверга.</p>
      <button class="action" data-ui="again"></button>
      <a class="action event-page" href="https://makhnovskii.ru/belyi-chetverg-2026" target="_blank" rel="noopener" hidden>Страница Белого четверга</a>
      <button class="leave">Вернуться на сайт</button>
    </div>
  </div>
  <div class="notice" role="status" hidden></div>
</div>`;

const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
const format=x=>x.toLocaleString('ru-RU');


export function mount(dialog,night,origin) {
  dialog.innerHTML=front;
  const $=s=>dialog.querySelector(s), control=name=>$('[data-ui='+name+']');
  const arc=$('.arc'), canvas=$('canvas'), hud=$('.scoreboard'), veil=$('.veil');
  const coupon=$('.coupon'), notice=$('.notice'), file=$('input');
  const pad=control('pause'), start=control('start'), again=control('again');
  const sound=soundtrack(), keys=new Set();
  const controller=new AbortController();
  const on=(t,e,f)=>t.addEventListener(e,f,{signal:controller.signal});
  const author=document.querySelector('body > .author-link').cloneNode(true);
  const destination=new URL(author.href);
  destination.searchParams.set('utm_content','game');
  author.href=destination.href;
  arc.append(author);
  on(author,'click',pause);
  const updateHUD=bindHUD($), auto=bindAuto($('.autoFire'),on);
  const deck=[];
  function nextPhrase(){
    if(!deck.length) {
      deck.push(...phrases);
      for(let i=deck.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [deck[i],deck[j]]=[deck[j],deck[i]];
      }
    }
    return deck.pop();
  }
  let tap=false,hop=false,ultimate=false;
  let phase, prior, g, world, width, height, time=0, rise=0, frame, last, debt=0;
  let timer, messageTimer, best=0;
  const input={move:0,fire:false,jump:false,aimX:0,aimY:0};
  try {best=Number(localStorage.getItem('anton.best.v3'))||0}catch{}
  function resize(){
    const w=clamp(Math.round(innerWidth/innerHeight*720),820,2300);
    const h=clamp(Math.round(innerHeight/innerWidth*w),720,1050);
    if(!g || (phase==='ready' && (w!==width || h!==height))) {
      width=w;height=h;world=paintWorld(canvas,width,night,height,origin);
      g=createGame(width,height,event);
      input.aimX=width*.25;input.aimY=height-290;
    }
    const scale=Math.min(innerWidth/width,innerHeight/height);
    arc.style.width=Math.round(width*scale)+'px';
    arc.style.height=Math.round(height*scale)+'px';
    const sampling=Math.min(2,Math.max(1,scale*devicePixelRatio));
    canvas.width=Math.round(width*sampling);
    canvas.height=Math.round(height*sampling);
    draw(0);
  }
  function setPhase(next){
    phase=arc.dataset.phase=next;
    hud.hidden=!['playing','rising'].includes(next);
    pad.hidden=hud.hidden;
    veil.hidden=next!=='paused' && next!=='over';
    $('.arc-start').hidden=next!=='ready';
    $('.guide').hidden=next!=='ready' && next!=='paused';
    ultimate=tap=hop=input.fire=input.jump=false;keys.clear();input.move=0;
    last=performance.now();debt=0;
  }
  function notify(text){
    clearTimeout(messageTimer);notice.textContent=text;notice.hidden=false;
    messageTimer=setTimeout(()=>notice.hidden=true,2250);
  }
  function event(e){
    if(e.type==='spawn'){
      e.phrase=nextPhrase();
      g.enemies.at(-1).phrase=e.phrase;
    }
    world.fx(e);
    sound.effect(e);
    if(e.type==='boss'||e.type==='victory')notice.hidden=true;
    if(e.type==='kill' && g.charge===40 && !g.ult && !arc.hasAttribute('data-charged')){
      arc.dataset.charged='';
      if(!g.boss)notify('Кольца огня готовы · ПКМ или Q');
    }
    if(e.type==='ult')delete arc.dataset.charged;
  }
  function unleash(){
    if(phase!=='playing'||g.ult>0)return;
    if(g.charge>=40){ultimate=true;notice.hidden=true}
    else notify('До заряда осталось победить ещё '+(40-g.charge));
  }
  function play(e){
    if(phase==='paused'){if(e?.detail)aim(e);resume();return}
    if(!['ready','over'].includes(phase))return;
    world.reset();
    g=createGame(width,height,event);
    time=rise=0;delete arc.dataset.charged;
    notice.hidden=true;
    input.aimX=width*.25;input.aimY=height-288;
    if(e?.detail)aim(e);
    setPhase('rising');sound.begin();updateHUD(g);
    document.activeElement?.blur();
  }
  function panel(end){
    const rank=g.rank;
    $('.result h2').textContent=end?'ПОТРАЧЕНО':'ПАУЗА';
    $('.arc-stats').textContent=format(g.score)+' очков   ·   Рекорд '+format(Math.max(best,g.score));
    $('.arc-message').textContent=rank?
      'Твой промокод на Белый четверг':
      end ? 'Набери 1 000 очков и победи первого босса, чтобы получить 5%.' :
      'Лови усиления до ×'+maxFireLevel+'. Урон снимает два уровня огня. Для колец победи 40 монстров.';
    coupon.hidden=!rank;
    $('.coupon-help').hidden=!rank;
    $('.event-page').hidden=!end;
    $('.leave').hidden=end;
    coupon.textContent=codeFor(rank);
    again.textContent=end?'ЕЩЁ РАЗ':'ПРОДОЛЖИТЬ';
    again.focus({preventScroll:true});
  }
  function finish(){
    best=Math.max(best,g.score);
    try{localStorage.setItem('anton.best.v3',String(best))}catch{}
    input.fire=false;notice.hidden=true;
    setPhase('ending');
    timer=setTimeout(()=>{setPhase('over');sound.run(false);panel(true)},720);
  }
  function pause(){
    if(!['playing','rising'].includes(phase))return;
    prior=phase;setPhase('paused');sound.run(false);panel(false);
  }
  function resume(){
    if(phase!=='paused')return;
    setPhase(prior);sound.run(true);again.blur();
  }
  function draw(delta){
    world.draw(g,phase,time,delta,input,rise);
  }
  function tick(now){
    const dt=clamp((now-last)/1000,0,.08);last=now;
    if(phase!=='paused' && phase!=='over'){
      time+=dt;
      if(phase==='intro'){
        if(time>=1.88){setPhase('ready');resize()}
      }else if(phase==='rising'){
        rise=Math.min(1,rise+dt/.74);
        const dir=Math.atan2(input.aimY-g.player.y+63,input.aimX-g.player.x);
        g.player.angle=-Math.PI+rise*(dir>0?dir-Math.PI:dir+Math.PI);
        if(rise===1)phase=arc.dataset.phase='playing';
      }else if(phase==='playing'){
        const any=(a,b)=>keys.has(a)||keys.has(b);
        input.move=Number(any('KeyD','ArrowRight'))-Number(any('KeyA','ArrowLeft'));
        input.jump=any('KeyW','ArrowUp')||keys.has('Space');
        debt+=dt;
        while(debt>=1/120 && !g.over){
          g.step(1/120,{...input,fire:auto.on||tap||input.fire,jump:hop||input.jump,ult:ultimate});
          tap=hop=ultimate=false;
          debt-=1/120;
        }
        updateHUD(g);
        if(g.over)finish();
      }
      draw(dt);
    }
    frame=requestAnimationFrame(tick);
  }
  function aim(e){
    const b=canvas.getBoundingClientRect();
    input.aimX=(e.clientX-b.left)*width/b.width;
    input.aimY=(e.clientY-b.top)*height/b.height;
  }
  on(canvas,'pointermove',aim);
  on(canvas,'pointerdown',e=>{
    if(e.button===0 && (phase==='playing'||phase==='rising')){
      aim(e);tap=input.fire=true;canvas.setPointerCapture(e.pointerId);
    }
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])on(canvas,name,()=>input.fire=false);
  on(canvas,'contextmenu',e=>e.preventDefault());
  // mousedown also fires when the primary button is already held down.
  on(canvas,'mousedown',e=>{if(e.button===2){e.preventDefault();unleash()}});
  on(window,'keydown',e=>{
    if(e.target.closest?.('a') && e.code==='Enter')return;
    if(!dialog.open || e.ctrlKey || e.altKey || e.metaKey)return;
    const k=e.code;
    if(k==='KeyQ'||k==='KeyF'){
      e.preventDefault();
      if(!e.repeat && phase!=='intro')k==='KeyF'?auto.toggle():unleash();
      return;
    }
    if(k==='Escape'||k==='KeyP'){
      e.preventDefault();if(e.repeat)return;
      if(phase==='paused')resume();
      else if(phase==='ready'||phase==='over'||phase==='intro'){if(k==='Escape')dialog.close()}
      else pause();
      return;
    }
    if((k==='Enter'||k==='Space') && (phase==='ready'||phase==='over'||phase==='paused') &&
      (e.target.tagName!=='BUTTON'||e.target===again||e.target===start)){
      e.preventDefault();if(!e.repeat) play();return;
    }
    if(['ArrowRight','ArrowLeft','ArrowUp','KeyA','KeyD','KeyW','Space'].includes(k)){
      if(k==='Space' && e.target.tagName==='BUTTON' && !e.repeat && e.target.matches(':focus-visible'))return;
      if(!e.repeat && ['ArrowUp','KeyW','Space'].includes(k) && phase==='playing')hop=true;
      e.preventDefault();keys.add(k);
    }
  });
  on(window,'keyup',e=>keys.delete(e.code));
  on(window,'blur',pause);
  on(document,'visibilitychange',()=>{if(document.hidden)pause()});
  on(window,'resize',resize);
  on(dialog,'cancel',e=>{if(phase!=='intro'&&phase!=='ready'&&phase!=='over'){e.preventDefault();pause()}});
  start.onclick=again.onclick=play;
  pad.onclick=pause;
  $('.leave').onclick=control('exit').onclick=()=>dialog.close();
  control('sound').onclick=function(){
    const enabled=sound.toggle();
    this.innerHTML=icon(enabled?'sound':'muted');
    this.title=enabled?'Выключить звук':'Включить звук';
    this.setAttribute('aria-label',this.title);this.blur();
  };
  control('music').onclick=()=>{pause();file.click()};
  file.onchange=()=>{
    if(!file.files[0])return;
    const track=file.files[0];
    sound.select(track,()=>notify('Не удалось воспроизвести файл'));
    $('.credit').textContent='♫ '+track.name;
    notify('Музыка · '+track.name);
    control('music').title='Сменить музыку · '+track.name;
  };
  coupon.onclick=async()=>{
    try {await navigator.clipboard.writeText(coupon.textContent);notify('Промокод скопирован')}
    catch {window.getSelection().selectAllChildren(coupon);notify('Нажми Ctrl+C, чтобы скопировать')}
  };
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
    setPhase('ready');resize();
  } else {
    setPhase('intro');resize();
    const rect=arc.getBoundingClientRect();
    const x=origin.x-rect.left, y=origin.y-rect.top;
    const radius=Math.ceil(Math.hypot(Math.max(x,rect.width-x),Math.max(y,rect.height-y)));
    const clip=r=>'circle('+r+'px at '+x+'px '+y+'px)';
    arc.animate([{clipPath:clip(0)},{clipPath:clip(radius)}],
      {duration:735,easing:'cubic-bezier(.39,.03,.18,1)'});
    last=performance.now();
  }
  frame=requestAnimationFrame(tick);
  return ()=>{
    controller.abort();cancelAnimationFrame(frame);clearTimeout(timer);clearTimeout(messageTimer);sound.close();
  };
}
