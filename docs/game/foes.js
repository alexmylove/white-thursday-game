// All poses are painted on an integer grid once, then blitted without filtering.
const colors = {
  k: '#100f20', i: '#30203c', f: '#af8495', t: '#f6c287', w: '#fff2c7', W: '#ffffff',
  r: '#8c183d', p: '#eb3158', P: '#ff7890', O: '#d44225', o: '#ff892b', y: '#ffda41',
  m: '#314177', n: '#477dcc', q: '#44d6f1', Q: '#b2ffff'
};
export const palettes = [
  {a:'#591b35', b:'#9d1c35', c:'#d92a35', d:'#ff4934', e:'#ff8050', h:'#ffc374'},
  {a:'#402059', b:'#652785', c:'#983ec6', d:'#c961ec', e:'#f089ff', h:'#ffc3ff'},
  {a:'#12344c', b:'#115365', c:'#0b8d92', d:'#0bd0be', e:'#52f1c2', h:'#c5ffe1'}
];

const cache = new Map();
export function sprite(key, palette, paint, half = 26) {
  if (cache.has(key)) return cache.get(key);
  const tile = document.createElement('canvas');
  tile.width = tile.height = half * 2;
  const g = tile.getContext('2d');
  g.translate(half, half);
  const ink = {...colors, ...palette};
  function pixel(x, y, color, width = 1, height = 1) {
    g.fillStyle = ink[color];
    g.fillRect(x, y, width, height);
  }
  // Give each silhouette a one-pixel keyline, leaving its internal pixels intact.
  function stamp(x, y, rows, flip = false, stroke = true) {
    for (let pass = stroke ? 0 : 1; pass < 2; pass++) {
      rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          if (row[i] === '.') continue;
          const xx = flip ? -x - i - 1 : x + i;
          if (pass) pixel(xx, y + j, row[i]);
          else {
            pixel(xx - 1, y + j, 'k', 3);
            pixel(xx, y + j - 1, 'k', 1, 3);
          }
        }
      });
    }
  }
  paint(stamp, pixel);
  cache.set(key, tile);
  return tile;
}

// Ember bat. The wing tips curl over the back before the downstroke.
const wingUp = [
  'deeeee........', '.ccddeeee.....', '..ccbcccdee...', '..dcbbabbcde..',
  '..dcbbaaaabde.', '.ecbaaabbaaade', '.dbaabbkbbbadc', 'cbbbk....kbbac',
  'bkk........kbb', '............kb'
];
const wingOut = [
  '........eeee..', '....eeddcbbde.', '.eedddccbaabde', 'dcccbbbabbbabd',
  '..cbaababbcbbc', '...baabk..kbbc', '...cab......kb', '...cb.........',
  '...b..........'
];
const wingDown = [
  '...........dee', '.........eddcb', '.......edccaab', '......edcbaaba',
  '.....edcbaabbk', '.....dcbbabb..', '....ecbbaaac..', '....dcbbaac...',
  '....ccbbbc....', '....ccbbk.....', '....cbc.......', '....cb........',
  '....b.........'
];
const horn = ['w......', 'ww.....', 'tww....', 'ftww...', 'ftttw..', '.ffttt.', '..fffff'];
const knuckles = [
  '..eedd.', '.hdcdcd', 'edcdcdc', 'dcacbcb', 'ccbbaaa',
  '.bcddcb', '..bcba.', '...aa..'
];
const devil = [
  '........eeeeee........',
  '.....eedddhdddddd.....',
  '...deeddcddddccddd....',
  '..cdedcccccddccddddc..',
  '.ccddbcccccddcbbcdddc.',
  '.cddccabcccdcbabccddc.',
  'bcdcccbabcccbabacccddc',
  'bcccccbbbbccbbbcccccdc',
  'bcccdccccbbbbbccccccdc',
  'bbcdddeedcccccdeddcccb',
  '.bbcccddeccccccccdccb.',
  '.babcccccccccccccddcb.',
  '..abbbcccccccccccccb..',
  '..abbbbbcccccccccdbb..',
  '...abbbbbccccccccbb...',
  '....aabbbcccccddcb....',
  '.....aabbbbbcccbb.....',
  '......aaabbbbbbb......',
  '........aaaaaa........'
];
const glare = [
  'kkk............kkk',
  '.kkkk.........kkk.',
  '.kyykkk.....kkkyk.',
  '.kwwykkkk.kkkywyk.',
  '..kwyykkykkykyyk..',
  '...kooyykkkyyok...',
  '....kkkk...kkk....'
];
const jaws = [
  '..kkkkkkkkkkkk..',
  '.kttwwwwwwwwttk.',
  'kkwWwtwwtwwtWwkk',
  'kktWw.tw.tw.wtkk',
  'kktwkkkkkkkkwtkk',
  '.kktkkrrrkkktkk.',
  '..kkrrpPPpprkk..',
  '...kwtpptpptk...',
  '....kkwwwwkk....'
];
const bite = [
  '..kkkkkkkkkkkk..',
  '.kftwwwwwwwwttk.',
  'kkwWwtwwtwwtWwkk',
  '.ktWwkkwkwkkwtk.',
  '..ktwttwttwwtk..',
  '...kkkkkkkkkk...'
];
function bat(stamp, pixel, phase) {
  const lift = [0,1,2,1][phase % 4];
  for (const flip of [false, true]) {
    stamp(-23, [-12,-5,-2][lift], [wingUp,wingOut,wingDown][lift], flip);
    stamp(-11,-15,horn,flip);
    stamp(-15, 2 + lift, knuckles, flip);
  }
  stamp(-11,-10,devil);
  stamp(-7,-8,glare,false,false);
  stamp(-6,0,phase % 4 ? jaws : bite,false,false);
  pixel(0,-2,'e',3);
  pixel(1,-2,'h');
  pixel(1,-1,'a',2);
  stamp(-3,9,['bdddddbb']);
}

// A floating, single-eyed bruiser, with a spectral fringe and two boxing gloves.
const wisp = [
  '...........h....dd.....',
  '......e..hed..edd......',
  '.....heeeeddddecd......',
  '....edddddddeedcdd.....',
  '...edddcccdedcccddd....',
  '..dedcccccdccccccddc...',
  '.eeccbbbbbccccccccdcd..',
  '.dcbbbbbbbccccccccddc..',
  'dccbbbbcccccccccccdccd.',
  'dcbabbbcccccccccccccdd.',
  'ccbabbcccccccccccccccd.',
  'cbbabbbccccccccccccccd.',
  'cbbabbcccddddddddddccc.',
  'bbaabcccddddccccccdddc.',
  'baabbbbccccccccccccccc.',
  'baabbbbbbcccccccccccb..',
  'aabbbbbbbbbbbbbbbbcb...',
  'aabbbbaaabbbbbbbbbb....',
  'aaabbbaaaabaaabbbc.....',
  'aabbbbaaaabaaabba......',
  'aaabbbaaa.aaaabb.......',
  '.aabbba....aaab........'
];
const eye = [
  '...kkkkkkkk...',
  '..kwwwwwwwwk..',
  '.kwWWyyoyywwk.',
  'kwWWyokkkoywwk',
  'kwWwykWkkkywwk',
  'kwwwykWkkkywtk',
  'kwwwyokkkoywtk',
  '.ktwwyyoyywtk.',
  '..kttwwwwwtk..',
  '...kkkkkkkk...'
];
export const fist = [
  '..ehh.ehe...', '.heedeedeee.', 'edddcddcdeed', 'edccbccbcddc',
  'dcbabbbabccc', 'ccbaaaabbbbc', 'bcbddeedddcb', '.bbcdccccbb.',
  '..bbbaaabb..', '...aaaaaa...'
];
const ear = ['de..........', '.ded........', '.dced.......', '..dccded....', '..cbbccdee..', '...cbabcddd.', '....bbbccddc', '......abbccc', '........abbc'];
function ghost(stamp, pixel, phase) {
  const offset = [0,1,2,1,0,-1,-2,-1][phase];
  for (const flip of [false,true]) {
    stamp(-16,-11 + (phase % 3),ear,flip);
    stamp(-10,6 + (flip ? 1 : -1),['bccccba','abbbba.','abbba..','.aba...','..ba...','..a....'],flip);
  }
  stamp(-11,-14,wisp);
  stamp(-4,-10,eye);
  pixel(11,-11,'k');
  pixel(12,-10,'k');
  pixel(11,-9,'k');
  stamp(-8,-11,['kkk...............kkk', '.dkkkk..........kkkd.', '..ddkkkk......kkkdd..', '.....cdkkk..kkkdc....', '........kkkkkk.......'],false,false);
  stamp(-5,1,phase % 4 === 1 ? bite : jaws);
  stamp(-19 + offset,-1 - offset,fist);
  stamp(-20 - offset,1 + offset,fist,true);
  pixel(-9,-5,'e',2);
  pixel(-8,-3,'d');
}

// Barracuda. The jaw pumps independently of the fins and tail.
const tail = [
  'yoo..........', '.yyoo........', '.oyyoo.......', '..oyyooo.....',
  '...ooyoooddd.', '....ooOddddda', '.....Odcbbbbb', '....ooOdcbbba',
  '...ooyooodd..', '..oyyooo.....', '.oyyoo.......', '.yyoo........',
  'yo...........'
];
const fish = [
  '..........hhheeeee.......',
  '......eeeeeeddddddd......',
  '....eedddddddeedddde.....',
  '...eddcccccccddeedddd....',
  '..cddbcccbcccddddddcdd...',
  '.cccbccbcccbbcccccbbccd..',
  '.cbbcbaccccbbcccccbbccd..',
  'cbbcbaccccccdccccccdddee.',
  'cbabaccccddddddddeeeeedde',
  'cbabacccddcceeedddddddccc',
  'bbabccccccbbbbbbbbbbbbbbb',
  '.babbccccbbbbbbbbbbbaaa..',
  '..abbbccbbbbbbbbbaaaa....',
  '...abbbbbbbbbbbbbbaa.....',
  '....abbbbbbbbbbbbbba.....',
  '......abbbbbbbbbbbbba....'
];
const sharkEye = [
  'kkk............kk.',
  '.kkkk.........kk..',
  '..kkWkkk....kkwk..',
  '..kwwyykkkkkkyyk..',
  '...kwwykkoykykyk..',
  '....koyyyo.kook...',
  '.....kkkk...kk....'
];
const maw = [
  '..kkkkkkkkkkkkkkkkkk.',
  '.ktwwtwwtwwwtwwtwwtk.',
  'kktww.tw.tw..wt.wwtk.',
  'kktwkkkwkkkkkkkkkwkk.',
  'kkktkkkkkrrkkkktkkktk',
  '.kkkrrppppprrrtwtkwtk',
  '..ktwttwttwwttwwtwwk.',
  '...keeeehhhhheeeeec..',
  '....abcccddddddccb...'
];
const dorsal = ['y......y.....y..','yy.....yy...yy..','oyyy..oyyy.oyyy.','ooyyy.ooyyooyyy.','.OooooOOooooooo.','..OOOOOOOOOOOOO.'];
const fin = ['....cccddd','..ddeeedc.', 'deddcccb..','..cbccb...', '...cbc....','....b.....'];
function shark(stamp, pixel, phase) {
  const flex = [0,-1,-2,-1,0,1,2,1][phase];
  stamp(-22,-7+flex,tail);
  stamp(-12,-14,dorsal);
  stamp(-12,-9,fish);
  stamp(-4,-8,sharkEye,false,false);
  stamp(-6,phase % 4 ? 1 : -1, maw);
  stamp(-16,1-flex,fin);
  pixel(11,-1,'a');
  pixel(9,-1,'a');
  pixel(-3,-2,'h',3);
  pixel(-4,-1,'e',2);
}

const poses = [bat,ghost,shark];
export function drawEnemy(ctx, e, time) {
  const phase = (Math.floor(time * (e.kind === 0 ? 11 : 9)) + e.id) & 7;
  const tile = sprite(e.kind * 8 + phase, palettes[e.kind],
    (stamp,pixel) => poses[e.kind](stamp,pixel,phase));
  const size = e.r / 12;
  const facing = Math.cos(e.angle) < 0 ? -1 : 1;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(e.x), Math.round(e.y));
  ctx.scale(facing * size, size);
  const tilt = Math.sin(e.angle);
  if (Math.abs(tilt) > .35) ctx.rotate(tilt * .16);
  ctx.drawImage(tile, -26, -26);
  if(e.heavy) {
    const armor = sprite('armor', palettes[0], stamp => {
      stamp(-9,-17,[
        '...QQQQQQQQQQQQ...', '.QQqnnnQWWQnnnnqQ.', 'QqnnmmmQQQqmmmnnnq',
        'qnnmmmmqqqqmmmmnmm','mnnmmmmqqqqmmmmmmm','yoyyyyyyyyyyyyyyoy',
        'oOoooooOyyOoooooOo','.......oooo.......'
      ]);
      for(const flip of [true,false])stamp(-17,2,[
        '...w..','..wy..','..yo..','.Qqqqq','Qqnnnm','qnmmym','nmmmoo','.mmm..'
      ],flip);
    });
    ctx.drawImage(armor,-26,-26);
    if(e.flash>0){
      ctx.globalAlpha=.7*e.flash;
      ctx.filter='brightness(450%) saturate(20%)';
      ctx.drawImage(tile,-26,-26);
      ctx.drawImage(armor,-26,-26);
    }
  }
  ctx.restore();
  if(e.heavy) {
    const x=Math.round(e.x-5*e.maxHp), y=Math.round(e.y+e.r*1.35);
    ctx.fillStyle=colors.k;ctx.fillRect(x-2,y-2,e.maxHp*10+2,9);
    for(let i=0;i<e.maxHp;i++){
      ctx.fillStyle=i<e.hp?colors.y:colors.i;
      ctx.fillRect(x+i*10,y,8,5);
    }
  }
}

const heart = [
  '..ddddd.....ddddd..',
  '.dehhhed...deeeeed.',
  'dehWWheedddeeeeeedd',
  'dhWWheedddeeeeddddc',
  'dhWheddddddeeddddcc',
  'deeeddddddddddddccb',
  'deeddddddddddccccbb',
  '.dddddddddddccccbb.',
  '..dcddddddcccccbba.',
  '...dccddccccccbba..',
  '....dccccccccbba...',
  '.....dcccccbbba....',
  '......dcccbbba.....',
  '.......dccbba......',
  '........dcba.......',
  '.........da........'
];
const bonus = [
  '...wwwwyyyyyyyyy...',
  '..wwwyyyyyyyyyyyo..',
  '.wyOkkkkkkkkkkkOoo.',
  'wyOkkkkkkkkkkkkkOoo',
  'wykkkkkkkkkkwwkkkyo',
  'wykkkwwkkkkyyykkkyo',
  'wykkkyykkkyyyykkkyo',
  'wykwyyyyykOOyykkkyo',
  'yykyyyyyokkkyokkkoo',
  'yokOOooOOkkkookkkoo',
  'yokkkookkkkkookkkoO',
  'yokkkOOkkkooooookoO',
  'yokkkkkkkkOOOOOOkoO',
  'yoOkkkkkkkkkkkkkOoO',
  '.yoOOOOOOOOOOOOOoO.',
  '..yoooooooooooooO..',
  '...OOOOOOOOOOOOO...'
];
const canopy = [
  '..........wwwwwww..........',
  '.......wwwwwwwwwwwww.......',
  '.....wwwwwheeeehwwwwww.....',
  '....wwwwthheeeehhtwwwww....',
  '...dwwwwtheedddeehtwwwwwd..',
  '..edwwttheedddddeehtttwwde.',
  '.edcwtfteedddddddeetfftwdde',
  '.dcbtfftddcccccccddtffftbcd',
  'dcbtfftcdccbbbbbbccdtffftbc',
  'cbattftcbbaa...aabbctfttaab',
  'ba..ttbba.........abbtt..ab',
  'a.....aa...........aa.....a'
];
export function drawDrop(ctx, d, time) {
  const healing = d.kind === 'heart';
  const gift = sprite(d.kind, palettes[0], stamp => stamp(-9,-8,healing ? heart : bonus));
  const size = d.r / 10;
  ctx.save();
  ctx.translate(Math.round(d.x),Math.round(d.y));
  ctx.scale(size,size);
  ctx.imageSmoothingEnabled = false;
  if (!d.landed) {
    const tilt = Math.round(Math.sin(time * 3.4) * 2);
    const chute = sprite('chute-' + tilt, palettes[0], (stamp,pixel) => {
      for (const sign of [-1,1]) {
        for (const reach of [6,13]) {
          for (let i=0; i<=12; i++) {
            const x = Math.round((sign * reach + tilt) * (1-i/12) + sign*5*i/12);
            pixel(x-1, i+3, 'k', 2);
            pixel(x, i+3, 'w');
          }
        }
      }
      stamp(-13 + tilt,-8,canopy);
    });
    ctx.drawImage(chute, -26, -47);
  }
  ctx.drawImage(gift,-26,-26);
  ctx.restore();
}

