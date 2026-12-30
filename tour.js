// Each stop uses the same native scroll positions, films and service controls as a manual visit.
function createTour({state,films,jobs,groups,stops,profileStart,stage,selectFilm,reduced,wake,seek,suspend}){
  const doc=document.documentElement;
  const bar=document.querySelector('.flight-bar'),clock=bar.querySelector('.flight-clock span');
  const launch=document.getElementById('launch'),hold=document.getElementById('hold');
  const status=document.getElementById('tour-status');
  const land=document.getElementById('land'),skip=document.getElementById('skip-leg');
  const last=stops.length-1;
  const sections=[
    [{stop:0,hold:.54,travel:0}],
    films.map((film,i)=>({stop:1,hold:i===0?3.35:3.10,travel:i===0?1.28:0,film:i})),
    jobs.map((job,i)=>({stop:profileStart+i,hold:i===jobs.length-1?6.85:5.45,travel:i===0?1.51:1.38})),
    groups.map((group,i)=>({stop:last-1,hold:3.95,travel:i===0?1.48:0,stage:i})),
    [{stop:last,hold:1.05,travel:1.58}]
  ];
  const path=sections.flatMap((rows,chapter)=>rows.map(row=>({...row,chapter})));
  const ease=f=>f*f*f*(f*(f*6-15)+10);
  const duration=row=>row.hold+row.travel;
  const ship=state.flight={active:false,held:false,launch:0,hover:0,anchor:{x:0,y:0,size:1}};
  let step=0,elapsed=0,origin=0,activation=0,travel=0,remaining=0;
  let prevTime='',prevStop=-1,hover=false;
  const activity=()=>{hover=launch.matches(':hover,:focus-visible');wake()};
  for(const type of ['pointerenter','pointerleave','focus','blur'])launch.addEventListener(type,activity);
  function timer(){
    const seconds=Math.max(0,Math.ceil(remaining-elapsed));
    const time=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    if(time!==prevTime){clock.textContent=time;prevTime=time}
  }
  function remember(i){
    if(prevStop===i)return;
    const id='#'+stops[i].id;
    if(location.hash!==id)history.replaceState(null,'',id);
    prevStop=i;
  }
  function enter(i,skipping=false){
    step=i;elapsed=0;origin=state.pos;
    const row=path[step];
    travel=skipping?.88:row.travel;
    remaining=path.slice(i).reduce((t,k)=>t+duration(k),0)+travel-row.travel;
    if(row.film!=null)selectFilm(row.film);
    if(row.stage!=null)stage(row.stage);
    const next=['work','profile','services','contact'][row.chapter];
    skip.hidden=!next;
    if(next){
      skip.setAttribute('aria-label','Skip to '+next);skip.title='Skip to '+next;
    }
    timer();
  }
  function position(p){
    state.pos=p;seek(p);
    if(Number.isInteger(p))remember(p);
  }
  function setHeld(value){
    ship.held=value;
    const label=value?'Resume tour':'Pause tour';
    hold.title=label;hold.setAttribute('aria-label',label);
    hold.querySelector('use').setAttribute('href',value?'#play':'#pause');
    status.textContent=value?'Tour paused':(step===0?'Tour starting':'Tour resumed');
    if(value)suspend();
    wake();
  }
  function finish(done=false){
    if(!ship.active)return;
    const nearest=done?last:Math.round(state.pos);
    ship.active=false;ship.held=false;ship.launch=0;
    const returnFocus=bar.contains(document.activeElement);
    bar.hidden=true;doc.classList.remove('touring');
    // Exit on a complete, readable view even when interrupted during a transition.
    position(nearest);state.speed=0;
    if(returnFocus){
      const link=document.querySelector('header a[href="#'+(nearest>=profileStart&&nearest<last-1?'profile':stops[nearest].id)+'"]');
      link?.focus({preventScroll:true});
    }
    status.textContent=done?'Tour complete. Contact Akash.':'Tour ended';
    wake();
  }
  function start(){
    if(ship.active||state.paused)return;
    prevStop=-1;activation=0;
    ship.active=true;ship.launch=0;
    doc.classList.add('touring');bar.hidden=false;
    position(0);
    state.goal=state.frame=0;selectFilm(0,true);
    enter(0);setHeld(false);
    hold.focus({preventScroll:true});
  }
  function toggle(){
    if(!ship.active)return;
    if(!ship.held&&elapsed<travel){elapsed=travel;position(path[step].stop)}
    setHeld(!ship.held);
  }
  function advance(){
    const next=path.findIndex(row=>row.chapter>path[step].chapter);
    if(next<0)return;
    if(ship.held)setHeld(false);
    enter(next,true);
    if(skip.hidden)hold.focus({preventScroll:true});
  }
  launch.onclick=start;hold.onclick=toggle;skip.onclick=advance;land.onclick=()=>finish();
  const manual=()=>finish();
  // Gesture and keyboard intent cancel the tour, programmatic scroll events do not.
  for(const type of ['wheel','touchmove','popstate','hashchange'])window.addEventListener(type,manual,{passive:true,capture:true});
  const outside=e=>{
    if(!ship.active||bar.contains(e.target)||launch.contains(e.target))return;
    if(e.target.closest('button,a,.drag'))finish();
  };
  document.addEventListener('pointerdown',e=>{
    // Only end early for the drag surface. A header link must stay in place
    // between pointerdown and click even when closing the mobile controls.
    if(e.target.closest('.drag'))outside(e);
  },true);
  document.addEventListener('click',outside,true);
  document.addEventListener('keydown',e=>{
    if(!ship.active||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='Escape'){finish();e.preventDefault();return}
    if(e.key===' '&&!e.target.closest('button,a')){e.preventDefault();toggle();return}
    if(['PageUp','PageDown','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))finish();
  },true);
  function tick(dt){
    ship.hover+=(Number(hover)-ship.hover)*(reduced.matches?1:1-Math.exp(-9*dt));
    if(!ship.active||ship.held)return;
    activation+=dt;
    ship.launch=reduced.matches?1:Math.min(1,activation/1.52);
    elapsed+=dt;
    const row=path[step];
    if(elapsed>=travel+row.hold){
      if(step===path.length-1){finish(true);return}
      enter(step+1);
      return;
    }
    const progress=travel?Math.min(1,elapsed/travel):1;
    const p=progress===1?row.stop:reduced.matches?origin:origin+(row.stop-origin)*ease(progress);
    position(p);
    timer();
  }
  return {tick,finish};
}
