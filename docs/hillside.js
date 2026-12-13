// Individual metal panels in the 1600 × 800 coordinate system shared by both crops.
const shapes = {
  Б: [22,'M0 0H21V8H8V15H15Q22 15 22 23V32Q22 40 14 40H0ZM8 22V33H12Q14 33 14 30V25Q14 22 12 22Z'],
  Е: [19,'M0 0H19V8H8V16H18V24H8V32H19V40H0Z'],
  Л: [25,'M0 40L6 0H20L25 40H16L13 7H12L9 40Z'],
  Ы: [33,'M0 0H8V15H14Q21 15 21 23V32Q21 40 13 40H0ZM8 22V33H11Q13 33 13 30V25Q13 22 11 22ZM25 0H33V40H25Z'],
  Й: [24,'M0 0H8V21L16 0H24V40H16V19L8 40H0ZM3 -10H9Q12 -5 15 -10H21Q20 -2 12 -2Q4 -2 3 -10Z'],
  Ч: [23,'M0 0H8V15Q8 19 11 19H15V0H23V40H15V26H8Q0 26 0 17Z'],
  Т: [24,'M0 0H24V8H16V40H8V8H0Z'],
  В: [23,'M0 0H14Q22 0 22 8V13Q22 18 18 19Q23 20 23 25V32Q23 40 14 40H0ZM8 7V16H11Q14 16 14 13V10Q14 7 11 7ZM8 23V33H12Q15 33 15 30V26Q15 23 12 23Z'],
  Р: [22,'M0 0H14Q22 0 22 8V18Q22 26 14 26H8V40H0ZM8 7V19H11Q14 19 14 16V10Q14 7 11 7Z'],
  Г: [19,'M0 0H19V8H8V40H0Z']
};
export function hillside(edge, compact) {
  const title='БЕЛЫЙ ЧЕТВЕРГ';
  const end=Math.min(1540,edge-34);
  const start=Math.max(compact?759:922,end-(compact?418:360));
  const order=[...title];
  const width=order.reduce((n,ch)=>n+(ch===' '?15:shapes[ch][0]+6),-6);
  const scale=(end-start)/width;
  const height=x=>621-.115*(x-1040)-.00064*Math.max(0,x-1150)**2;
  let left=start;
  const letters=order.map((ch,i)=>{
    if(ch===' '){left+=15*scale;return ''}
    const [w,d]=shapes[ch], x=left;
    left+=(w+6)*scale;
    const y=height(x+w*scale/2)+Math.sin(i*2.35)*2.1;
    const skew=Math.sin(i*3.1+1)*1.5-2;
    return `<g transform="translate(${x} ${y}) scale(${scale} ${scale*.94}) skewX(${skew}) translate(0 -40)">
      <path d="M4 40v11m${w-7} -11v9m-1 -9 9 8m-8 -4H3" fill="none" stroke="#2b2220" stroke-width="1.7"/>
      <path d="${d}" transform="translate(5 4)" fill="#100f15" opacity=".65"/>
      <path d="${d}" transform="translate(2.4 1.8)" fill="#715b4b" stroke="#46372e" stroke-width="1.5"/>
      <path d="${d}" fill="url(#panel)" stroke="#fffbea" stroke-width=".55"/>
    </g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" class="sc-sign" role="img" aria-label="${title}" viewBox="0 0 1600 800" fill-rule="evenodd">
    <defs><linearGradient id="panel" x1="0" x2=".28" y1="0" y2="1">
      <stop stop-color="#fff"/><stop offset=".7" stop-color="#fff8e4"/><stop offset="1" stop-color="#e8d5b9"/>
    </linearGradient></defs>${letters}</svg>`;
}
