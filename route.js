// One scale for the fly-by, its path around each planet and the projection.
const flightScale=.8;
function storyRadius(W,s){
  return flightScale*(s.compact?Math.min(W*.22,s.height<610?.89:1.10):Math.min(W*.144,1.98));
}
// One flight path, driven by the page position during both the guided tour
// and free scrolling. Coordinates describe the projected ten-unit-high frustum.
function flightPose(s){
  const {sin,cos,min,abs,PI}=Math;
  const W=10*s.width/s.height,sm=s.compact;
  const {anchor,hover,launch,active}=s.flight;
  const t=s.sectionPos,clock=s.time;
  const mix=(a,b,k)=>a+(b-a)*k;
  const ease=x=>{x=Math.max(0,min(1,x));return x*x*(3-2*x)};
  const speed=s.still?0:min(1,abs(s.speed)*.37);
  const drift=sin(clock*1.42),bank=sin(clock*.81);
  const over=s.still?0:hover;
  const ignition=active&&t<1&&!s.still?ease(launch/.39)*(1-ease(t/.79)):0;
  // In each pose the first two values locate the ship on screen, then size,
  // viewing angle, yaw, bank, and the trailing direction of the two engines.
  const pad=[
    (anchor.x/s.width-.5)*W+ignition*min(.68,.12*W),
    (.5-anchor.y/s.height)*10+.027*sin(clock*2.9)+.09*over+.13*ignition,
    anchor.size*1.83/s.height*(1+.085*over+.12*ignition),
    .96-.21*over-.13*ignition+.04*sin(clock*1.72),.13,
    -.28+.059*sin(clock*1.56)-.15*over-.89*ignition,-.16
  ];
  // Follow the changing frames across the free space above the film.
  const film=s.frame*2*PI/portfolio.projects.length;
  const filmY=sm?(W>6.3?2.52:2.49):3.24;
  const work=[
    W*((sm?0:.191)+(sm?.225:.082)*sin(film-.9)+.009*bank),
    filmY+.067*cos(film*2)+.04*drift,sm?min(.196,W*.0415):min(.31,W*.018),
    .77+.095*drift,.05+.12*bank,-.50-.32*cos(film-.9)-.08*drift,
    .27*sin(film-.9)
  ];
  // Arrive in the chase view just as the first planet appears.
  const r=s.planetRadius;
  const k=s.story,phase=sin(k*PI),turn=phase*(.85+.15*cos(k*2*PI));
  const story=[
    W*(sm?.086:.212)+r*(-.34+.47*turn)+.074*s.x,
    (sm?(s.height<610?1.64:1.87):.60)-r*(sm?.93:1)+.04*sin(clock*1.64)+.26*abs(phase)+.06*s.y,
    (sm?min(.365,W*.078):min(.785,W*.051))*(1-.16*speed),
    .35+.027*sin(clock*.8)+.04*s.y+.13*speed,-.04+.14*turn+.02*sin(clock)+s.x*.035,
    .085+.045*sin(clock*.74)-turn*.52-s.x*.083,turn
  ];
  // The three lens positions swing the ship along an arc below its glass.
  const theta=s.stage*.79+.053*bank;
  const lens=[
    W*(sm?-.286+.099*sin(theta):.141+.182*sin(theta)),
    sm?2.56-.92*sin(theta)+drift*.06:-1.35-.84*sin(theta*1.58)+drift*.07,
    sm?min(.227,W*.05):min(.40,W*.023),.74+.14*bank,.05,-.11-.64*cos(theta)+.074*drift,.13*bank
  ];
  // Finish in the opening of the rotating contact portal.
  const landing=[
    W*(sm?.141:.293)+.07*bank,(sm?1.85:0)+.084*drift,
    sm?min(.255,W*.051):min(.51,W*.028),.59+.04*bank,-.19+.065*drift,-.06+.08*bank,.17*bank
  ];
  const legs=[pad,work,story,lens,landing];
  const i=Math.max(0,min(3,Math.floor(t))),u=ease(t-i);
  const [x,y,scale,pitch,yaw,roll,turnJet]=legs[i].map((a,j)=>mix(a,legs[i+1][j],u));
  const bend=sin(PI*u);
  const offsetX=[.213,sm?-.09:.045,sm?.14:.045,sm?-.075:.035][i];
  const offsetY=[sm?-1.34:-1.13,sm?-.54:-.63,sm?.36:1.72,sm?.64:-.53][i];
  const twist=[-.6,.65,-.83,.58][i];
  const size=scale*flightScale*(1+.14*bend);
  const side=Math.max(0,W*.5-size*2.6);
  const ceiling=5-(s.flight.header||0)*10/s.height-size*1.75;
  return {x:Math.max(-side,min(side,x+W*bend*offsetX)),y:Math.max(-4.76+size*2.2,min(ceiling,y+bend*offsetY)),size,
    pitch:pitch+.12*bend,yaw:yaw+.09*bend,roll:roll+twist*bend,
    turn:turnJet+twist*bend*.37,boost:Math.min(1,.08+speed+.23*over*(1-ease(t))+.6*ignition),
    trail:mix(.69,1,ease(t-1))-.24*ease(t-2)+.43*speed};
}
