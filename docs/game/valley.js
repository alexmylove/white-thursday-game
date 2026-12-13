// The terrain is built once on a low-resolution canvas. One art pixel = 2.5 world units.
export function valley(width, night) {
  let seed = 257;
  function rand() { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296 }
  const int = n => Math.floor(rand()*n);
  const W = Math.ceil(width / 2.5), H = 288, floor = 251;
  const canvas = document.createElement('canvas');
  canvas.width=W; canvas.height=H;
  const c=canvas.getContext('2d');
  function box(x,y,w,h,color) {
    c.fillStyle=color;
    c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h));
  }
  function line(x,y,a,b,col,n=1) {
    const k=Math.max(1,Math.ceil(Math.max(Math.abs(x-a),Math.abs(y-b))));
    for(let i=0;i<=k;i++) box(x+(a-x)*i/k,y+(b-y)*i/k,n,n,col);
  }
  function glow(x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    c.save(); c.globalCompositeOperation='lighter';
    box(x-r,y-r,2*r,2*r,g);
    c.restore();
  }
  const sky=c.createLinearGradient(0,0,0,190);
  const colors=night?['#0b1120','#10182b','#182343','#243863','#3c5180']:
    ['#4469a4','#7795ca','#b3accc','#feb595','#ff995b'];
  colors.forEach((v,i)=>sky.addColorStop([0,.31,.64,.92,1][i],v));
  box(0,0,W,H,sky);
  if(night) for(let i=0;i<W*.48;i++){
    let x=int(W),y=int(148);
    box(x,y,1,1,['#aeaddb','#686ea0','#7778cb','#fcfbec'][int(4)]);
    if(rand()<.035){box(x-1,y,3,1,'#afa4f9');box(x,y-1,1,3,'#afa4f9');box(x,y,1,1,'#fff')}
  }
  else glow(0,189,125,'#ffb8536a');
  // Wisps and banks with stepped, sunlit rims.
  for(let k=0;k<18;k++){
    const x=int(W+80)-50,y=int(128)+22,l=int(70)+8,h=rand()*8+1;
    const edge=night?'#738db524':'#fff1c365',fill=night?'#4f72af16':'#edd1dd4a';
    for(let i=0;i<l;i++){
      const n=Math.floor(Math.sin(i/l*Math.PI)*h*(.6+.24*Math.cos(i*.28)+.16*Math.sin(i*.72)));
      if(n>0)box(x+i,y-n,1,n,fill);
    }
    box(x-6,y,l+7,1,edge);box(x+l*.6,y+2,l*.7,1,edge);
  }
  // Fractal ridgelines and crags, lit from the left.
  function ridge(points,amplitude){
    const a=new Float32Array(W+1);
    function segment(x,y,x2,y2,amp) {
      a[x]=y; a[x2]=y2;
      if(x2-x<=1)return;
      const mid=(x+x2)>>1, my=(y+y2)/2+(rand()-.5)*amp;
      segment(x,y,mid,my,amp*.61);segment(mid,my,x2,y2,amp*.61);
    }
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[a,b]=points[i];
      segment(Math.round(x*W),y,Math.round(a*W),b,amplitude);
    }
    return a;
  }
  // Match the source panorama. Left horizon at 67%, peak at 83% / 20%.
  const far=ridge([[0,192],[.06,190],[.115,197],[.18,191],[.32,198],[.49,182],[.62,155],[.78,115],[.9,93],[1,115]],5);
  const high=ridge([[0,205],[.15,211],[.35,202],[.51,182],[.59,162],[.66,128],[.72,119],[.77,85],[.793,64],[.805,68],[.836,56],[.858,78],[.864,69],[.883,82],[.902,81],[.923,92],[.954,82],[.972,77],[1,90]],8);
  const rock=night?['#162137','#213258','#334c74','#506699','#849ad1']:['#453c56','#765464','#aa6856','#ed925a','#ffc172'];
  for(let x=0;x<W;x++){
    box(x,far[x],1,H,night?'#344675':'#bb7992');
    box(x,far[x],1,int(4),night?'#485583':'#e69284');
    const base=high[x];
    box(x,base,1,H,rock[0]);
    const slope=high[Math.max(0,x-6)]-high[Math.min(W,x+6)];
    for(let y=Math.floor(base);y<196;y++){
      const dy=y-base, u=x+y*.59;
      const bands=Math.sin(u*.32)+.7*Math.sin(u*.97+y*.08)+.6*Math.cos(u*1.72)+.32*Math.sin(y*.43+x*.51);
      let value=slope*.07+bands*.72-dy*.031+(rand()-.5)*.8;
      if(y<132 && dy<4+bands*5)value+=1.38;
      if(value>-.4)box(x,y,1,1,rock[Math.min(4,Math.floor(value+1.4))]);
    }
  }
  const mist=c.createLinearGradient(0,123,0,226);
  mist.addColorStop(0,'transparent');mist.addColorStop(1,night?'#263c6680':'#ffb89980');
  box(0,123,W,104,mist);
  const coast=ridge([[0,219],[.16,216],[.22,222],[.4,204],[.59,195],[.78,168],[.87,170],[1,124]],9);
  const pine=(x,y,h,col,tint)=>{
    box(x,y-h,1,h,col);
    for(let i=2;i<h*.9;i++){
      const dx=Math.round(i*.21*(1-(i%4)*.12)+rand()*.65);
      box(x-dx,y-h+i,dx*2+1,1,col);
      if(tint && rand()>.44)box(x-dx,y-h+i,1+int(2),1,tint);
    }
  };
  for(let x=0;x<W;x++){
    const color=night?'#292659':'#5f4e74';
    box(x,coast[x],1,100,color);
    if(rand()<.58)pine(x,coast[x]+2,int(10)+3,color);
  }

  // Freestanding hillside letters. Hand-placed pixels keep the silhouettes
  // sharp even when the scenery is rendered before web fonts are available.
  const letters={
    Б:['1111111','1111111','1100000','1100000','1111110','1100011','1100011','1100011','1111111','1111110'],
    Е:['111111','111111','110000','110000','111110','111110','110000','110000','111111','111111'],
    Л:['0011111','0011111','0011011','0011011','0011011','0011011','0011011','0011011','1110011','1100011'],
    Ы:['110000011','110000011','110000011','110000011','111110011','110011011','110011011','110011011','111111011','111110011'],
    Й:['1100011','1100011','1100111','1100111','1101111','1111011','1110011','1110011','1100011','1100011'],
    Ч:['1100011','1100011','1100011','1100011','1100011','1111111','0111111','0000011','0000011','0000011'],
    Т:['11111111','11111111','00011000','00011000','00011000','00011000','00011000','00011000','00011000','00011000'],
    В:['1111110','1111111','1100011','1100011','1111110','1111110','1100011','1100011','1111111','1111110'],
    Р:['1111110','1111111','1100011','1100011','1100011','1111111','1111110','1100000','1100000','1100000'],
    Г:['111111','111111','110000','110000','110000','110000','110000','110000','110000','110000']
  };
  function sign(text,right,base,grade,scale=1){
    let cursor=0;
    const row=[];
    for(const ch of text){
      if(ch===' '){cursor+=5;continue}
      const pixels=letters[ch];
      row.push({ch,pixels,left:cursor});
      cursor+=pixels[0].length+2;
    }
    const iron=night?'#0c142e':'#332339';
    const shade=night?'#3b527b':'#8c544c';
    const white=night?'#fffbdc':'#fff9e6';
    for(const {ch,pixels,left} of row){
      const x=Math.round(right-(cursor-left)*scale);
      const y=Math.round(base+(cursor-left)*scale*grade);
      const w=pixels[0].length*scale;
      const legs=3+left%3;
      line(x-2,y+legs+1,x+w+3,y+legs-1,'#130d253f',2);
      box(x,y-2,w,1,iron);
      for(const post of [x+1,x+w-2]){
        line(post,y,post+2,y+legs,iron);
        box(post,y,1,legs,shade);
      }
      if(night)glow(x+w/2,y-4*scale,12*scale,'#ffd18327');
      const stamp=(dx,dy,color)=>{
        for(let j=0;j<pixels.length;j++){
          for(let i=0;i<pixels[j].length;i++){
            if(pixels[j][i]==='1')box(x+dx+i*scale,y+dy+(j-10)*scale,scale,scale,color);
          }
        }
        if(ch==='Й'){
          box(x+dx+scale,y+dy-13*scale,scale,scale,color);
          box(x+dx+5*scale,y+dy-13*scale,scale,scale,color);
          box(x+dx+2*scale,y+dy-12*scale,3*scale,scale,color);
        }
      };
      stamp(1,2,iron);
      stamp(1,1,shade);
      stamp(0,0,white);
      if(night)box(x+1,y+1,1,1,'#ffb35e');
    }
  }
  if(W<456){
    sign('БЕЛЫЙ',W*.966,123,.17);
    sign('ЧЕТВЕРГ',W*.962,140,.17);
  }else{
    const scale=W>=896?2:1;
    sign('БЕЛЫЙ ЧЕТВЕРГ',W*.975,111,scale===2?.11:.23,scale);
  }

  function house(x,y,w,h) {
    box(x,y-h,w,h,night?'#272044':'#764b62');
    box(x,y-h,Math.floor(w*.3),h,night?'#403765':'#b26f66');
    box(x-1,y-h,w+2,2,night?'#191c36':'#373250');
    box(x-1,y-h-1,w+2,1,night?'#7462aa':'#eb8460');
    box(x+3,y-h-3,2,3,night?'#282142':'#453454');
    for(let k=2;k<w-2;k+=4)for(let j=3;j<h-1;j+=4){
      box(x+k,y-h+j,2,2,rand()>.42?(rand()>.5?'#ffcd68':'#ff9947'):'#302844');
    }
  }
  const shore=ridge([[0,235],[.15,230],[.24,242],[.41,224],[.65,218],[.78,199],[1,152]],8);
  for(let x=0;x<W;x++){
    const color=night?'#101933':'#3e3643';
    box(x,shore[x],1,100,color);
    if(x%2===0)pine(x,shore[x]+6,6+int(14),color,night?'#283155':'#725040');
  }
  for(const [a,b] of [[.511,.745],[.78,.93]]){
    for(let x=W*a;x<W*b;){
      const size=16+int(18);
      house(x,243+int(3),size,14+int(8)); x+=size+int(4);
    }
  }
  for(let x=W*.406;x<W;x+=3+int(4)){
    if(x/W>.51 && x/W<.93 && rand()<.62)continue;
    pine(x,251,12+int(25),night?'#0c1525':'#3b3334',night?'#3a3850':'#b26f36');
  }
  for(let x=.435*W;x<W;x+=.062*W){
    const y=235+int(3);
    box(x,y,1,16,night?'#28202d':'#563c35');
    box(x-1,y,3,1,night?'#ffde84':'#ffcea0');
    glow(x,y,9,night?'#ff9b42b0':'#ff8a4333');
  }
  // Tiny cream-coloured car at the bend in the road.
  const car=Math.round(W*.71);
  box(car-9,246,18,4,night?'#b67b50':'#ffda99');
  box(car-5,243,9,3,'#ebcdaa');
  box(car-4,244,7,2,'#483846');
  for(const dx of [-6,4])box(car+dx,249,3,2,'#161129');
  if(night)glow(car+9,247,6,'#ffd164ee');
  const earth=night?['#101029','#1c1938','#34244b','#58375d','#944961','#eb9163']:['#161529','#2b1d32','#503046','#92473d','#d86a32','#ffcb5b'];
  box(0,floor,W,40,earth[0]);
  for(let i=0;i<W*2;i++){
    const y=int(32),x=int(W);
    box(x,floor+3+y,1+int(7),1+int(4),earth[y<8?int(4):int(2)]);
  }
  for(let x=0;x<W;x++){
    const h=1+int(5);
    box(x,floor,1,2+h,earth[3]);box(x,floor,1,2,earth[4]);box(x,floor,1,1,earth[5]);
    if(rand()<.65)line(x,floor-1,x+int(5)-2,floor-h,earth[3+int(3)]);
    if(rand()<.08)box(x,floor-3-int(5),2,2,rand()>.5?'#f8885d':'#ffe6a1');
  }
  return canvas;
}
