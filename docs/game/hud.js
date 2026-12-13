const format=x=>x.toLocaleString('ru-RU');
const names=['','Обесцениватель','Шантажист','Кукловод'];
export const codeFor=rank=>rank===3?'МЕГА'+String(5*rank).repeat(2):['','KNIGA5','ANTON10'][rank];

export const board=`
  <div class="scoreboard" hidden>
    <div><small>ОЧКИ · <span class="cost">+5</span></small><b>000000</b></div>
    <div class="meter"><div><span class="target"></span><span class="reward"></span></div><i></i></div>
    <span class="power" title="Уровень огня">
      <svg viewBox="0 0 16 19" fill="currentColor"><path d="M7 0h2v3h3v3h2v3h2v6h-2v2h-3v2H5v-2H2v-2H0V8h2V5h2v4h2V7h1z"/><path fill="#fff2a1" d="M7 9h2v3h2v4H9v2H6v-2H5v-4h2z"/></svg>
      <span></span>
    </span>
  </div>
  <div class="burst-panel">
    <div class="meter burst"><div><span>Кольца огня</span><strong></strong></div><i></i></div>
    <kbd>ПКМ</kbd>
  </div>
  <div class="boss-health" hidden>
    <div><span></span><strong></strong></div>
    <i></i>
  </div>
  <div class="victory" role="status" hidden>
    <strong>ПРОМОКОД ТВОЙ!</strong>
    <span></span>
  </div>`;

export function bindHUD($) {
  const score=$('.scoreboard b'), target=$('.target'), reward=$('.reward'), cost=$('.cost'),
    meter=$('.scoreboard i'), fire=$('.power span'), burst=$('.burst-panel'),
    charge=$('.burst strong'), fuel=$('.burst i'), boss=$('.boss-health'),
    name=$('.boss-health span'), life=$('.boss-health strong'), hp=$('.boss-health i'),
    win=$('.victory'), promo=$('.victory span');
  const label=(el,v)=>{if(el.textContent!==v)el.textContent=v};
  const progress=(el,v)=>{
    const pct=Math.min(100,Math.round(v*100))+'%';
    if(el.style.getPropertyValue('--progress')!==pct)el.style.setProperty('--progress',pct);
  };
  let before={};
  return g=>{
    if(before.score!==g.score || before.rank!==g.rank || before.boss!==g.boss || before.clearing!==g.clearing || before.entering!==g.boss?.entering) {
      label(score,String(g.score).padStart(6,'0'));
      const goal=g.rank===0?1000:5000;
      const status = g.clearing ? 'Заверши волну' : g.boss?.entering ? 'Босс на подходе' :
        g.boss ? 'Победи босса' : g.rank===3 ? 'Все бонусы получены 🙂' :
        g.rank===2 ? 'Может, будет что-то ещё?' : format(goal)+' очков';
      label(target,status);
      label(reward,g.rank>=2 ? '' : '−'+(g.rank+1)*5+'%');
      meter.hidden=g.rank>=2;
      if(!meter.hidden)progress(meter,g.score/goal);
      boss.hidden=!g.boss;
      if(g.boss)label(name,names[g.boss.stage]);
      if(g.rank)label(promo,codeFor(g.rank)+'  ·  −'+g.rank*5+'%');
      before={score:g.score,rank:g.rank,boss:g.boss,clearing:g.clearing,entering:g.boss?.entering};
    }
    if(g.boss){
      label(life,g.boss.hp+' / '+g.boss.maxHp);
      progress(hp,g.boss.hp/g.boss.maxHp);
    }
    const victory=g.breakTime>0 && g.breakTime<3.45;
    if(win.hidden===victory)win.hidden=!victory;
    label(fire,'×'+g.fireLevel);
    label(cost,'+'+g.value);
    const ready=g.charge>=40;
    burst.classList.toggle('charged',ready);
    burst.classList.toggle('burning',g.ult>0);
    label(charge,g.ult?Math.ceil(g.ult)+' с':ready?'Готово':g.charge+' / 40');
    progress(fuel,g.ult?g.ult/10:g.charge/40);
  };
}

// A trackpad normally presents as a mouse. Consider a burst of fine-grained
// pixel wheel events, not the mere presence of a mouse or touch screen.
export function bindAuto(button,on){
  let auto=false,explicit=false,last=-Infinity,streak=0;
  try {
    const saved=localStorage.getItem('anton.auto');
    explicit=saved!==null;
    auto=saved==='1';
  }catch{}
  function reflect(){
    button.setAttribute('aria-checked',String(auto));
    button.title='Автоогонь · F';
  }
  function toggle(){
    explicit=true;auto=!auto;reflect();
    try{localStorage.setItem('anton.auto',auto?'1':'0')}catch{}
    button.blur();
  }
  reflect();
  on(button,'click',toggle);
  on(window,'wheel',e=>{
    if(explicit||auto||e.deltaMode!==0||e.ctrlKey)return;
    const fine=Math.abs(e.deltaX)>0||Math.abs(e.deltaY)%1!==0||Math.abs(e.deltaY)<32;
    if(!fine){streak=0;return}
    streak=e.timeStamp-last<90?streak+1:1;
    last=e.timeStamp;
    if(streak>=3){auto=true;reflect()}
  });
  return {toggle,get on(){return auto}};
}
