/* Identité sonore — exclusivement des enregistrements physiques.
   Aucune synthèse, aucune boucle, aucun bruitage de clic ni de survol.
   Les hooks du récit pilotent uniquement la lecture de fichiers WAV locaux. */
window.SoundDesign=(()=>{
 'use strict';
 const key='ce-qu-on-nous-apprend:son';
 const preference=()=>{try{return localStorage.getItem(key)==='on'}catch(_){return false}};
 let enabled=preference(),ctx=null,master=null,resumePending=null,state={kind:'chapter',index:0,at:0},token=0,media=false,voice=false,hidden=document.hidden,serial=0,mentalProgressValue=0,mentalBand=-1,mentalLast=-Infinity;
 const active=new Set(),downloads=new Map(),decoded=new Map();
 const root='assets/audio/',now=()=>performance.now()/1000,clamp=x=>Math.max(0,Math.min(1,x));
 const files={
  fine:{file:'trait-feutre-fin.wav',duration:.620,peak:.2109,gain:.39},
  thick:{file:'trait-feutre-large.wav',duration:.490,peak:.1399,gain:.47},
  pencil:{file:'trait-crayon.wav',duration:.830,peak:.0493,gain:.78},
  paper:{file:'papier.wav',duration:.980,peak:.2942,gain:.105},
  fabric:{file:'tissu.wav',duration:1.832,peak:.3638,gain:.085},
  fabric2:{file:'tissu-2.wav',duration:.976,peak:.3821,gain:.075},
  dish:{file:'vaisselle.wav',duration:1.773,peak:.8805,gain:.038},
  dish2:{file:'vaisselle-2.wav',duration:.735,peak:.5717,gain:.050},
  page:{file:'page.wav',duration:3.282,peak:.241,gain:.085}
 };
 function eligible(){return enabled&&!media&&!voice&&!hidden}
 function request(name){
  if(downloads.has(name))return downloads.get(name);
  const p=fetch(root+files[name].file,{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('audio '+r.status);return r.arrayBuffer()}).then(b=>{if(b.byteLength<44)throw Error('empty WAV');return b}).catch(()=>{downloads.delete(name);return null});
  downloads.set(name,p);return p;
 }
 // Downloading the short files is not playback: no AudioContext before opt-in.
 for(const n of ['fine','thick','pencil'])request(n);
 function context(){
  if(ctx)return true;
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;
  try{ctx=new C();master=ctx.createGain();master.gain.value=.78;master.connect(ctx.destination);return true}catch(_){ctx=null;return false}
 }
 async function getBuffer(name){
  if(!ctx)return null;
  if(decoded.has(name))return decoded.get(name);
  const p=request(name).then(b=>b?ctx.decodeAudioData(b.slice(0)):null).catch(()=>null);
  decoded.set(name,p);const b=await p;if(!b)decoded.delete(name);return b;
 }
 function prepare(){if(!ctx)return;for(const n of Object.keys(files))getBuffer(n)}
 function release(item){
  active.delete(item);
  try{item.source.disconnect();item.gain.disconnect()}catch(_){}
 }
 function stopItem(item,fade=.08){
  if(item.stopping)return;item.stopping=true;
  const t=ctx.currentTime,p=item.gain.gain;
  try{if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(t);else{p.cancelScheduledValues(t);p.setValueAtTime(p.value,t)}p.linearRampToValueAtTime(0,t+fade);item.source.stop(t+fade+.012)}catch(_){release(item)}
 }
 function stop(fade=.10){token++;if(ctx)for(const item of active)stopItem(item,fade)}
 async function play(name,options={}){
  const guard=token;if(!eligible()||ctx?.state!=='running')return;
  const b=await getBuffer(name);
  if(!b||guard!==token||!eligible()||ctx.state!=='running')return;
  const elapsed=now()-state.at,at=options.at??elapsed,span=options.span??b.duration;
  // Never replay a cue whose visible gesture has already started substantially.
  if(elapsed>at+.075)return;
  const t=ctx.currentTime+Math.max(0,at-elapsed),end=t+span;
  const source=ctx.createBufferSource(),gain=ctx.createGain();
  source.buffer=b;source.loop=false;source.playbackRate.value=b.duration/span;
  const level=files[name].gain*(options.scale??1);
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(level,t+Math.min(.018,span*.1));gain.gain.setValueAtTime(level,Math.max(t+.018,end-Math.min(.055,span*.15)));gain.gain.linearRampToValueAtTime(0,end);
  source.connect(gain);gain.connect(master);
  const item={source,gain,stopping:false};active.add(item);
  source.onended=()=>release(item);
  try{source.start(t);source.stop(end+.008)}catch(_){release(item)}
 }
 function activate(){
  if(!eligible()||ctx?.state!=='running'||state.played)return;
  const elapsed=now()-state.at;state.played=true;
  if(state.kind==='strike'){
   const duration=state.duration,start=duration*.32,end=duration*.56;
   if(elapsed<=start+.075)play(state.sample,{at:start,span:end-start});
  }else if(state.kind==='wave'){
   if(elapsed<.075)play('paper',{at:.07,span:1.35,scale:.42});
  }else if(state.kind==='chapter'){
   // Isolated documentary details only; no permanent background or generic cues.
   const n={2:'fabric2',3:'dish2',6:'page',7:'fabric'}[state.index];
   if(n&&elapsed<.5)play(n,{at:.40,scale:.65});
  }
 }
 function unlock(){
  if(!enabled||!context())return;
  if(ctx.state==='running'){prepare();activate();return}
  try{resumePending=Promise.resolve(ctx.resume()).then(()=>{resumePending=null;if(ctx.state==='running'&&enabled){prepare();activate()}}).catch(()=>{resumePending=null})}catch(_){resumePending=null}
 }
 function enter(kind,index=0,extra={}){
  stop(.10);state={kind,index,at:now(),played:false,...extra};
  if(ctx?.state==='running')activate();
 }
 function setEnabled(on){
  enabled=!!on;try{localStorage.setItem(key,enabled?'on':'off')}catch(_){}
  if(enabled){state.played=false;unlock()}else stop(.06)
 }
 function chapter(index){
  if(state.kind==='chapter'&&state.index===index)return;
  enter('chapter',index);
 }
 function strike(index,duration){
  const sample=duration>3?'pencil':(['thick','fine'][serial++%2]);
  enter('strike',index,{duration,sample});
 }
 function gate(on,type){
  if(type==='media')media=!!on;else voice=!!on;
  if(on)stop(.035);
  // Past cues are intentionally never restarted after a podcast or speech.
 }
 function mentalOpen(){enter('mental',7);mentalProgressValue=0;mentalBand=-1;mentalLast=-Infinity}
 function mentalProgress(p,f){
  if(state.kind!=='mental')return;
  p=clamp(p);f=clamp(f);
  if(f>0||p>=.995){if(active.size)stop(.24);mentalProgressValue=p;return}
  if(!eligible()||ctx?.state!=='running'){mentalProgressValue=p;return}
  // Only a few threshold crossings, not a sound for each card or pixel.
  const bands=[.10,.28,.47,.65,.82],band=bands.reduce((n,x,i)=>p>=x?i:n,-1);
  if(band<=mentalBand||p<=mentalProgressValue){mentalProgressValue=p;return}
  mentalProgressValue=p;
  const t=now();if(t-mentalLast<.70)return;
  mentalBand=band;mentalLast=t;
  const selection=['fabric2','paper','dish2','fabric','dish'];
  play(selection[band],{at:t-state.at+.04,scale:.8});
  // A second quiet material only in the final part, bounded to avoid stacking.
  if(band>=3&&active.size<1)play(band===3?'paper':'fabric2',{at:t-state.at+.42,scale:.45});
 }
 document.addEventListener('pointerdown',unlock,{capture:true,passive:true});
 document.addEventListener('keydown',unlock,true);
 document.addEventListener('visibilitychange',()=>{hidden=document.hidden;if(hidden)stop(.06)});
 // Keep existing visual hooks callable; non-narrative interactions are silent.
 const silent=()=>{};
 return {preference,setEnabled,unlock,chapter,bridge:i=>enter('silence',i),opening:()=>strike(0,3.5),reading:()=>enter('silence',state.index),wave:()=>enter('wave',0),silence:()=>enter('silence',state.index),signature:strike,media:on=>gate(on,'media'),voice:on=>gate(on,'voice'),cue:silent,hover:silent,leaveHover:silent,color:silent,mentalOpen,mentalProgress,mentalClose:()=>enter('silence',7)};
})();
