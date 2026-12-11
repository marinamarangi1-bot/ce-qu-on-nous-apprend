/* CE QU'ON NOUS APPREND — une seule ambiance documentaire.
   Déposer un vrai fichier audio, préparé pour une boucle sans raccord, à :
   assets/audio/ambiance.mp3
   Aucun son de substitution, aucune synthèse, aucun clic artificiel. */
window.SoundDesign=(()=>{
 'use strict';
 const key='ce-qu-on-nous-apprend:son';
 const FILE='assets/audio/ambiance.mp3';
 const LEVEL={opening:.40,chapter:.11,ending:[.075,.035,0]};
 const preference=()=>{try{return localStorage.getItem(key)==='on'}catch(_){return false}};
 let enabled=preference(),phase='chapter',index=0,endingStep=0;
 let media=false,hidden=document.hidden,ctx=null,gain=null,source=null,buffer=null;
 let loading=null,unavailable=false,resuming=null,lastTarget=null;
 const wanted=()=>!enabled||media||hidden?0:phase==='opening'?LEVEL.opening:index===9?LEVEL.ending[endingStep]:LEVEL.chapter;
 function fade(seconds){
  if(!gain||!source||!ctx)return;
  const target=wanted();
  if(target===lastTarget)return;
  lastTarget=target;
  const t=ctx.currentTime,p=gain.gain;
  if(typeof p.cancelAndHoldAtTime==='function')p.cancelAndHoldAtTime(t);
  else{const current=p.value;p.cancelScheduledValues(t);p.setValueAtTime(current,t)}
  p.linearRampToValueAtTime(target,t+seconds);
 }
 function fadeForPhase(){return phase==='opening'?2.8:index===9?(endingStep===2?7:4):2.5}
 function start(){
  if(!ctx||ctx.state!=='running'||!buffer||source)return;
  // A single continuous, sample-accurate loop. Navigation never recreates it.
  const node=ctx.createBufferSource();
  node.buffer=buffer;node.loop=true;node.connect(gain);
  try{node.start();source=node;lastTarget=null;fade(fadeForPhase())}catch(_){try{node.disconnect()}catch(_){}}
 }
 function load(){
  if(!ctx||loading||buffer||unavailable)return;
  loading=fetch(FILE,{cache:'default'})
   .then(r=>{if(!r.ok)throw Error('Ambiance indisponible');return r.arrayBuffer()})
   .then(bytes=>ctx.decodeAudioData(bytes))
   .then(decoded=>{if(!decoded.duration)throw Error('Fichier audio vide');buffer=decoded;if(enabled)start()})
   .catch(()=>{unavailable=true;/* No fallback: silence until a real file is supplied. */})
   .finally(()=>{loading=null});
 }
 function unlock(){
  if(!enabled)return;
  if(!ctx){
   const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
   try{ctx=new C();gain=ctx.createGain();gain.gain.value=0;gain.connect(ctx.destination)}catch(_){ctx=null;gain=null;return}
  }
  load();
  if(ctx.state==='running'){start();fade(fadeForPhase());return}
  if(resuming)return;
  try{resuming=Promise.resolve(ctx.resume()).then(()=>{if(enabled){start();fade(fadeForPhase())}}).catch(()=>{}).finally(()=>{resuming=null})}catch(_){resuming=null}
 }
 function setEnabled(on){
  enabled=!!on;
  try{localStorage.setItem(key,enabled?'on':'off')}catch(_){}
  if(enabled){unlock();fade(.9)}else fade(.15);
 }
 function opening(){phase='opening';fade(2.8)}
 function chapter(i,step=0){
  phase='chapter';index=i;endingStep=Number.isInteger(step)?Math.max(0,Math.min(2,step)):0;
  fade(fadeForPhase());
 }
 function setMedia(on){media=!!on;fade(media?.12:1.6)}
 document.addEventListener('pointerdown',unlock,{capture:true,passive:true});
 document.addEventListener('keydown',unlock,true);
 document.addEventListener('visibilitychange',()=>{hidden=document.hidden;fade(hidden?.15:1.6)});
 // Compatibility with every existing animation and interaction: all silent.
 const silent=()=>{};
 return {preference,setEnabled,unlock,opening,chapter,media:setMedia,
  bridge:silent,reading:silent,wave:silent,silence:silent,signature:silent,
  voice:silent,cue:silent,hover:silent,leaveHover:silent,color:silent,
  mentalOpen:silent,mentalProgress:silent,mentalClose:silent};
})();
