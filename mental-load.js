/* Expérience autonome : aucune modification des fonctions du récit. */
(()=>{
 'use strict';
 const groups=[
 ['Vérifier le contenu du réfrigérateur','Prévoir les repas de la semaine','Faire la liste des courses','Penser aux dates de péremption','Faire les courses','Ranger les provisions','Préparer les repas','Anticiper les repas du lendemain','Trouver de nouvelles idées de recettes','Penser à décongeler les aliments','Nettoyer la cuisine','Vider le lave-vaisselle'],
 ['Remarquer que le sol est sale','Passer l’aspirateur','Nettoyer la salle de bain','Changer les draps','Vérifier les produits ménagers','Racheter du papier toilette','Sortir les poubelles','Trier le linge','Lancer une machine','Étendre le linge','Plier les vêtements','Ranger le linge','Penser à laver les serviettes','Prévoir les réparations','Contacter un réparateur'],
 ['Prendre les rendez-vous médicaux','Se souvenir des rendez-vous','Vérifier les échéances','Payer les factures','Gérer les documents administratifs','Organiser les vacances','Prévoir les déplacements','Anticiper les dépenses','Coordonner les emplois du temps','Rappeler les choses à faire','Vérifier que les tâches ont été réalisées','Réorganiser le planning en cas d’imprévu'],
 ['Se souvenir des anniversaires','Trouver les cadeaux','Organiser les repas de famille','Répondre aux invitations','Préparer la venue des invités','Prendre des nouvelles des proches','Organiser les fêtes','Anticiper les besoins des autres','Prendre en compte les préférences de chacun','Penser aux engagements à venir']
 ];
 // Interleave categories, rotate order between rows; no category headings.
 const tasks=[];for(let i=0;i<Math.max(...groups.map(g=>g.length));i++){for(let j=0;j<groups.length;j++){const g=groups[(j+i)%groups.length];if(g[i])tasks.push(g[i]);}}
 const dialog=document.createElement('dialog');dialog.id='mental-load';dialog.setAttribute('aria-labelledby','ml-title');
 dialog.innerHTML=`<img class="ml-photo" alt=""><div class="ml-shade" aria-hidden="true"></div><div class="ml-header"><p class="ml-label" id="ml-label">08 / 10 · Vivre ensemble · La charge mentale</p><button class="ml-close" type="button" aria-label="Fermer et revenir au récit" title="Fermer">×</button></div><div class="ml-scroll" tabindex="0" role="region" aria-label="Expérience de la charge mentale"><section class="ml-intro"><h2 id="ml-title" tabindex="-1">Et si vous deviez penser à tout ?</h2><p>Faire les courses, préparer les repas, prendre les rendez-vous… Derrière chaque tâche du quotidien, il y a aussi tout ce qu’il faut anticiper, organiser et ne pas oublier.</p><div class="ml-nav"><button type="button" class="ml-forward" data-ml-start>Découvrir son quotidien →</button></div></section><div class="ml-experience" hidden><section class="ml-trail" aria-label="Les responsabilités du quotidien"><div class="ml-stage"><div class="ml-scroll-hint"><span>Faites défiler pour découvrir les tâches.</span><span>Dans le quotidien de Lina et Noé.</span></div><div class="ml-grid" role="list" aria-label="Tâches visibles et invisibles"></div></div></section><section class="ml-outro" aria-label="Conclusion"><p class="ml-line">Faire.</p><p class="ml-line">Penser à faire.</p><p class="ml-line">Penser à ce qu’il faudra encore faire.</p><p>La charge mentale ne réside pas uniquement dans le nombre de tâches réalisées, mais aussi dans la responsabilité de les anticiper, de les organiser et de s’assurer qu’elles seront faites.</p><div class="ml-nav"><button class="ml-back" type="button" data-ml-return>← Revenir au récit</button></div></section></div></div>`;
 document.body.append(dialog);
 const q=s=>dialog.querySelector(s),scroll=q('.ml-scroll'),intro=q('.ml-intro'),experience=q('.ml-experience'),trail=q('.ml-trail'),grid=q('.ml-grid'),outro=q('.ml-outro');
 const app=document.getElementById('app'),main=document.getElementById('main');
 let trigger=null,savedScroll=0,wasInert=false,frame=0,started=false,columns=0,arrived=false,closing=false,closeTimer=0,range=1,travel=[];
 const reduced=()=>document.body.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches;

 // Reuse the current photograph and computed crop, filter, scale and overlay.
 function matchBackground(){
  const photo=document.getElementById('photo'),shade=app.querySelector('.shade'),dest=q('.ml-photo'),veil=q('.ml-shade');
  if(photo){const s=getComputedStyle(photo);dest.src=photo.currentSrc||photo.src;for(const k of ['objectFit','objectPosition','filter','transform','transformOrigin'])dest.style[k]=s[k];}
  if(shade)veil.style.background=getComputedStyle(shade).background;
 }
 function build(){
  const count=Number(getComputedStyle(trail).getPropertyValue('--ml-cols'))||4;
  if(columns!==count||!grid.children.length){columns=count;grid.replaceChildren();
   const tones=['paper','black','gray','paper','black','yellow','paper','gray','black','paper','gray'];
   const holders=Array.from({length:count},(_,i)=>{const column=document.createElement('div');column.className='ml-column';column.setAttribute('role','presentation');column.style.setProperty('--ml-index',i);grid.append(column);return column;});
   tasks.forEach((task,i)=>{const card=document.createElement('div');card.className='ml-card';card.setAttribute('role','listitem');card.dataset.tone=tones[(i+Math.floor(i/count))%tones.length];card.dataset.type=i%7===2?'large':i%5===3?'quiet':'regular';card.textContent=task;holders[i%count].append(card);});
  }
  measure();
 }
 function measure(){
  const still=reduced();dialog.classList.toggle('ml-still',still);
  const viewport=scroll.clientHeight;
  dialog.style.setProperty('--ml-viewport',viewport+'px');
  if(still){trail.style.height='auto';range=1;travel=[];return;}
  const height=grid.clientHeight;
  travel=Array.from(grid.children,col=>Math.max(0,col.scrollHeight-height));
  // Give every card time to cross the viewport; alternating columns move in genuinely opposite directions.
  range=Math.max(viewport,Math.max(0,...travel))*1.18+viewport*.20;
  trail.style.height=Math.ceil(viewport+range)+'px';
 }
 function paint(){
  frame=0;if(!dialog.open||!started||closing)return;
  const still=reduced();if(dialog.classList.contains('ml-still')!==still)measure();
  const y=scroll.scrollTop,progress=Math.max(0,Math.min(1,y/range));
  Array.from(grid.children).forEach((col,i)=>{const t=travel[i]||0;const delta=still?0:(i%2===0?-t*progress:-t*(1-progress));col.style.setProperty('--ml-drift',delta+'px');});
  // Dissolve only after all columns have reached their opposite end.
  const fraction=Math.max(0,Math.min(1,(y-range)/(scroll.clientHeight*.65)));
  grid.style.opacity=still?'1':String(1-fraction);
  const soundProgress=still?Math.max(0,Math.min(1,y/Math.max(1,trail.scrollHeight-scroll.clientHeight))):progress;
  const soundFade=still?Math.max(0,Math.min(1,(scroll.getBoundingClientRect().bottom-outro.getBoundingClientRect().top)/Math.max(1,scroll.clientHeight))):fraction;
  window.SoundDesign?.mentalProgress(soundProgress,soundFade);
  if(!arrived&&outro.getBoundingClientRect().top<scroll.getBoundingClientRect().top+scroll.clientHeight*.62){arrived=true;if(!still)outro.classList.add('ml-arrive');}
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(paint);}
 function open(button){if(dialog.open)return;closing=false;dialog.classList.remove('ml-closing','ml-card-enter','ml-entering');matchBackground();trigger=button;savedScroll=main.scrollTop;wasInert=app.inert;started=false;arrived=false;columns=0;grid.replaceChildren();grid.style.opacity='1';outro.classList.remove('ml-arrive');intro.hidden=false;experience.hidden=true;dialog.classList.toggle('ml-still',reduced());dialog.showModal();window.SoundDesign?.mentalOpen();app.inert=true;dialog.classList.add('ml-entering');scroll.scrollTop=0;q('#ml-title').focus({preventScroll:true});}
 function start(){if(started||closing)return;started=true;dialog.classList.remove('ml-entering');intro.hidden=true;experience.hidden=false;build();scroll.scrollTop=0;paint();dialog.classList.add('ml-card-enter');scroll.focus({preventScroll:true});}
 function close(){if(!dialog.open||closing)return;window.SoundDesign?.mentalClose();if(reduced()){dialog.close();return;}closing=true;dialog.classList.add('ml-closing');closeTimer=setTimeout(()=>{if(dialog.open)dialog.close()},330);}
 function restore(){window.SoundDesign?.chapter(7);clearTimeout(closeTimer);closing=false;dialog.classList.remove('ml-closing','ml-entering','ml-card-enter');if(frame)cancelAnimationFrame(frame);frame=0;started=false;app.inert=wasInert;main.scrollTop=savedScroll;if(trigger?.isConnected)trigger.focus({preventScroll:true});main.scrollTop=savedScroll;trigger=null;}
 // Capture the new CTA only; existing delegated click handlers never receive it.
 document.addEventListener('click',e=>{const b=e.target.closest('[data-mental-open]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();open(b);},true);
 dialog.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.matches('[data-ml-start]'))start();else if(b.matches('.ml-close,[data-ml-return]'))close();e.stopPropagation();});
 dialog.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='ArrowLeft'||e.key==='ArrowRight')e.preventDefault();if(e.key==='Escape'){e.preventDefault();close();}});
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});dialog.addEventListener('close',restore);
 scroll.addEventListener('scroll',schedule,{passive:true});
 window.addEventListener('resize',()=>{if(!dialog.open||!started||closing)return;matchBackground();build();schedule();},{passive:true});
})();
