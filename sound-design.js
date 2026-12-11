/* Une seule piste atmosphérique, diffusée sans attendre le décodage complet. */
window.SoundDesign=(()=>{
 'use strict';
 const key='ce-qu-on-nous-apprend:ambiance:v1';
 const FILE=new URL('assets/audio/ambiance.mp3',document.baseURI).href;
 const LEVEL={opening:.50,chapter:.25,ending:[.16,.075,.075]};
 const preference=()=>{try{return localStorage.getItem(key)!=='off'}catch(_){return true}};
 let enabled=preference(),phase='chapter',index=0,endingStep=0;
 let media=false,hidden=document.hidden,frame=0,lastTarget=null,pending=null,openingPending=false;
 const audio=document.createElement('audio');
 audio.id='ambiance-audio';audio.hidden=true;audio.preload='auto';audio.loop=true;audio.volume=.01;audio.src=FILE;document.body.appendChild(audio);
 const wanted=()=>!enabled||media||hidden?0:phase==='opening'?LEVEL.opening:phase==='closing'?0:index===9?LEVEL.ending[endingStep]:LEVEL.chapter;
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
 function fadeForPhase(){return phase==='opening'?1.5:phase==='closing'?15:index===9?(endingStep===2?7:4):2.5}
 function status(message){const b=document.getElementById('sound');if(b)b.title=message;}
 function unlock(){
  if(!enabled||openingPending||document.getElementById('audio-entry')?.open)return;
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
 function opening(){phase='opening';lastTarget=null;fade(1.5)}
 // Start the soundtrack before starting the existing visual opening.
 function beginOpening(start){
  if(!enabled){start();return}
  phase='opening';openingPending=true;
  let done=false,gate=null,timer=0,trying=false;
  function finish(){
   if(done)return;done=true;openingPending=false;clearTimeout(timer);
   audio.removeEventListener('playing',finish);
   if(gate){gate.close();gate.remove()}
   start();
  }
  function showGate(message){
   if(done)return;
   if(!gate){
    gate=document.createElement('dialog');
    gate.id='audio-entry';
    gate.setAttribute('aria-labelledby','audio-entry-title');
    gate.innerHTML='<div class="sheet"><h2 id="audio-entry-title">Ce qu’on nous apprend.</h2><p aria-live="polite" data-audio-message>Une expérience à vivre avec le son.</p><div style="display:flex;flex-wrap:wrap;gap:24px;align-items:center"><button class="continue" data-audio-start>Entrer avec le son →</button><button class="link" data-audio-silent>Continuer sans le son</button></div></div>';
    document.body.appendChild(gate);
    const enter=gate.querySelector('[data-audio-start]');
    enter.addEventListener('click',()=>attempt(true));
    gate.querySelector('[data-audio-silent]').addEventListener('click',()=>{setEnabled(false);audio.pause();finish()});
    gate.addEventListener('cancel',e=>{e.preventDefault();setEnabled(false);audio.pause();finish()});
    gate.showModal();enter.focus();
   }
   if(message)gate.querySelector('[data-audio-message]').textContent=message;
  }
  function attempt(gesture){
   if(done||(!gesture&&trying))return;
   trying=true;
   // Nonzero, unmuted audio: never depend on muted autoplay.
   if(frame)cancelAnimationFrame(frame);frame=0;
   audio.muted=false;audio.volume=.05;lastTarget=null;
   if(audio.error)audio.load();
   try{
    Promise.resolve(audio.play()).then(()=>{
     trying=false;finish();
    }).catch(err=>{
     trying=false;
     showGate(err.name==='NotAllowedError'?'Une expérience à vivre avec le son.':'Le son n’a pas pu démarrer. Réessayer ou continuer sans le son.');
    });
   }catch(_){trying=false;showGate('Le son n’a pas pu démarrer. Réessayer ou continuer sans le son.')}
  }
  audio.addEventListener('playing',finish);
  timer=setTimeout(()=>showGate('Le son se charge. Vous pouvez également lancer l’expérience avec le son.'),3000);
  attempt(false);
 }
 function chapter(i,step=0){
  phase='chapter';index=i;endingStep=Number.isInteger(step)?Math.max(0,Math.min(2,step)):0;
  fade(fadeForPhase());
 }
 function closing(){phase='closing';fade(15)}
 function setMedia(on){media=!!on;fade(media?.12:1.6)}
 document.addEventListener('click',unlock,true);
 document.addEventListener('pointerup',unlock,true);
 document.addEventListener('keydown',unlock,true);
 document.addEventListener('visibilitychange',()=>{
  hidden=document.hidden;
  if(hidden){if(frame)cancelAnimationFrame(frame);frame=0;audio.volume=0;lastTarget=0}
  else{fade(1.6);unlock()}
 });
 audio.addEventListener('playing',()=>{if(!openingPending){lastTarget=null;fade(fadeForPhase())}});
 audio.addEventListener('error',()=>{pending=null;status('Fichier audio indisponible — cliquer pour réessayer');console.warn('Ambiance audio indisponible',audio.error)});
 const silent=()=>{};
 return {preference,setEnabled,unlock,opening,beginOpening,chapter,closing,media:setMedia,isPlaying:()=>!audio.paused&&!audio.ended,
  bridge:silent,reading:silent,wave:silent,silence:silent,signature:silent,
  voice:silent,cue:silent,hover:silent,leaveHover:silent,color:silent,
  mentalOpen:silent,mentalProgress:silent,mentalClose:silent};
})();
