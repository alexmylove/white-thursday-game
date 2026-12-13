import { sprite, palettes, fist } from './foes.js';


const wing=[
  'hhhhheeeee.........','..eeedddddeee......','....ddcccccdddee...','.....cbbbbbbbbcde..',
  '....ccbaaabbabbcde.','...dcbbaaaabbabbdde','..dcbaaaakakbaabbdc','.dcbaaakkkkakaaabcc',
  '.cbaakk.....kkaaabb','cbbkk.........kkaab','cbk.............kka','bk.................'
];
const horn=[
  '......ww','....wwt.','..wwttf.','.wwttf..','wwttff..','wttfff..','wttffftt',
  'wtttttttw','fttttwwwtt','.ffffttttt','..fffffttt','....fffff'
];
const crown=[
  '.........y.........','y.......ywy.......y','wy.....ywwwy.....yw','oyy...ywwywwy...yyo',
  'oywy.ywyyoyywy.ywyo','.ooyyyyypppyyyyyoo.','.yooyyoPwwwPoyyooy.','.oooooyoPpPoyooooo.',
  '.OoooooyyyoooooooO.','.wwyyyyyyyyyyyyyyo.'
];
const eye=[
  '...kkkkk...', '..kwwwwwk..','.kWWyyoywk.','kWWyokkkowk','kWwykWkkowk',
  'kwwokkkkywk','.ktwooywwk.','..ktttttk..','...kkkkk...'
];
const tooth=['wwww','wWWw','wwwt','.wtt','.tt.'];
const lock=['..www...','.wt.ft..','.w..ft..','wyyyyyyo','yyykkyyo','oykkkkyO','oyykkyoO','OoykkyoO','.OOOOOO.'];
const broken=['.heeee..','edddccc.','edccbccc','dcbbcbb.','ccbbbba.','.cbaba..','..aa....'];
const wave=[0,1,2,1,0,-1,-2,-1];

function monster(stage,frame){
  return sprite('boss-'+stage+'-'+frame,palettes[stage-1],(stamp,px)=>{
    const pulse=wave[frame],jaw=2+wave[(2*frame)%8];
    const bob=Math.round(pulse*.5);
    // Each half has independently moving appendages around the central face.
    for(const mirror of [true,false]){
      const arm=mirror?pulse:-pulse;
      const rect=(x,y,c,w=1,h=1)=>px(mirror?-x-w:x,y,c,w,h);
      if(stage===1){
        stamp(-34,-14+2*pulse,wing,mirror);
        stamp(-21,-22+bob,horn,mirror);
        stamp(-26,2+arm,fist,mirror);
        stamp(-24,10+arm,['yooooooy','oyyyyyyo','.OOooOO.'],mirror);
      }else if(stage===2){
        for(let strand=0;strand<3;strand++){
          for(let i=14;i>=0;i--){
            const x=-6-strand*7+Math.round((2+strand)*Math.sin(frame*.785+i*.4+strand*2))-strand;
            const y=9+i-strand*3;
            const n=i<9?5:i<13?4:2;
            rect(x-1,y-1,'k',n+2,2);rect(x,y,'b',n,2);rect(x,y+1,'d',n-1);
            if(i%3===0)rect(x+1,y+1,'h');
          }
        }
        stamp(-25,-8+arm,fist,mirror);
        for(let j=0;j<4;j++)stamp(-24+j*3,-1+j*2+arm,['.QQ.','q..q','.nn.'],mirror);
      }else{
        stamp(-22,-21,[
          '.....y......o','..y..y.....yy','..y..oy...yo.','y.oy..yy.yo..',
          'oy.yy..yyy...','.yyyyyoyy....','...oyyyy.....','....oyyyy....','......oyyy...'
        ],mirror);
        // Golden marionette bars, strings and dangling claws.
        const y=-13+arm;
        rect(-33,y,'k',17,4);rect(-32,y+1,'y',15);rect(-32,y+2,'o',15);
        for(const x of [-30,-25,-20]){
          rect(x,y+3,'w',1,12);
          rect(x,y+14,'k',1,6);rect(x+1,y+19,'k',2);
        }
        stamp(-31,y+12,fist,mirror);
        for(let i=0;i<3;i++)stamp(-30+4*i,y+20,['ww.','tt.','.tw','..w'],mirror);
      }
    }
    // Pixel bevels on the skull. The chin drops by several rows when chomping.
    const profile=[6,10,12,14,15,16,17,17,18,18,18,18,18,18,18,18,18,18,17,17,16,16,15,14,13,12,11,9,7];
    for(let pass=0;pass<2;pass++)for(let i=0;i<profile.length+jaw;i++){
      const n=profile[i<21?i:Math.max(20,i-jaw)],y=i-15;
      if(!pass){px(-n-1,y-1,'k',2*n+2,3);continue}
      px(-n,y,'a',n*2);px(-n+1,y,'b',2*n-3);
      if(i<26)px(-n+1,y,'c',2*n-5);
      if(i<18)px(-n+2,y,'d',2*n-7);
      if(i<9)px(-n+2,y,i<4?'h':'e',5);
    }
    if(stage===2){
      stamp(-10,-24+bob,[
        '..eeeeeeeeeeeeeeee..','..hddccbbbbbbbbbaa..','..dcbbbaaaaaaaaaaa..',
        '..ccbbbaaaaaaaaaaa..','..bbaaaaaaaaaaaaaa..','..aayyyyyyyyyyyyoa..',
        'yyyyooooyyyyyyoooooo','OOOOOOOOOOOOOOOOOOOO'
      ]);
      stamp(-9,-12,[
        '.....kkkkkkkk.....','...kkwwwwwwwwkk...','..kwwWWwwwwwwwtk..','.kwWWWwyyyyywwttk.',
        '.kWWWyyoooyyywwtk.','kwwwyookkkkoywwttk','kwwwyokWWkkkoywttk','ktwwyokWkkkkoywttk',
        '.ktwyyokkkkoowttk.','..ktwwyooooywttk..','...kkttwwttttkk...','.....kkkkkkkk.....'
      ]);
    }else{
      if(stage===1)stamp(-9,-23+bob,crown);
      else stamp(-4,-15+bob,['...ww...','..wyyw..','.wyppyw.','wypPPpyw','oyppppyo','.oyppyo.','..oyyo..','...oo...']);
      for(const mirror of [false,true]){
        stamp(-13,-9,eye,mirror);
        stamp(-15,-10+bob,[
          'kkkk..........','ckkkkkk.......','.cckkkkkkk....','....ckkkkkkk..','.......ckkkkkk','..........ckkk'
        ],mirror,false);
        stamp(-17,0,['eeeedb','eedba.','dca...'],mirror,false);
        if(stage===3)stamp(-15,-2,['yy...','oyy..','.oyo.','..yo.','...o.'],mirror,false);
      }
    }
    if(stage===2){
      for(const mirror of [false,true])stamp(-11,-12+bob,[
        'kkk........','dkkkk......','.ddkkkk....','...bbkkkk..','......kkkkk'
      ],mirror,false);
      px(-14,-4,'e',2,2);px(-12,-2,'h');
    }else{
      px(-3,-1,'a',6,2);px(-2,-2,'h',3);px(-3,0,'k',2);px(1,0,'k',2);
    }
    px(-13,2,'k',26,5+jaw);px(-11,3,'k',22,6+jaw);px(-9,6,'k',18,4+jaw);
    px(-6,6+jaw,'r',12,3);px(-4,6+jaw,'p',7,2);px(-3,6+jaw,'P',4);
    for(let i=0;i<6;i++){
      const x=-12+i*4;
      px(x,2,'w',3,2);px(x+1,4,'t',2,1+i%2);
      px(x+1,7+jaw,'t',3);px(x+1,6+jaw,'w',2);
    }
    for(const mirror of [true,false])stamp(-12,3,tooth,mirror,false);
    if(stage===2)stamp(-4,10+jaw,lock);
    if(stage===1)for(const mirror of [false,true])stamp(-9,8+jaw,['.eeee','..dd.','...c.'],mirror,false);
    if(stage===3)for(let x=-8;x<10;x+=4)px(x,2,'y',1,5+jaw);
  },38);
}

export function drawBoss(c,b){
  const frame=Math.floor(b.age*(b.hp<b.maxHp*.3?13:9))%8;
  const tile=monster(b.stage,frame), size=b.r/18;
  c.save();
  c.translate(Math.round(b.x),Math.round(b.y));
  c.scale(size,size);
  c.drawImage(tile,-38,-38);
  if(b.flash>0){
    c.globalAlpha=.72*b.flash;
    c.filter='brightness(450%) saturate(20%)';
    c.drawImage(tile,-38,-38);
  }
  c.restore();
}


const signs=[
  ['.WWW.','.WWW.','.www.','.www.','.www.','..w..','.....','.www.','.www.'],
  ['..WWWWW..','.WWWWWWW.','WWWWWWWWW','WkkkWkkkW','WWkkWkkWW','.WWWWWWW.','..W.W.W..','..W.W.W..'],
  ['WW.....WW','WWW...WWW','.WWW.WWW.','..WWWWW..','...WWW...','..WWWWW..','.WWW.WWW.','WWW...WWW','WW.....WW']
];
export function drawHazard(c,e,t){
  const tile=sprite('hazard-'+e.kind,palettes[e.kind],(stamp,px)=>{
    stamp(-8,-8,[
      '.....hhhhhh.....','...heedddddeh...','..heddcccccdde..','.hedccccccccdde.',
      '.eddcccccccccdd.','heddccccccccccdb','edcccccccccccccb','edcccccccccccbcb',
      'ddcccccccccccbcb','ddccccccccccbbbb','ddcccccccccbbbba','.dccccccccbbbba.',
      '.dccccccbbbbbaa.','..ccbbbbbbbbaa..','...bbbbbbbaa....','.....aaaaaa.....'
    ]);
    stamp(-Math.ceil(signs[e.kind][0].length/2),-4,signs[e.kind],false,false);
  });
  c.save();
  c.translate(e.x,e.y);
  c.scale(e.r/8,e.r/8);
  c.save();c.rotate(Math.atan2(e.vy,e.vx));
  for(let i=0;i<5;i++){
    c.fillStyle=i%2?'#ff8b38':palettes[e.kind].e;
    c.fillRect(-10-i*3,Math.floor(Math.sin(t*20-i)*2)-2,6-i,6-i);
  }
  c.restore();c.drawImage(tile,-26,-26);c.restore();
}

export function fireRing(c,x,y,r,t){
  if(r<1)return;
  c.save();c.translate(x,y);
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);
  for(const [color,width] of [['#f4301655',23],['#ff622a',10],['#ffdd38',6],['#fff9aa',3]]){
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  const n=Math.min(300,Math.ceil(r*.4));
  for(let i=0;i<n;i++){
    const a=6.283*i/n+t*.5, R=r+13*Math.sin(20*a+t*7)*Math.sin(i*17+t*10);
    c.fillStyle=i%3?'#ffc415':'#ff421c';
    c.fillRect(Math.floor(R*Math.cos(a))-4,Math.floor(R*Math.sin(a))-4,8,8);
  }
  c.restore();
}

export function celebrate(e){
  const pieces=[], colors=['#ffc632','#fff395','#fff','#f84877','#13fde3','#99a0ff'];
  for(let i=0;i<96;i++){
    const side=i%2?1:-1;
    const art=i<2?eye:i<10?tooth:i<19?broken:null;
    const image=art&&sprite('piece-'+e.stage+'-'+art.length,palettes[e.stage-1],stamp=>{
      stamp(-Math.floor(art[0].length/2),-Math.floor(art.length/2),art);
    });
    pieces.push({x:e.x+side*(10+Math.random()*30),y:e.y+(i<2?-20:0),age:0,
      vx:side*(90+Math.random()*410),vy:-130-Math.random()*420,
      spin:side*(3+Math.random()*10),image,color:colors[i%colors.length]});
  }
  return pieces;
}

export function drawParty(c,pieces,dt,floor){
  for(let i=pieces.length-1;i>=0;i--){
    const p=pieces[i];
    p.age+=dt;
    if(p.age>1.85){pieces.splice(i,1);continue}
    p.vy+=dt*(p.image?960:630);p.x+=dt*p.vx;p.y+=dt*p.vy;
    if(p.y>floor&&p.vy>0){p.vy*=-.42;p.y=floor;p.vx*=.66}
    c.save();c.translate(p.x,p.y);c.rotate(p.age*p.spin);
    c.globalAlpha=Math.min(1,(1.85-p.age)*3);
    if(p.image)c.drawImage(p.image,-78,-78,156,156);
    else{c.fillStyle=p.color;c.fillRect(-5,-3,11,6*Math.cos(p.age*p.spin))}
    c.restore();
  }
}




