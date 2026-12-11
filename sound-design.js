/* Identité sonore originale, synthétisée localement. Aucun média externe.
   Le moteur ne modifie ni le DOM du récit ni ses animations. */
window.SoundDesign=(()=>{
 'use strict';
 const key='ce-qu-on-nous-apprend:son';
 const preference=()=>{try{return localStorage.getItem(key)==='on'}catch(_){return false}};
 let enabled=preference(),ctx=null,master=null,bus=null,group=null,state={kind:'chapter',index:0,at:0},media=false,voice=false,hidden=document.hidden,resuming=null,lastCue=-Infinity,lastHover=-Infinity;
 const buffers=new Map();
 const clock=()=>performance.now()/1000;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const ramp=(p,v,seconds=.25)=>{if(!ctx||!p)return;const t=ctx.currentTime;try{if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(t);else{p.cancelScheduledValues(t);p.setValueAtTime(p.value,t)}p.linearRampToValueAtTime(v,t+seconds)}catch(_){}};
 const audible=()=>enabled&&!media&&!voice&&!hidden;
 function gate(){if(master)ramp(master.gain,audible()?.76:0,audible()?.35:.16)}
 function makeContext(){
  if(ctx)return true;
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;
  try{ctx=new C();master=ctx.createGain();master.gain.value=0;bus=ctx.createDynamicsCompressor();bus.threshold.value=-22;bus.knee.value=18;bus.ratio.value=3;bus.attack.value=.012;bus.release.value=.28;master.connect(bus);bus.connect(ctx.destination);return true}catch(_){ctx=null;return false}
 }
 function unlock(){
  if(!enabled||!makeContext())return;
  if(ctx.state==='running'){gate();if(!group)activate();return}
  try{resuming=Promise.resolve(ctx.resume()).then(()=>{resuming=null;if(ctx.state==='running'&&enabled){gate();if(!group)activate()}}).catch(()=>{resuming=null})}catch(_){resuming=null}
 }
 function buffer(type){
  if(buffers.has(type))return buffers.get(type);
  const rate=22050,n=rate*8,buf=ctx.createBuffer(1,n,rate),data=buf.getChannelData(0);
  let seed=type.split('').reduce((a,c)=>((a*33)^c.charCodeAt(0))>>>0,2166136261),slow=0,mid=0,prev=0;
  const noise=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/2147483648-1};
  const events={cloth:[.65,2.1,4.35,6.1],porcelain:[.9,3.25,5.45,7],mechanical:[.5,1.9,3.3,4.7,6.1,7.5],reminder:[1.2,3.8,6.7],room:[1.4,4.2,6.8]}[type]||[];
  let event=0;
  for(let i=0;i<n;i++){
   const t=i/rate,w=noise();slow=.988*slow+.012*w;mid=.82*mid+.18*w;const high=w-prev;prev=w;
   while(event+1<events.length&&t>=events[event+1])event++;
   const d=events.length?t-events[event]:-1;
   let y=0;
   if(type==='air')y=(slow*2.9+mid*.28)*(.67+.24*Math.sin(t*1.1)+.09*Math.sin(t*2.7));
   else if(type==='murmur')y=(slow*2.5+mid*.48)*(.48+.23*Math.sin(t*3.1)+.21*Math.sin(t*4.6+.7));
   else if(type==='cloth'){const e=d>=0&&d<.8?Math.sin(Math.PI*d/.8)*Math.exp(-d*1.5):0;y=(mid*.45+high*.12)*e+(slow*.6);}
   else if(type==='porcelain'){const e=d>=0&&d<.45?Math.exp(-d*14)*(1-Math.exp(-d*160)):0;y=e*(.25*Math.sin(2*Math.PI*746*d)+.13*Math.sin(2*Math.PI*1193*d)+.14*mid);}
   else if(type==='mechanical'){const e=d>=0&&d<.62?Math.exp(-d*7)*(1-Math.exp(-d*100)):0;y=e*(.2*Math.sin(2*Math.PI*86*d)+.18*mid)+slow*.6;}
   else if(type==='reminder'){const e=d>=0&&d<.32?Math.exp(-d*16)*(1-Math.exp(-d*100)):0;y=e*(.20*Math.sin(2*Math.PI*431*d)+.10*Math.sin(2*Math.PI*639*d)+mid*.12);}
   else {const e=d>=0&&d<.75?Math.sin(Math.PI*d/.75):0;y=(slow*2+mid*.2)*(.62+.25*e);}
   data[i]=Math.max(-.75,Math.min(.75,y))*Math.min(1,t/.16,(8-t)/.16);
  }
  buffers.set(type,buf);return buf;
 }
 function makeGroup(){
  const gain=ctx.createGain();gain.gain.value=0;gain.connect(master);
  return {gain,sources:[],nodes:[],layers:[],kind:state.kind,index:state.index};
 }
 function layer(g,type,freq,volume,pan=0,rate=1,offset=null,loop=true){
  const source=ctx.createBufferSource(),f=ctx.createBiquadFilter(),v=ctx.createGain(),p=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain();
  source.buffer=buffer(type);source.loop=loop;source.playbackRate.value=rate;f.type='lowpass';f.frequency.value=freq;f.Q.value=.4;v.gain.value=volume;if(p.pan)p.pan.value=pan;
  source.connect(f);f.connect(v);v.connect(p);p.connect(g.gain);source.start(ctx.currentTime,offset===null?Math.max(0,Math.min(7.7,(g.layers.length*1.39)%8)):offset);
  const item={source,f,v,p};g.sources.push(source);g.nodes.push(f,v,p);g.layers.push(item);return item;
 }
 function tone(g,hz,vol){
  const o=ctx.createOscillator(),v=ctx.createGain();o.type='sine';o.frequency.value=hz;v.gain.value=vol;o.connect(v);v.connect(g.gain);o.start();g.sources.push(o);g.nodes.push(v);return v.gain;
 }
 function dispose(g,fade=.4){
  if(!g||!ctx)return;ramp(g.gain.gain,0,fade);
  for(const s of g.sources){try{s.stop(ctx.currentTime+fade+.03)}catch(_){}}
  setTimeout(()=>{for(const n of [...g.sources,...g.nodes,g.gain])try{n.disconnect()}catch(_){}},Math.ceil((fade+.15)*1000));
 }
 // Les dix ambiances emploient le même souffle et des fragments de matière différents.
 const recipes=[
  [['air',650,.16,-.15,.85],['room',260,.08,.2,.9]],
  [['air',370,.13,-.12,.8],['room',500,.10,.18,.84]],
  [['cloth',1600,.19,-.24,1.12],['air',480,.085,.18,.9]],
  [['porcelain',1800,.13,.26,.92],['cloth',1100,.11,-.25,.84],['room',480,.08,0,.92]],
  [['murmur',500,.14,-.12,.95],['air',350,.11,.14,.8]],
  [['murmur',850,.17,-.28,1.08],['room',680,.10,.28,1.08]],
  [['mechanical',650,.15,-.2,1.06],['room',420,.11,.23,.95]],
  [['cloth',850,.105,-.2,.92],['porcelain',1250,.09,.22,.85],['room',460,.10,0,.88]],
  [['air',1100,.13,-.23,.86],['room',620,.085,.25,.85]],
  [['air',900,.12,-.2,.82],['room',510,.055,.22,.83]]
 ];
 function curve(param,values,duration,elapsed=0){
  if(!param||!ctx)return;const t=ctx.currentTime,e=clamp(elapsed/duration),last=values.length-1,point=e*last,k=Math.floor(point),v=values[k]+(values[Math.min(k+1,last)]-values[k])*(point-k);
  param.cancelScheduledValues(t);param.setValueAtTime(v,t);
  for(let i=k+1;i<=last;i++)param.linearRampToValueAtTime(values[i],t+Math.max(0,duration*i/last-elapsed));
 }
 function activate(){
  if(!enabled||!ctx||ctx.state!=='running')return;
  if(group){dispose(group);group=null}
  const elapsed=Math.max(0,clock()-state.at),g=makeGroup();group=g;
  const kind=state.kind,index=state.index||0;
  if(kind==='chapter'||kind==='bridge'){
   for(const a of recipes[index]||recipes[0])layer(g,...a);
   if(index===4)g.explore=layer(g,'air',700,0,0,1.1);
   if(index===9){const e=Math.max(0,elapsed);curve(g.layers[1].v.gain,[.055,.03,0],14,e);curve(g.layers[0].v.gain,[.12,.075,.035],14,e)}
   ramp(g.gain.gain,kind==='bridge'?.64:1,.55);if(index===4&&state.color)color(true);
  }else if(kind==='logo'||kind==='signature'){
   const duration=state.duration||3.5;
   if(elapsed>=duration)return;
   const a=layer(g,'air',400,0,-.15,.86+index*.018),b=layer(g,'room',950,0,.16,.9),low=tone(g,52+index*.7,0);
   curve(a.v.gain,[0,.09,.21,.17,.07,0],duration,elapsed);curve(a.f.frequency,[240,460,1000,620,370,230],duration,elapsed);
   curve(b.v.gain,[0,.015,.045,.095,.055,0],duration,elapsed);curve(low,[0,.018,.036,.027,.014,0],duration,elapsed);
   ramp(g.gain.gain,1,.075);
  }else if(kind==='reading'){
   layer(g,'air',360,.07,-.12,.8);layer(g,'room',220,.04,.12,.8);ramp(g.gain.gain,1,.55);
  }else if(kind==='wave'){
   const d=2;if(elapsed>=d)return;
   const a=layer(g,'air',430,0,-.8,1.04),b=layer(g,'murmur',390,0,-.7,.91),low=tone(g,61,0);
   curve(a.v.gain,[0,.085,.17,.23,.17,0],d,elapsed);curve(a.f.frequency,[300,620,1600,2200,940,180],d,elapsed);
   curve(b.v.gain,[0,.025,.085,.145,.12,0],d,elapsed);curve(b.f.frequency,[200,360,780,1300,630,150],d,elapsed);
   if(a.p.pan)curve(a.p.pan,[-.8,-.52,-.12,.26,.64,.85],d,elapsed);
   if(b.p.pan)curve(b.p.pan,[-.7,-.5,-.05,.34,.58,.75],d,elapsed);
   curve(low,[0,.014,.026,.034,.022,0],d,elapsed);ramp(g.gain.gain,1,.08);
  }else if(kind==='mental'){
   layer(g,'room',470,.09,0,.86);layer(g,'cloth',1350,0,-.28,1.05);layer(g,'porcelain',1650,0,.26,.95);layer(g,'mechanical',730,0,-.12,1.12);layer(g,'reminder',1050,0,.2,.9);ramp(g.gain.gain,1,.4);mentalMix(true);
  }
 }
 function enter(kind,index=0,extra={}){
  state={kind,index,at:clock(),...extra};
  if(enabled&&ctx?.state==='running')activate();
 }
 function setEnabled(on){
  enabled=!!on;try{localStorage.setItem(key,enabled?'on':'off')}catch(_){}
  if(enabled){unlock();gate()}else{gate();if(group){dispose(group,.2);group=null}}
 }
 function chapter(index,reset=false){
  if(state.kind==='chapter'&&state.index===index){if(reset&&index===4)color(false);return}
  enter('chapter',index);
 }
 function mediaState(on){media=!!on;gate()}
 function voiceState(on){voice=!!on;gate()}
 function cue(kind){
  if(!audible()||!ctx||ctx.state!=='running'||!group||!['chapter','bridge'].includes(state.kind))return;
  const now=clock();if(now-lastCue<.16||(kind==='turn'&&now-state.at<.55))return;lastCue=now;
  const g=makeGroup(),len=kind==='turn'?.33:.18;
  const a=layer(g,'cloth',kind==='turn'?850:1150,0,0,1.3,.74,false);
  g.gain.gain.setValueAtTime(1,ctx.currentTime);curve(a.v.gain,[0,.24,.08,0],len);
  try{a.source.stop(ctx.currentTime+len+.02)}catch(_){}
  setTimeout(()=>{for(const n of [...g.sources,...g.nodes,g.gain])try{n.disconnect()}catch(_){}},Math.ceil((len+.15)*1000));
 }
 function hover(x,y){
  if(state.kind!=='chapter'||state.index!==4||!group?.explore||state.color||!audible())return;
  const now=clock();if(now-lastHover<.09)return;lastHover=now;const l=group.explore;
  ramp(l.v.gain,.105,.23);ramp(l.f.frequency,480+850*clamp(x),.22);if(l.p.pan)ramp(l.p.pan,(clamp(x)-.5)*.65,.24);
 }
 function leaveHover(){if(group?.explore&&!state.color)ramp(group.explore.v.gain,0,.32)}
 function color(on){
  if(state.kind!=='chapter'||state.index!==4)return;state.color=!!on;
  if(!group?.explore)return;
  ramp(group.layers[0].f.frequency,on?1850:500,.75);ramp(group.layers[1].f.frequency,on?1400:350,.75);
  ramp(group.explore.f.frequency,on?2200:700,.75);ramp(group.explore.v.gain,on?.065:0,.75);if(group.explore.p.pan)ramp(group.explore.p.pan,0,.75);
 }
 let lastMental=-Infinity;
 function mentalMix(force=false){
  if(state.kind!=='mental'||!group||group.kind!=='mental')return;
  const now=clock();if(!force&&now-lastMental<.085)return;lastMental=now;
  const p=clamp(state.progress||0),fade=1-clamp(state.fade||0),l=group.layers;
  const levels=[.09-.048*p,.12*smooth((p-.06)/.3),.115*smooth((p-.23)/.33),.09*smooth((p-.43)/.34),.075*smooth((p-.64)/.3)];
  for(let i=0;i<l.length;i++)ramp(l[i].v.gain,levels[i]*fade,.28);
 }
 function mentalOpen(){enter('mental',7,{progress:0,fade:0});lastMental=-Infinity}
 function mentalProgress(p,f){if(state.kind!=='mental')return;state.progress=clamp(p);state.fade=clamp(f);mentalMix()}
 function mentalClose(){enter('silence',7)}
 // Reprendre uniquement après un geste si le navigateur refuse l'autoplay.
 document.addEventListener('pointerdown',unlock,{capture:true,passive:true});
 document.addEventListener('keydown',unlock,true);
 document.addEventListener('visibilitychange',()=>{hidden=document.hidden;gate()});
 return {preference,setEnabled,unlock,chapter,bridge:i=>enter('bridge',i),opening:()=>enter('logo',0,{duration:3.5}),reading:()=>enter('reading',state.index),wave:()=>enter('wave',0),silence:()=>enter('silence',state.index),signature:(i,d=1.9)=>enter('signature',i,{duration:d}),media:mediaState,voice:voiceState,cue,hover,leaveHover,color,mentalOpen,mentalProgress,mentalClose};
})();
