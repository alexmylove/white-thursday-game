// Pixel character posed at native resolution, scaled once into world space.
const S = 2.25;
const ink = '#100f20';
const palette = {
  k: ink, a:'#211c28', b:'#402936', c:'#644034', d:'#a66740', e:'#f0a350',
  z:'#532939', r:'#8d3936', s:'#bd5438', t:'#e37444', u:'#ff9d59',
  v:'#ffc27a', w:'#ffe4a0', W:'#fff9dc', h:'#70e6f4',
  B:'#1b1b2c', C:'#2e3046', D:'#484967', E:'#73799a', F:'#a8bdd9',
  J:'#454f70', K:'#637394', L:'#849ab5', M:'#b9cfdf',
  g:'#bd5d17', G:'#f3981e', y:'#ffcd29', p:'#fff383', R:'#ba2930'
};

// Facing right. Eyes, headband, lamp and blinking are separate passes.
const face = [
  '.......e..ee..e...',
  '.....eccccebcccece',
  '...edcbcbcbababbcbce',
  '..edbaababaakaaababc',
  '.edbaabakkakkaakaaab',
  '.cbabakkakkkaabbbbc',
  'cbabkkakaaabctuuuvv',
  'cbaakaaabcbtuuuvvvv',
  'bbababccbstuuuuuuvvv',
  'abbcccbstttttttuuuvv',
  'abcbcbsssttsssttuuuv',
  'abbbcbstkkkaaastuakk',
  'zvutbsstzzkkkkkstkkk',
  'utssbsstrWWkkkruuWkz',
  'tuztsssttsrrrsuvvtt',
  'srtststttuuutuuvvwtu',
  '.ssrssstttttsssrsss',
  '...zrsssttttuuuuuut',
  '....zrsssttuzzzzzrz',
  '.....zrssstttuvvvts',
  '......zrrssttuuuut',
  '.......zzrssstttss',
  '.........zzrrrrrz'
];

const tee = [
  '....EDCBBrssttrBBCC',
  '..EDCCCBBrsssrBBCCD',
  '.DCCCBBBBCBBBBBCDDD',
  'DCCBBBBBBBBCCCDDDCC',
  'ECBBBBBBBBBBCCCCBBC',
  'DCBBBBBBBBBBBBBBBBC',
  '.CBkBBBBBBBBBBBBBB',
  '..kkBBBkkkkkBBBBCD',
  '...kBBBBBBBBBBCDD',
  '...kBBBCCCCCBBBCC',
  '...kkBBBBBBBBBBC',
  '...kBBBkkBBBBBCC',
  '...kBBkkBBBBBCCC',
  '..kBBkBBBBCCCCC',
  '..kBBCCCCCBBBCDD',
  '..kBBBBBBBBBBBBB',
  '..akkkckkkaFFakk',
  '..bcccJcccaEEacc'
];

const cover = [
  '.WW......WWWWWWW',
  '.ppWW..WWppppppW',
  'gGGppWWppWWWWWWyG',
  'gGGGGgyyyyyyyyyyG',
  'gGGGGgyyGGGGGGGyG',
  'ggGGGgyyyyyyyyyyG',
  'ggGGGgyyRRRkkkyyG',
  'ggGGGgyRRRkkkkyyG',
  '.gGGGgyRRRkkkkkyG',
  '.ggGGgyyRRRkkkyyG',
  '.ggGGgyyyRRkkyyyG',
  '.ggGGgyyyyyyyyyyG',
  '..ggGgyyRRRRRRRyG',
  '..ggggyyyyyyyyyyG',
  '....ggGGGGGGGGGGg'
];

const shoe = [
  '.FEDFFW',
  '.FEEMMWW',
  '.MMFFWWFWW',
  'MMMFFFWWWWWW',
  'EFFFFMMMMMMM',
  'WWWWWWWWWWWW'
];

let art;
function canvas(w,h) {
  const c = document.createElement('canvas');
  c.width=w; c.height=h;
  const ctx=c.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  return ctx;
}

function stamp(rows) {
  const g=canvas(Math.max(...rows.map(row=>row.length)),rows.length);
  rows.forEach((row,y)=>[...row].forEach((key,x)=>{
    if (key !== '.') {
      g.fillStyle=palette[key];
      g.fillRect(x,y,1,1);
    }
  }));
  return g.canvas;
}

function assets() {
  return {
    head:stamp(face), shirt:stamp(tee), book:stamp(cover), sneaker:stamp(shoe),
    body:canvas(144,96), lined:canvas(144,96)
  };
}

function box(g,color,x,y,w=1,h=1) {
  g.fillStyle=palette[color] || color;
  g.fillRect(Math.round(x),Math.round(y),w,h);
}

// Round, aliased strokes for the limbs. Corners are cut back by one texel.
function stroke(g,color,x,y,X,Y,r=0) {
  const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
  g.fillStyle=palette[color] || color;
  for (let i=0;i<=n;i++) {
    const u=Math.round(x+(X-x)*i/n), v=Math.round(y+(Y-y)*i/n);
    if (!r) g.fillRect(u,v,1,1);
    else {
      g.fillRect(u-r+1,v-r,r*2-1,r*2+1);
      g.fillRect(u-r,v-r+1,r*2+1,r*2-1);
    }
  }
}

function leg(g,far,hip,knee,foot,tilt) {
  const [x,y]=hip, [kx,ky]=knee, [fx,fy]=foot;
  const dark=far?'C':'J', light=far?'J':'K', edge=far?'K':'L';
  stroke(g,'k',x,y,kx,ky,4);
  stroke(g,'k',kx,ky,fx,fy,3);
  stroke(g,dark,x,y,kx,ky,3);
  stroke(g,dark,kx,ky,fx,fy,2);
  stroke(g,light,x+1,y,kx+1,ky-1,2);
  stroke(g,edge,x+2,y-1,kx+2,ky-2);
  stroke(g,light,kx+1,ky,fx+1,fy,1);
  box(g,edge,kx-1,ky-1,4);
  box(g,dark,kx-2,ky+1,4);
  box(g,'B',fx-3,fy-1,6,2);
  box(g,light,fx-3,fy-2,6);
  g.save();
  g.translate(fx,fy);
  g.rotate(tilt);
  g.drawImage(art.sneaker,-4,-1);
  if(far) {
    g.globalCompositeOperation='source-atop';
    box(g,'#27234366',-4,-1,12,6);
  }
  g.restore();
}

function head(g,x,y,angle,time,night,shot) {
  g.save();
  g.translate(x,y);
  g.rotate(angle);
  g.drawImage(art.head,-10,-20);
  if ((time+1)%3.8 < .085) {
    box(g,'s',-1,-7,5); box(g,'s',7,-7,2);
  }
  if (night) {
    box(g,'k',-10,-13,20,3);
    box(g,'D',-10,-13,20);
    box(g,'k',2,-14,8,5);
    box(g,'E',3,-14,6);
    box(g,'e',4,-13,6,3);
    box(g,'W',5,-13,5,2);
  }
  if (shot>.35) {
    box(g,'w',7,-5,2); box(g,'v',7,-4);
  }
  g.restore();
}

function arm(g,far,x,y,hx,hy) {
  const ex=Math.round((x+hx)*.5)-3;
  const ey=Math.round(Math.max(y+4,(y+hy)*.5+7));
  const mid=far?'s':'t', light=far?'t':'u';
  stroke(g,'k',x,y,ex,ey,4);
  stroke(g,'k',ex,ey,hx,hy,3);
  stroke(g,far?'r':'s',x,y,ex,ey,3);
  stroke(g,mid,x+1,y,ex+1,ey-1,2);
  stroke(g,light,x+2,y+2,ex+2,ey-2,1);
  stroke(g,far?'r':'s',ex,ey,hx,hy,2);
  stroke(g,light,ex,ey-1,hx,hy-1,1);
  stroke(g,'v',ex+1,ey-2,hx,hy-2);
  stroke(g,'B',x,y-2,x+1,y,4);
  stroke(g,'C',x-1,y-4,x+2,y-3,2);
  box(g,'D',x-3,y-6,5);
  box(g,'E',x-4,y-5,3);
  box(g,'k',x-3,y+3,7);
  if(!far) {
    const wx=Math.round(hx*.68+ex*.32), wy=Math.round(hy*.68+ey*.32);
    box(g,'k',wx-1,wy-3,3,7);
    box(g,'F',wx-2,wy-2,5,4);
    box(g,'B',wx-1,wy-2,3,3);
    box(g,'h',wx,wy-1); box(g,'W',wx-2,wy-2,2);
  }
}

function book(g,angle,reach,offset,shot,double) {
  g.save();
  g.translate(0,-28);
  g.rotate(angle);
  g.translate(reach,offset);
  if (shot>0) {
    const spread=Math.round((1-shot)*9);
    for(let i=0;i<3;i++) {
      const x=-2+i*4+spread, y=-7-spread+i;
      stroke(g,'w',0,-5,x,y,1);
      stroke(g,'W',0,-6,x+2,y-1);
    }
  }
  g.drawImage(art.book,-8,-8);
  if (double) {
    box(g,'h',-3,-5,1,12);
    box(g,'W',-2,-5,1,11);
    box(g,'h',-1,4,9);
  }
  // Fingers curl over the back cover; the motif on the front remains clear.
  box(g,'z',-10,1,6,6);
  box(g,'t',-10,1,5,5);
  box(g,'v',-9,1,5); box(g,'u',-9,3,5);
  box(g,'u',-8,5,4); box(g,'v',-10,0,2);
  g.restore();
}

function pair(x,y) {return [Math.round(x),Math.round(y)];}
function mix(a,b,t) {return a+(b-a)*t;}

// Staggered starburst at the projectile origin. The book recoils independently.
function flash(g,angle,shot,double) {
  const c=Math.cos(angle), s=Math.sin(angle), length=62/S;
  const point=(u,v)=>pair((length+u)*c-v*s,-28+(length+u)*s+v*c);
  const edge=double?'h':'G', core=double?'#ccfcff':'p';
  const t=(shot-.4)/.6;
  const center=point(0,0);
  stroke(g,edge,...point(-3,0),...point(9*t,0),1);
  for(const sign of [-1,1]) {
    stroke(g,edge,...center,...point(-t*3,sign*6*t));
    stroke(g,core,...center,...point(t*6,sign*4*t));
  }
  stroke(g,core,...center,...point(2*t,0),2);
  stroke(g,'W',...point(-2,0),...point(8*t,0));
  stroke(g,'W',...center,...center,1);
}

export function drawAnton(ctx,p) {
  art ||= assets();
  const {x,y,angle,time,run=0,air=false,vy=0,shot=0,rise=1,night=false,hurt=0,double=false}=p;
  const g=art.body, lined=art.lined;
  const side=Math.cos(angle)<0?-1:1;
  const localAngle=Math.atan2(Math.sin(angle),Math.abs(Math.cos(angle)));
  const pace=air?0:Math.abs(run);
  const phase=time*15.8;
  const up=rise*rise*(3-2*rise), sit=1-up;
  const breathing=Math.sin(time*3.6)*(1-pace);
  const bob=Math.round(breathing*.85-pace*2*Math.abs(Math.sin(phase)));
  const hipY=Math.round(-15+sit*9+Math.min(0,bob));
  const aim=mix(-.08,localAngle,up);
  const high=Math.max(0, -Math.sin(aim));
  const lean=run*side*2-6*sit-2*shot-high**2*5;
  const tx=Math.round(lean), ty=Math.round(-33+10*sit+bob);

  g.clearRect(0,0,144,96);
  g.save();
  g.translate(54,73);
  for (const far of [true,false]) {
    const f=far?1:-1;
    const swing=Math.cos(phase)*f*pace*side*Math.sign(run);
    const lift=Math.max(0,-Math.sin(phase)*f)*pace;
    let kx=f*6*(1-pace)+swing*6+lift*9+1, ky=hipY+6-lift*4;
    let fx=f*7*(1-pace)+swing*12-lift*7, fy=-6-lift*7;
    let tilt=lift*.85;
    if(air) {
      const pull=Math.min(1,Math.max(0,.5-vy/1100));
      kx=far?10:1; ky=far?-15-pull*3:-10;
      fx=far?10:-8; fy=far?-9-pull*5:-7-pull*3;
      tilt=far?-.2:.7;
    }
    // The reclining pose uncoils into the smaller seated menu pose.
    const stretch=p.recline || 0;
    const kneeX=far?13+22*stretch:8+13*stretch;
    const kneeY=far?-15:-10-14*stretch;
    const footX=far?28+34*stretch:15+23*stretch;
    const fold=4*up*sit;
    leg(g,far,pair(mix(-3,f*3,up),hipY),pair(mix(kneeX,kx,up),mix(kneeY,ky,up)-3*fold),
      pair(mix(footX,fx,up)-(far?4:9)*fold,mix(-6,fy,up)),mix(-.5,tilt,up));
  }

  const reach=Math.round(mix(13,20,up)-3*shot-2*Math.max(0,Math.sin(aim))**4);
  const offset=Math.round(sit*13+high**4*8);
  const hand=(a,b)=>pair((a+reach)*Math.cos(aim)-(b+offset)*Math.sin(aim),
    -28+(a+reach)*Math.sin(aim)+(b+offset)*Math.cos(aim));
  arm(g,true,tx+6,ty+6,...hand(4,4));
  stroke(g,'B',0,hipY-2,tx,ty+8,6);
  g.drawImage(art.shirt,tx-9,ty);
  arm(g,false,tx-6,ty+6,...hand(-8,4));
  const hx=tx-1-Math.round(high**2*3);
  const tilt=aim*.24+sit*.44+hurt*.12;
  head(g,hx,ty,tilt,time,night,shot);
  book(g,aim,reach,offset,shot,double);
  if(shot>.4) flash(g,aim,shot,double);
  g.restore();

  lined.clearRect(0,0,144,96);
  lined.save();
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]) lined.drawImage(g.canvas,dx,dy);
  lined.globalCompositeOperation='source-in';
  box(lined,ink,0,0,144,96);
  lined.globalCompositeOperation='source-over';
  lined.drawImage(g.canvas,0,0);
  if(hurt>0) {
    lined.globalCompositeOperation='source-atop';
    lined.globalAlpha=hurt*.7;
    box(lined,'#ffddc3',0,0,144,96);
  }
  lined.restore();
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.translate(Math.round(x),Math.round(y));
  ctx.scale(side*S,S);
  ctx.drawImage(lined.canvas,-54,-73);
  if(night) {
    ctx.translate(hx,ty);
    ctx.rotate(tilt);
    ctx.translate(8,-12);
    const glow=ctx.createRadialGradient(0,0,0,0,0,13);
    glow.addColorStop(0,'#ffffed');
    glow.addColorStop(.21,'#ffd56ba3');
    glow.addColorStop(.6,'#ff912a32');
    glow.addColorStop(1,'#ff712000');
    ctx.fillStyle=glow;
    ctx.fillRect(-13,-13,26,26);
  }
  ctx.restore();
}
