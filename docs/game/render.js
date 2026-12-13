import { drawBoss, drawHazard, fireRing, celebrate, drawParty } from './bosses.js';
import { valley } from './valley.js';
import { drawAnton } from './anton.js';
import { drawDrop, drawEnemy } from './foes.js';

const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
const hearts=['0110110','1221221','1322221','1222221','0122210','0012100','0001000'];
const ink='#170f2b';

function heart(ctx,x,y,full) {
  const colors=full?['',ink,'#ff314d','#ffdfbb']:['',ink,'#635569','#898099'];
  hearts.forEach((row,j)=>[...row].forEach((a,i)=>{
    if(a==='0')return;
    ctx.fillStyle=colors[a];
    ctx.fillRect(x+3*i,y+3*j,3,3);
  }));
}
function outlined(ctx,text,x,y,size,color) {
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font=size+'px Arcade, monospace';
  ctx.lineWidth=Math.max(3, size*.34);ctx.strokeStyle=ink;
  ctx.lineJoin='round';ctx.strokeText(text,x,y+1);
  ctx.fillStyle=color;ctx.fillText(text,x,y);
}

export function paintWorld(canvas,w,night,h,origin) {
  const c=canvas.getContext('2d',{alpha:false});
  const bg=valley(w,night);
  const extra=h-720;
  const cap=c.createLinearGradient(0,0,0,Math.max(1,extra));
  cap.addColorStop(0,night?'#090923':'#193d7b');
  cap.addColorStop(1,night?'#0b1120':'#4469a4');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sparks=[], popups=[], party=[];
  let shake=0;
  function burst(x,y,n,pal,speed) {
    for(let i=0;i<n;i++){
      const a=Math.random()*6.283, v=(.25+Math.random())*speed;
      sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,
        size:2+Math.random()*7,life:.16+Math.random()*.38,color:pal[i%pal.length]});
    }
  }
  function fx(e) {
    const {type,x,y}=e;
    if(type==='boss'){
      burst(x,y,35,['#fff','#ffb021','#ff5165'],280);shake=5;
    }else if(type==='victory'){
      party.push(...celebrate(e));
      burst(x,y,60,['#ffbd23','#fffacc','#ff4c29'],550);
      shake=14;
    }else if(type==='kill'){
      burst(x,y,21,['#ffe964','#ff6b34','#fff5bc',['#ff2840','#bf5dff','#3df4d1'][e.kind]],240);
      popups.push({x,y:y-26,text:'+'+e.points,color:'#ffda56',life:.58});
      shake=Math.max(shake,2);
    }else if(type==='hit'){
      burst(x,y,18,['#ff3253','#fff7ad','#ff7031'],220);shake=9;
    }else if(type==='shoot'){
      burst(x,y,4,['#ffe667','#ff8a36','#fffef6'],88);
    }else if(type==='jump'){
      burst(x,y-3,9,['#bda699','#ffdb95'],90);
    }else if(type==='heart'||type==='double'){
      const color=type==='heart'?'#ff829c':'#ffb338';
      burst(x,y,20,[color,'#fff'],145);
      popups.push({x,y:y-115,color,text:type==='heart'?'+1 ЖИЗНЬ':'ЗАЛП ×'+e.level,life:1.02});
    }
  }
  function reveal(p,t) {
    // Match the exact CSS crop (including parallax) before pulling the camera back.
    const b=canvas.getBoundingClientRect(), r=origin.rect;
    const k=clamp((t-.85)/1.03,0,1);
    const z=k*k*k*(10+k*(6*k-15)), mix=(a,b)=>a+(b-a)*z;
    const x=mix((r.left-b.left)*w/b.width,0), y=mix((r.top-b.top)*h/b.height,extra);
    const bw=mix(r.width*w/b.width,w), bh=mix(r.height*h/b.height,720);
    c.fillStyle=cap;c.fillRect(0,0,w,h);
    c.drawImage(bg,x,y,bw,bh);
    c.save();
    c.translate(mix(x+.675*bw,p.x),y+bh*628/720);
    const scale=mix(r.height*h/b.height*.78/101,1.42);
    c.scale(scale,scale);
    c.fillStyle='#100c2166';c.beginPath();c.ellipse(-21-31*(1-z),2,70+31*(1-z),6,0,0,Math.PI*2);c.fill();
    drawAnton(c,{...p,x:0,y:0,night,time:t,rise:0,recline:1-z});
    c.restore();
  }
  function ambient(t) {
    if(extra) {
      c.fillStyle=cap;c.fillRect(0,0,w,extra+1);
      if(night) {
        c.fillStyle='#959ad1';
        for(let i=0;i<extra*.4;i++)c.fillRect((239*i)%w,(i*84.757)%extra,2,2);
      }
    }
    c.drawImage(bg,0,extra,w,720);
    for(let j=0;j<52;j++){
      const x=(j*237.25+t*(8+j%8))%w, y=extra+450+(j*97)%180+Math.sin(j+t*1.35)*9;
      c.globalAlpha=.48+.42*Math.cos(t*2+j);
      c.fillStyle=j%3?'#fff5b4':'#ffb343';c.fillRect(x,y,2+j%3,2+j%3);
    }
    c.globalAlpha=1;
  }
  function sight(p,aim) {
    c.save();
    c.translate(p.x,p.y-63);
    c.rotate(p.angle);
    c.setLineDash([6,9]);c.lineWidth=2;
    c.strokeStyle='#fffbcbda';
    c.beginPath();c.moveTo(63,0);c.lineTo(w+760,0);c.stroke();
    c.restore();
    c.save();c.translate(aim.aimX,aim.aimY);
    for(let j=0;j<4;j++){
      c.rotate(Math.PI/2);
      c.fillStyle=ink;c.fillRect(-3,6,6,12);
      c.fillStyle='#ffed7d';c.fillRect(-1.5,7,3,9);
    }
    c.fillStyle='#fff';c.fillRect(-2,-2,4,4);
    c.restore();
  }
  function bubble(e,boxes,p) {
    if(!e.phrase || e.age<.22 || e.age>2.25 || e.y<32 || e.x<0 || e.x>w)return;
    const label=e.phrase.toUpperCase();
    let lines=[label];
    if(label.length>15) {
      const cut=label.split('').reduce((best,v,i)=>v===' '&&Math.abs(i-label.length/2)<Math.abs(best-label.length/2)?i:best,0);
      lines=[label.slice(0,cut),label.slice(cut+1)];
    }
    c.font='11px Arcade,monospace';c.textAlign='center';c.textBaseline='middle';
    const a=10+Math.ceil(Math.max(...lines.map(s=>c.measureText(s).width))/2);
    const b=8+lines.length*8;
    const x=Math.round(clamp(e.x,a+7,w-a-7));
    const tooHigh=e.y-e.r<2*b+25 || (e.y-e.r<2*b+108 && (x<w*.36 || x>w*.74));
    const sign=tooHigh&&!e.heavy ? 1 : -1;
    const y=Math.round(e.y+sign*(e.r*(e.heavy?1.5:1)+b+11));
    if(y-b<10 || y+b>h-9 || (Math.abs(x-p.x)<a+58 && Math.abs(y-p.y+83)<b+100))return;
    if(boxes.some(o=>Math.abs(x-o.x)<a+o.a+7 && Math.abs(y-o.y)<b+o.b+9))return;
    boxes.push({x,y,a,b});
    const dx=Math.round(clamp(e.x-x,10-a,a-10));
    c.save();c.translate(x,y);c.scale(1,-sign);
    c.fillStyle=ink;c.fillRect(-a-3,-b,2*a+6,2*b);c.fillRect(-a,-b-3,2*a,2*b+6);
    c.fillRect(dx-6,b,13,7);c.fillRect(dx-3,b+6,7,5);
    c.fillStyle='#fff5cf';c.fillRect(-a,3-b,2*a,2*b-6);c.fillRect(3-a,-b,2*a-6,2*b);
    c.fillRect(dx-3,b-1,7,6);
    c.restore();
    c.fillStyle=ink;
    lines.forEach((s,i)=>c.fillText(s,x,y+1+16*i-8*(lines.length-1)));
  }
  function draw(g,phase,t,dt,input,rise) {
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    c.imageSmoothingEnabled=false;
    const p=g.player;
    if(phase==='intro'){reveal(p,t);return}
    c.save();
    if(shake>0 && !reduce) {
      c.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
      c.scale(1.014,1.014);c.translate(-w*.007,-h*.007);
    }
    shake=Math.max(0,shake-38*dt);
    ambient(t);
    const menu=phase==='ready';
    if(menu){
      for(const [kind,x,y,r] of [[0,.218,480,38],[1,.118,380,30],[2,.381,552,35]]){
        drawEnemy(c,{id:kind+1,x:x*w,y:extra+y+Math.sin(t*2+kind)*11,r,angle:.22,kind,age:t},t);
      }
    }
    for(const d of g.drops){
      if(d.ttl<.8 && Math.cos(t*24)>0)continue;
      drawDrop(c,d,t);
    }
    for(const ring of g.rings||[])fireRing(c,ring.x,ring.y,ring.r,t);
    if(g.ult>0)fireRing(c,p.x,p.y-63,70+3*Math.sin(t*7),t);
    const boxes=[];
    if(g.boss){
      drawBoss(c,g.boss);
      boxes.push({x:g.boss.x,y:g.boss.y,a:g.boss.r*1.5,b:g.boss.r*1.2});
    }
    for(const e of g.enemies)drawEnemy(c,e,t);
    for(const e of g.enemies)bubble(e,boxes,p);
    for(const hazard of g.hazards||[])drawHazard(c,hazard,t);
    if(phase==='playing')sight(p,input);
    c.fillStyle='#110e2277';c.beginPath();c.ellipse(p.x,g.floor+3,47,7,0,0,Math.PI*2);c.fill();
    c.save();
    if(p.hurt && (t*16|0)%2)c.globalAlpha=.56;
    if(menu || phase==='rising') {
      const scale=1+.42*(1-rise);
      c.translate(p.x,p.y);c.scale(scale,scale);c.translate(-p.x,-p.y);
    }
    drawAnton(c,{...p,night,time:t,rise,double:g.fireLevel>1});
    c.restore();
    if(!menu){
      const top=Math.round(p.y-151-Math.max(0,-Math.sin(p.angle))*37);
      for(let j=0;j<3;j++)heart(c,Math.round(p.x)-38+28*j,top,j<g.lives);
    }
    for(const b of g.bullets){
      c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.vy,b.vx));
      c.fillStyle='#ff4e1544'; c.fillRect(-48,-7,51,14);
      c.fillStyle='#ff9428'; c.fillRect(-29,-4,34,8);
      c.fillStyle='#ffdf35'; c.fillRect(-16,-5,24,10);
      c.fillStyle='#ffffea'; c.fillRect(-12,-3,19,6);
      c.restore();
    }
    for(let i=sparks.length-1;i>=0;i--){
      const s=sparks[i];
      s.life-=dt;
      if(s.life<=0){sparks.splice(i,1);continue}
      s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=560*dt;
      const size=Math.ceil(Math.min(s.size,s.life*32));
      c.fillStyle=s.color;c.fillRect(s.x|0,s.y|0,size,size);
    }
    drawParty(c,party,dt,g.floor);
    for(let i=popups.length-1;i>=0;i--){
      const v=popups[i];v.y-=76*dt;v.life-=dt;
      if(v.life<=0){popups.splice(i,1);continue}
      c.globalAlpha=Math.min(1,v.life*5);
      const margin=v.text.length*8.5;
      outlined(c,v.text,clamp(v.x,margin,w-margin),Math.max(v.y,32),16,v.color);
      c.globalAlpha=1;
    }
    if(p.hurt>.72){
      c.fillStyle='rgba(255,32,55,'+((p.hurt-.72)*.66)+')'; c.fillRect(0,0,w,h);
    }
    c.restore();
  }
  return {draw,fx,reset(){shake=sparks.length=popups.length=party.length=0}};
}
