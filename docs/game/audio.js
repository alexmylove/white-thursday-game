const trackURL = new URL('./stadium-rock.mp3', import.meta.url).href;
let clips, loading;

async function loadClips() {
  if(clips || loading)return;
  loading=true;
  try {
    const response=await fetch(new URL('./voices.bin',import.meta.url));
    if(!response.ok)return;
    const bytes=new Uint8Array(await response.arrayBuffer());
    const view=new DataView(bytes.buffer), decoder=new TextDecoder();
    if(decoder.decode(bytes.subarray(0,3))!=='V01')return;
    const index=new Map();
    let pos=4;
    for(let i=0;i<bytes[3];i++) {
      const size=bytes[pos++];
      const phrase=decoder.decode(bytes.subarray(pos,pos+size));
      pos+=size;
      const count=view.getUint32(pos,true);
      pos+=4;
      if(!count || pos+count>bytes.length)return;
      index.set(phrase,bytes.subarray(pos,pos+count));
      pos+=count;
    }
    clips=index;
  } catch { /* Local speech or a growl remains available offline. */ }
  finally {loading=false}
}

// Keep only the compressed bank in memory. Decode a single G.711 µ-law line on demand.
function decodeClip(ctx,bytes) {
  const buffer=ctx.createBuffer(1,bytes.length,16000);
  const samples=buffer.getChannelData(0);
  for(let i=0;i<bytes.length;i++) {
    const n=~bytes[i];
    const magnitude=(((n&15)*8+132)<<((n>>4)&7))-132;
    samples[i]=(n&128 ? -magnitude : magnitude)/32768;
  }
  return buffer;
}

export function soundtrack() {
  const audio = new Audio();
  audio.preload = 'none';
  audio.loop = true;
  const speech = window.speechSynthesis;
  let ctx, gain, file, active=false, enabled=true, closed=false;
  let line=null, nextCall=0, guard, duckTimer;

  try {
    ctx = new AudioContext();
    gain = ctx.createGain();
    gain.gain.value=.45;
    gain.connect(ctx.destination);
  } catch { /* Music and browser speech work without Web Audio. */ }

  // Request the voice list early. It can still be empty until the first wave.
  speech?.getVoices();
  function tone(a,b,life,level=.14,shape='square',delay=0) {
    if(!enabled || !ctx || ctx.state!=='running') return;
    const osc=ctx.createOscillator(), vol=ctx.createGain(), t=ctx.currentTime+delay;
    osc.type=shape;
    osc.frequency.setValueAtTime(a,t);
    osc.frequency.exponentialRampToValueAtTime(b,t+life);
    vol.gain.setValueAtTime(.0001,t);
    vol.gain.linearRampToValueAtTime(level,t+.005);
    vol.gain.exponentialRampToValueAtTime(.0001,t+life);
    osc.connect(vol).connect(gain);osc.start(t);osc.stop(t+life+.01);
  }

  function musicLevel(target) {
    clearInterval(duckTimer);
    const step=(target-audio.volume)/6;
    if(!step)return;
    let left=6;
    duckTimer=setInterval(()=>{
      audio.volume=--left ? Math.max(0,Math.min(1,audio.volume+step)) : target;
      if(!left)clearInterval(duckTimer);
    },20);
  }
  audio.volume=.28;

  function stopCall() {
    clearTimeout(guard);
    const old=line;
    line=null;
    if(old?.stop) {
      old.onended=null;
      old.stop();
    } else if(old) {
      old.onend=old.onerror=null;
      speech.cancel();
    }
    clearInterval(duckTimer);
    audio.volume=.28;
  }
  function growl(kind) {
    const f=[158,255,109][kind] || 154;
    tone(f,f*2.7,.15,.25,'sawtooth');
    tone(f*2.7,f*.4,.26,.23,'sawtooth',.09);
    tone(f*.8,f*.42,.4,.32,'triangle');
  }
  function playClip(kind,bytes) {
    const source=ctx.createBufferSource(), filter=ctx.createBiquadFilter();
    source.buffer=decodeClip(ctx,bytes);
    source.playbackRate.value=[.93,1.18,.81][kind] || 1;
    filter.type='peaking';
    filter.frequency.value=[840,2300,420][kind] || 1450;
    filter.gain.value=4;
    filter.Q.value=1.1;
    source.connect(filter).connect(gain);
    source.onended=()=>{
      if(line!==source)return;
      line=null;
      musicLevel(.28);
    };
    source.start();
    line=source;
    musicLevel(.105);
  }
  function shout(kind,phrase) {
    const now=performance.now();
    // Never queue a line for a monster that has already flown past.
    if(now<nextCall || line || speech?.speaking || speech?.pending)return;
    nextCall=now+2400;
    const bytes=clips?.get(phrase);
    if(bytes && ctx?.state==='running') {
      try {playClip(kind,bytes);return} catch { /* Fall back to speech synthesis. */ }
    }
    const voices=speech?.getVoices().filter(v=>v.localService && /^ru(?:[-_]|$)/i.test(v.lang));
    if(!voices?.length || !phrase || !window.SpeechSynthesisUtterance) {
      growl(kind);
      return;
    }
    const call=new SpeechSynthesisUtterance(phrase);
    call.voice=voices[kind%voices.length] || voices[0];
    call.lang=call.voice.lang;
    call.pitch=[.8,1.42,.63][kind] || 1;
    call.rate=[1.17,1.23,1.1][kind] || 1.16;
    call.volume=.95;
    line=call;
    const finish=failed=>{
      if(line!==call)return;
      line=null;
      clearTimeout(guard);
      musicLevel(.28);
      if(failed && active && enabled)growl(kind);
    };
    call.onend=()=>finish(false);
    call.onerror=()=>finish(true);
    musicLevel(.105);
    guard=setTimeout(()=>{
      if(line===call)stopCall();
    },3800);
    try {speech.speak(call)} catch {finish(true)}
  }
  function effect({type,kind,phrase}) {
    if(closed || !active || !enabled)return;
    switch(type){
      case 'spawn':shout(kind,phrase);break;
      case 'jump':tone(210,730,.24,.13);break;
      case 'shoot':tone(760,109,.115,.088);tone(175,56,.12,.19,'triangle');break;
      case 'kill':tone(200,40,.23,.22,'sawtooth');tone(870,1420,.15,.13,'square',.045);break;
      case 'hit':tone(120,29,.46,.38,'sawtooth');break;
      case 'boss':
        stopCall();
        [155,116,77].forEach((n,i)=>tone(n,n*.6,.5,.26,'sawtooth',i*.2));
        break;
      case 'ult':
        [110,220,440,880].forEach((n,i)=>tone(n,2*n,.65,.16,'triangle',i*.08));
        break;
      case 'victory':
        tone(155,30,.6,.35,'sawtooth');
        [260,329,392,523,659,784,1046].forEach((n,i)=>tone(n,n*1.005,.38,.16,'square',.18+i*.105));
        break;
      case 'over':
        stopCall();
        [392,370,294,220,165].forEach((n,i)=>tone(n,n*.87,.44,.17,'square',i*.17));break;
      default:[330,495,660,990].forEach((n,i)=>tone(n,n,.18,.12,'square',i*.07));
    }
  }
  function sync(){
    if(closed)return;
    const playing=enabled && active;
    if(gain)gain.gain.value=playing ? .45 : 0;
    audio.muted=!enabled;
    if(playing) {
      ctx?.resume().catch(()=>{});
      if(!audio.hasAttribute('src'))audio.src=file || trackURL;
      audio.play().catch(()=>{});
    } else {
      stopCall();
      audio.pause();
    }
  }
  return {
    effect,
    toggle(){enabled=!enabled;sync();return enabled},
    run(on) {active=on;sync()},
    begin(){
      if(ctx)loadClips();
      nextCall=0;
      stopCall();
      if(audio.readyState)audio.currentTime=0;
      this.run(true);
      effect({type:'start'});
    },
    select(track,error) {
      if(file)URL.revokeObjectURL(file);
      file=URL.createObjectURL(track);
      audio.onerror=()=>{
        audio.onerror=null;
        URL.revokeObjectURL(file);
        file=null;
        audio.src=trackURL;
        error?.();
        sync();
      };
      audio.src=file;
      sync();
    },
    close(){
      closed=true;
      stopCall();
      audio.onerror=null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      if(file)URL.revokeObjectURL(file);
      ctx?.close();
    }
  };
}
