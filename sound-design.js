/* Une seule piste atmosphérique, diffusée sans attendre le décodage complet. */
window.SoundDesign=(()=>{
 'use strict';
 const key='ce-qu-on-nous-apprend:ambiance:v1';
 const FILE=new URL('assets/audio/ambiance.mp3',document.baseURI).href;
 const LEVEL={opening:.50,chapter:.25,ending:[.16,.075,0]};
 const preference=()=>{try{return localStorage.getItem(key)!=='off'}catch(_){return true}};
 let enabled=preference(),phase='chapter',index=0,endingStep=0;
 let media=false,hidden=document.hidden,frame=0,lastTarget=null,pending=null;
 const audio=document.createElement('audio');
 audio.id='ambiance-audio';audio.hidden=true;audio.preload='auto';audio.loop=true;audio.volume=.01;audio.src=FILE;document.body.appendChild(audio);
 const wanted=()=>!enabled||media||hidden?0:phase==='opening'?LEVEL.opening:index===9?LEVEL.ending[endingStep]:LEVEL.chapter;
 function fade(seconds){
  const target=wanted();
  if(target===lastTarget)return;
  lastTarget=target;
  if(frame)cancelAnimationFrame(frame);
  frame=0;
  const from=audio.volume,t0=performance.now();
  function tick(t){
   const f=Math.min(1,Math.max(0,(t-t0)/(seconds*1000)));
   audio.volume=Math.max(0,Math.min(1,from+(target-from)*f));
   if(f<1)frame=requestAnimationFrame(tick);else frame=0;
  }
  frame=requestAnimationFrame(tick);
 }
 function fadeForPhase(){return phase==='opening'?2.8:index===9?(endingStep===2?7:4):2.5}
 function status(message){const b=document.getElementById('sound');if(b)b.title=message;}
 function unlock(){
  if(!enabled)return;
  if(!audio.paused)return;
  if(pending&&!navigator.userActivation?.isActive)return;
  // Call play directly inside the trusted click/touch/keyboard event.
  if(audio.error){audio.load()}
  try{
   const p=audio.play();
   pending=p||null;
   if(p)p.then(()=>{pending=null;lastTarget=null;fade(fadeForPhase());status('Désactiver le son — ambiance en cours')}).catch(err=>{pending=null;if(enabled)status('Cliquer pour activer le son — '+(err.name==='NotAllowedError'?'lecture automatique bloquée':err.name||'lecture indisponible'));});
   else{lastTarget=null;fade(fadeForPhase())}
  }catch(_){pending=null}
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
 document.addEventListener('click',unlock,true);
 document.addEventListener('pointerup',unlock,true);
 document.addEventListener('keydown',unlock,true);
 document.addEventListener('visibilitychange',()=>{
  hidden=document.hidden;
  if(hidden){if(frame)cancelAnimationFrame(frame);frame=0;audio.volume=0;lastTarget=0}
  else{fade(1.6);unlock()}
 });
 audio.addEventListener('playing',()=>{lastTarget=null;fade(fadeForPhase())});
 audio.addEventListener('error',()=>{pending=null;status('Fichier audio indisponible — cliquer pour réessayer');console.warn('Ambiance audio indisponible',audio.error)});
 const silent=()=>{};
 return {preference,setEnabled,unlock,opening,chapter,media:setMedia,isPlaying:()=>!audio.paused&&!audio.ended,
  bridge:silent,reading:silent,wave:silent,silence:silent,signature:silent,
  voice:silent,cue:silent,hover:silent,leaveHover:silent,color:silent,
  mentalOpen:silent,mentalProgress:silent,mentalClose:silent};
})();
