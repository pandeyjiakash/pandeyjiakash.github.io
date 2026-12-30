const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const root=document.documentElement, films=portfolio.projects;
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(v,hi)), mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,t)=>{const k=clamp((t-a)/(b-a));return k*k*(3-2*k)};
const damp=(x,y,d)=>Math.abs(y-x)<.00012 ? y : mix(x,y,d);
const nav=$$('header a').map(link=>link.hash.slice(1)), scenes=$$('.scene');
const jobs=portfolio.jobs, stops=$$('.anchor'), end=stops.length-1;
// Physical scroll stops include every role. Scene coordinates hold on Profile during the flight.
const profileStart=stops.indexOf($('#profile')), profileSpan=jobs.length-1;
const profileScene=nav.indexOf('profile'), serviceScene=nav.indexOf('services');
const state={section:0,index:0,frame:0,goal:0,step:0,stage:0,mx:0,my:0,x:0,y:0,projecting:false,exposure:0,origin:[.50,.48],pos:0,speed:0,time:0,compact:false,paused:false};
const spaceSky=$('.career-scape'),sky=$('#sky'), act=$('#watch'), profile=$('#resume'), player=$('#player'), full=player.querySelector('video');
let screen, raf=0, oldT=0, scrollGoal=0, staticDraws=0, moved=false;
let playing=-1, previewRequest=0, drag=null, ignore=0;
const media=document.createElement('video');
media.playsInline=true;media.muted=true;media.loop=true;media.defaultMuted=true;media.preload='metadata';media.setAttribute('muted','');media.setAttribute('playsinline','');
media.setAttribute('aria-hidden','true');media.disableRemotePlayback=true;
const number=n=>('0'+n).slice(-2), mod=i=>(i%films.length+films.length)%films.length;
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const receiver=$('#receiver'),readout=$('#frequency'),call=$('#call');
function setSignal(open){
 const label=open?'Hide phone number':'Reveal phone number';
 receiver.setAttribute('aria-expanded',String(open));
 receiver.setAttribute('aria-label',label);receiver.title=label;
 call.querySelector('span').textContent=open?portfolio.phone:'';
 if(open)call.href='tel:'+portfolio.phone.replace(/\s/g,'');
 else call.removeAttribute('href');
 readout.hidden=!open;
 $('#receiver-status').textContent=open?'Phone number '+portfolio.phone:'';
}
receiver.onclick=()=>setSignal(readout.hidden);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!readout.hidden){setSignal(false);receiver.focus({preventScroll:true})}
});
const setVisible=(n)=>{
 if(n!==0&&state.projecting){hovering=latched=false;expose(false)}
 if(nav[n]!=='contact'&&!readout.hidden)setSignal(false);
 scenes.forEach((el,i)=>{el.inert=n!==i;el.classList.toggle('is-on',n===i)});
 $$('header a').forEach(a=>{if(a.hash==='#'+nav[n])a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
};
const mouseXY=e=>{if(!reduced.matches){state.mx=2*e.clientX/innerWidth-1;state.my=2*e.clientY/innerHeight-1;wake()}};
document.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')mouseXY(e)},{passive:true});
document.addEventListener('pointerleave',()=>{state.mx=state.my=0;wake()});
// Sample the entry point once. Moving the pointer then steers the highlight,
// without chasing the reveal edge back and forth over the eyes.
const face=$('#face'),profileFace=$('#switchFace');
let hovering=false,latched=false;
function expose(active,event){
 if(active&&state.exposure===0){
   const r=face.getBoundingClientRect();
   state.origin=event&&event.clientX!=null
     ? [.5+(event.clientX-r.left-r.width*.5)/(1.875*r.width),.5-(event.clientY-r.top-r.height*.5)/(1.25*r.width)]
     : [.51,.43];
 }
 face.setAttribute('aria-pressed',String(active));
 state.projecting=active;
 wake()
}
face.onpointerenter=e=>{
 if(e.pointerType==='touch'||e.buttons)return;
 hovering=true;mouseXY(e);expose(true,e)
};
face.onpointerleave=e=>{
 if(e.pointerType==='touch')return;
 hovering=false;state.mx=state.my=0;expose(latched)
};
face.onclick=e=>{
 // A tap or keyboard activation toggles the effect. A mouse can preview
 // it on hover or switch it off while still over the image.
 latched=hovering?false:!state.projecting;
 expose(hovering?!state.projecting:latched,e.detail?e:null)
};
face.onkeydown=e=>{if(e.key==='Escape'){latched=false;expose(false)}};
face.onblur=()=>{if(!hovering&&latched){latched=false;expose(false)}};
window.addEventListener('blur',()=>{hovering=false;expose(latched)});
function setPortrait(button,isPhoto){
 button.setAttribute('aria-pressed',String(isPhoto));
 button.setAttribute('aria-label',isPhoto?'Show hologram of Akash Pandey':'Reveal original photo of Akash Pandey');
}
profileFace.onclick=()=>setPortrait(profileFace,profileFace.getAttribute('aria-pressed')!=='true');
function framePath(i){return 'assets/images/'+films[i].id+'.jpg'}
$('.frames').innerHTML=films.map((p,i)=>'<button aria-label="Select '+p.title+'" title="'+p.title+'"><img src="'+framePath(i)+'" alt="" draggable="false"></button>').join('');
const thumbs=$$('.frames button');
$('#total').textContent='/ '+number(films.length);
function selectFilm(n,init=false){
  state.goal=n;
  const chosen=mod(n);
  if(!init&&chosen===state.index){wake();return}
  state.index=chosen;
  const p=films[chosen];
  $('#number').textContent=number(chosen+1);
  $('#filmName').textContent=p.title;$('#filmDetail').textContent=p.subtitle;
  act.setAttribute('aria-label','Play '+p.title);
  thumbs.forEach((b,j)=>b.setAttribute('aria-pressed',chosen===j));
  if(!init&&!reduced.matches)$('.film-info>div').animate([{opacity:.3,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}],{duration:340,easing:'cubic-bezier(.18,.75,.18,1)'});
  suspend();wake()
}
thumbs.forEach((b,i)=>b.onclick=()=>{let nearest=i-state.index;if(Math.abs(nearest)>films.length/2)nearest-=Math.sign(nearest)*films.length;selectFilm(state.goal+nearest)});
$('.previous').onclick=()=>selectFilm(state.goal-1);
$('.next').onclick=()=>selectFilm(state.goal+1);
const dragArea=$('.drag');
// Clicking a wing advances the reel. Dragging across it still scrubs.
dragArea.addEventListener('click',e=>{
 if(e.target!==dragArea||performance.now()<ignore||moved)return;
 const x=e.clientX-state.width*.5;
 const distance=Math.abs(x)/(state.stripWidth*state.height*.1);
 if(distance<.5||distance>1.28)return;
 selectFilm(state.goal+Math.sign(x))
});
dragArea.addEventListener('pointerdown',e=>{
  if(e.target.closest('.square')||!e.isPrimary||e.button!==0)return;
  drag={x:e.clientX,y:e.clientY,last:e.clientX,t:e.timeStamp,id:e.pointerId,base:state.frame,velocity:0,width:state.stripWidth*state.height*.1};moved=false;
});
dragArea.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const delta=e.clientX-drag.x;
 if(!moved&&Math.abs(delta)<7)return;
 if(!moved&&Math.abs(e.clientY-drag.y)>Math.abs(delta)){drag=null;return}
 if(!moved){dragArea.setPointerCapture(e.pointerId);suspend();moved=true}
 drag.velocity=(e.clientX-drag.last)/Math.max(10,e.timeStamp-drag.t);
 drag.t=e.timeStamp;drag.last=e.clientX;
 state.frame=drag.base-delta/drag.width;
 wake()
});
function release(e){
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag;drag=null;
 if(moved){
   const fling=e.timeStamp-d.t<110?clamp(d.velocity*.29,-.78,.78):0;
   let go=Math.round(state.frame-fling);
   if(go===state.goal&&Math.abs(state.frame-state.goal)>.18)go+=Math.sign(state.frame-state.goal);
   selectFilm(go);
   ignore=performance.now()+280;
 }
 moved=false
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
function suspend(){
  ++previewRequest;playing=-1;media.pause();if(screen)screen.video(-1,null)
}
function playPreview(){
 if(navigator.connection?.saveData||playing===state.index||state.paused||state.flight.held||reduced.matches||state.section!==1||document.hidden||moved||Math.abs(state.frame-state.goal)>.035||Math.abs(state.pos-1)>.26)return;
 const i=state.index, req=++previewRequest;playing=i;
 media.src='assets/video/previews/'+films[i].id+'.mp4';media.muted=true;
 media.play().then(()=>{if(playing===i&&previewRequest===req)screen?.video(i,media)}).catch(()=>{})
}
function playFilm(){
 if(performance.now()<ignore||moved)return;
 const p=films[state.index];suspend();state.paused=true;
 player.querySelector('h3').textContent=p.title;player.querySelector('p').textContent=p.subtitle;
 player.classList.toggle('portrait',p.orientation==='portrait');
 full.setAttribute('aria-label',p.title);
 full.poster=framePath(state.index);
 full.src='assets/video/'+p.id+'.mp4';
 const link=player.querySelector('.direct');link.href=full.src;link.hidden=true;
 player.showModal();
 full.play()?.catch(()=>{if(player.open)link.hidden=false})
}
act.onclick=playFilm;
$('#stages').innerHTML=portfolio.services.groups.map((s,i)=>'<div class="step"><button aria-expanded="false" aria-controls="stage-'+i+'">'+s.title+icon('right')+'</button><p hidden id="stage-'+i+'">'+s.items.join(' · ')+'</p></div>').join('');
function stage(n){
 state.step=n;
 $$('.step').forEach((el,i)=>{el.querySelector('button').setAttribute('aria-expanded',n===i);const row=el.querySelector('p');row.hidden=n!==i;if(n===i&&!reduced.matches)row.animate([{opacity:.25,transform:'translateX(-8px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'})});
 wake()
}
$$('.step button').forEach((b,i)=>b.onclick=()=>stage(i));
$$('[data-step]').forEach((a,i)=>a.onclick=()=>stage(i));
$('#focus').onclick=()=>stage((state.step+1)%3);
const formatDate=t=>t?new Date(t+'-01T12:00:00').toLocaleDateString('en-GB',{month:'short',year:'numeric'}):'Present';
const dates=j=>formatDate(j.start)+' – '+formatDate(j.end);
const rail=$('.years'), stepButtons=$$('.story-controls>.square');
let milestone=-1;
const goTo=i=>{
 const stop=stops[clamp(i,0,end)];
 history.replaceState(null,'','#'+stop.id);
 stop.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'})
};
rail.innerHTML=jobs.map((j,i)=>'<a href="#'+stops[profileStart+i].id+'" aria-label="'+j.organization+', '+formatDate(j.start)+'"><i></i><span>'+formatDate(j.start)+'</span></a>').join('');
stepButtons[0].onclick=()=>goTo(profileStart+milestone-1);
stepButtons[1].onclick=()=>goTo(profileStart+milestone+1);
function showJob(idx,instant){
 if(milestone===idx)return;
 const prev=milestone;milestone=idx;
 const j=jobs[idx], copy=$('.story-copy'), yy=$('.story-year span');
 const shift=idx>prev?1:-1;
 const year=j.start.slice(0,4);
 if(yy.textContent!==year){
   yy.textContent=year;
   if(!instant)yy.animate([{transform:'translateY('+(shift*80)+'%)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:430,easing:'cubic-bezier(.16,.8,.22,1)'});
 }
 copy.innerHTML='<div class="date">'+dates(j)+'</div><h3>'+j.role+'</h3><div class="company"><img alt="" src="assets/logos/'+j.logo+'">'+j.organization+'</div><p>'+j.copy+'</p>';
 if(!instant)copy.animate([{transform:'translateY('+(shift*30)+'px)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:370,easing:'cubic-bezier(.16,.8,.22,1)'});
 [...rail.children].forEach((a,i)=>{if(i===idx)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');a.classList.toggle('visited',i<idx)});
 stepButtons[0].setAttribute('aria-label',idx===0?'Return to work':'Previous role');
 stepButtons[1].setAttribute('aria-label',idx===jobs.length-1?'Go to services':'Next role')
}
$('.jobs').innerHTML=[...jobs].reverse().map(j=>'<div><b>'+j.role+'<small>'+dates(j)+'</small></b><span>'+j.organization+'</span></div>').join('');
$('.education').innerHTML=portfolio.education.map(j=>'<div><b>'+j.qualification+'<small>'+j.start+' – '+j.end+'</small></b><span>'+j.institution+'</span></div>').join('');
$('[data-profile]').onclick=()=>{suspend();state.paused=true;setPortrait($('#switchFace'),false);profile.showModal();$('.sheet').scrollTop=0};
$$('dialog').forEach(d=>{
  d.querySelector('[data-close]').onclick=()=>d.close();
  d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}};
  d.onclose=()=>{if(d===player){full.pause();full.removeAttribute('src');full.removeAttribute('poster');full.load()}state.paused=false;wake()}
});
window.addEventListener('keydown',e=>{
 if(state.paused||state.section===0||e.altKey||e.ctrlKey||e.metaKey)return;
 const by=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;if(!by)return;
 e.preventDefault();
 if(state.section===1)selectFilm(state.goal+by);
 if(state.section===serviceScene)stage((state.step+by+3)%3);
 if(state.section===profileScene)goTo(profileStart+milestone+by)
});
let cuts=[];
const pad=$('.pad');
function locatePad(){
 const r=pad.getBoundingClientRect(),o=$('#opening').getBoundingClientRect();
 const f=face.getBoundingClientRect();
 state.portrait={cx:f.left+f.width*.5,cy:f.top-o.top+f.height*.5,span:f.width*1.25};
 state.flight.header=$('header').offsetHeight;
 state.flight.anchor={x:r.left+r.width*.5,y:r.top-o.top+r.height*.42,size:r.width};
 wake()
}
function seek(p){
 const i=Math.floor(p),target=mix(cuts[i],cuts[Math.min(i+1,end)],p-i);
 scrollGoal=p;
 if(Math.abs(scrollY-target)>.6)window.scrollTo({top:target,behavior:'instant'});
}
const tour=createTour({state,films,jobs,groups:portfolio.services.groups,stops,profileStart,stage,selectFilm,reduced,wake,seek,suspend});
const padObserver=new ResizeObserver(locatePad);
padObserver.observe($('.identity'));
padObserver.observe(pad);padObserver.observe(face);
document.fonts.ready.then(locatePad);
function readScroll(){
 if(state.flight.active||!cuts.length||innerWidth!==layoutWidth||innerHeight!==layoutHeight)return;
 const at=scrollY;
 let k=0;while(k<end-1&&at>=cuts[k+1])k++;
 scrollGoal=k+clamp((at-cuts[k])/Math.max(1,cuts[k+1]-cuts[k]));
 if(Math.abs(scrollGoal-Math.round(scrollGoal))<.013)scrollGoal=Math.round(scrollGoal);
 wake()
}
let layoutWidth=0,layoutHeight=0;
const cinema=$('.cinema');
function resize(){
 const last=cuts[end],previous=scrollGoal;
 cuts=stops.map(el=>el.offsetTop);
 layoutWidth=innerWidth;layoutHeight=innerHeight;
 state.flightScale=flightScale;state.width=cinema.clientWidth;state.height=cinema.clientHeight;
 state.compact=getComputedStyle(root).getPropertyValue('--stacked').trim()==='1';
 const W=10*state.width/state.height;
 state.planetRadius=storyRadius(W,state);
 state.stripWidth=state.compact?Math.min(4.34,W*.725):Math.min(5.86,W*.482);
 state.stripY=state.compact?.32:.18;
 root.style.setProperty('--film-width',state.stripWidth*state.height*.1+'px');
 root.style.setProperty('--film-y',(50-state.stripY*10)+'%');
 locatePad();screen?.resize();
 // Preserve the current stop when the scroll distances change on rotation.
 if(state.flight.active)seek(state.pos);
 else if(last&&last!==cuts[end])seek(Math.round(previous));
 else readScroll()
}
new ResizeObserver(()=>{if(cinema.clientHeight!==state.height||cinema.clientWidth!==state.width)resize()}).observe(cinema);
window.addEventListener('resize',resize,{passive:true});
window.addEventListener('scroll',readScroll,{passive:true});
reduced.addEventListener('change',()=>{suspend();wake()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){suspend();cancelAnimationFrame(raf);raf=0;oldT=0}else wake()});
window.addEventListener('pageshow',()=>{resize();wake()});
function wake(){staticDraws=0;if(!raf&&!document.hidden)raf=requestAnimationFrame(draw)}
function draw(now){
 raf=0;if(document.hidden||state.paused)return;
 const stop=reduced.matches;state.still=stop;
 // Limit continuous animation work on high refresh displays. Keep touch,
 // scrolling and tour controls responsive while the scene is in motion.
 if(!stop&&oldT&&now-oldT<((state.compact&&!state.flight.active&&Math.abs(state.pos-scrollGoal)<.001&&!moved)?31:15)){
   raf=requestAnimationFrame(draw);return
 }
 const elapsed=Math.min(.25,Math.max(.001,(now-(oldT||now-16))/1000));oldT=now;
 const dt=Math.min(.05,elapsed);
 const ease=s=>stop?1:1-Math.exp(-s*dt);
 if(!stop)state.time+=dt;
 const old=state.pos;
 tour.tick(elapsed);
 if(!state.flight.active)state.pos=damp(old,scrollGoal,ease(13));
 state.x=damp(state.x,stop?0:state.mx,ease(6));state.y=damp(state.y,stop?0:state.my,ease(6));
 state.speed=damp(state.speed,clamp((state.pos-old)/dt,-4,4),ease(7));
 state.stage=damp(state.stage,state.step,ease(7.5));
 state.exposure=stop?Number(!!state.projecting):clamp(state.exposure+elapsed*(state.projecting?1/.72:-1/.48));
 if(!moved)state.frame=damp(state.frame,state.goal,ease(9.8));
 state.story=clamp(state.pos-profileStart,0,profileSpan);
 const f=state.pos-state.story,n=clamp(Math.round(f),0,scenes.length-1);
 state.sectionPos=f;
 if(Math.abs(f-profileScene)<.72){showJob(Math.round(state.story),stop||milestone===-1);rail.style.setProperty('--through',state.story/Math.max(1,profileSpan))}
 if(state.section!==n){state.section=n;setVisible(n);if(n!==1)suspend()}
 if(state.section===1)playPreview();
 const progress=state.pos/end;root.style.setProperty('--read',progress);
 spaceSky.style.opacity=1-smooth(.06,.78,Math.abs(f-profileScene));
 spaceSky.style.transform='translateX('+(-1.8*state.story)+'%)';
 const travel=smooth(.04,.93,f);
 sky.style.opacity=1-smooth(.08,.91,f);
 sky.style.transform='translate3d(0,'+(-travel*7)+'%,0)';
 for(let i=0;i<scenes.length;i++){
  const delta=f-i;const fade=1-smooth(.26,.58,Math.abs(delta));
   const el=scenes[i];el.style.opacity=fade;
   el.style.visibility=fade>.002?'visible':'hidden';
   const move=stop?0:Math.sign(delta)*smooth(0,.82,Math.abs(delta));
   el.style.transform='translate3d(0,'+(-move*30)+'%,0)'
 }
 state.flight.pose=flightPose(state);
 screen?.draw(state);
 if(!raf&&(!stop||(state.flight.active&&!state.flight.held)||staticDraws++<2))raf=requestAnimationFrame(draw)
}
function fallback(){
 root.classList.add('no-gpu');
 const outer=$('.f-strip'), elements=films.map((p,i)=>{const node=new Image;node.src=framePath(i);outer.append(node);return node});
 const lens=$('.f-optic'),globe=$('.f-globe'),rocket=$('.f-flight');
 lens.innerHTML=Array.from({length:10},(_,i)=>'<i style="--r:'+(30+i*6)+'%;--ry:'+(i*7)+'deg;--x:0%"></i>').join('');
 outer.append(media);
 return {resize(){},video(i){media.hidden=i<0},draw(s){
  const {x,y,size,roll}=s.flight.pose;
  rocket.style.width=(s.height*.42*size)+'px';
  rocket.style.transform='translate(-50%,-50%) translate('+x*s.height*.1+'px,'+(-y*s.height*.1)+'px) rotate('+(-roll)+'rad)';
  globe.style.opacity=1-smooth(.23,.76,Math.abs(s.sectionPos-profileScene));
  globe.style.transform='translate(-50%,-50%) scale('+s.flightScale+') rotate('+(s.story*64+s.time*3)+'deg)';
  const dist=Math.abs(s.pos-1);
  outer.style.opacity=1-smooth(.32,.79,dist);
  const half=films.length/2;
  elements.forEach((el,i)=>{const k=mod(i-s.frame+half)-half;el.style.visibility=Math.abs(k)>2.2?'hidden':'visible';el.style.transform='translate3d('+(k*106)+'%,0,'+(-Math.abs(k)*250)+'px) rotateY('+(-k*30)+'deg)';el.style.opacity=1-.32*Math.abs(k)});
  lens.style.opacity=smooth(serviceScene-.76,serviceScene-.07,s.sectionPos)*(1-smooth(.2,.78,s.sectionPos-serviceScene)+smooth(.47,1,s.sectionPos-serviceScene));lens.style.transform='translate(-50%,-50%) scale('+(s.section===serviceScene?.8:1)+') rotateY('+(s.stage*17+25+s.x*14)+'deg) rotateZ('+(s.time*9)+'deg)';
 }}
}
const query=new URL(location.href).searchParams;
// Existing bookmarks to individual films, roles and services open their original selection.
const linkedFilm=films.findIndex(p=>p.id===query.get('film')||p.workCategory===query.get('film'));
const linkedStage=portfolio.services.groups.findIndex(p=>p.id===query.get('stage'));
state.frame=Math.max(0,linkedFilm);
selectFilm(state.frame,true);stage(Math.max(0,linkedStage));resize();
const initialStop=stops.findIndex(el=>location.hash==='#'+el.id);
if(initialStop>0)seek(initialStop);
state.pos=scrollGoal;setVisible(0);
if(query.get('show')==='education')window.addEventListener('load',()=>{
 $('[data-profile]').click();$('.sheet').scrollTop=$('.sheet').scrollHeight;
},{once:true});
import('./space.js?v=stardust1').then(m=>m.createSpace({state,films,framePath,wake})).catch(err=>{console.warn('Using composited film preview',err);return fallback()}).then(s=>{screen=s;resize();if(playing>=0&&media.readyState>1)s.video(playing,media);wake()});
