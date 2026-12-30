import {wormhole} from './wormhole.js?v=stardust1';
import {portrait} from './hologram.js?v=stardust1';
import {voyage} from './voyage.js?v=stardust1';
import * as T from './assets/three.module.min.js';
const {sin,cos,PI,sqrt,abs,pow,min,max}=Math, tau=PI*2;
const clamp=(x,a=0,b=1)=>max(a,min(x,b)),mix=(a,b,f)=>a+(b-a)*f;
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
let seed=0x71072;
function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
const group=parent=>{const o=new T.Group();parent.add(o);return o};
const mesh=(p,g,m)=>{const o=new T.Mesh(g,m);p.add(o);return o};
const color=(rgb,o=1)=>new T.MeshBasicMaterial({color:rgb,transparent:o!==1,opacity:o,depthWrite:o===1,side:T.DoubleSide});
const metal=(rgb=0x253943,roughness=.32,metalness=.69)=>new T.MeshStandardMaterial({color:rgb,metalness,roughness,side:T.DoubleSide});
const ice=0x03f1ff;
function tube(p,r,tint,radius=.015,z=0){
 const ring=mesh(p,new T.TorusGeometry(r,radius,8,112),tint);ring.position.z=z;return ring
}
function barrel(p,r,d,tint,z=0){
 const surface=mesh(p,new T.CylinderGeometry(r,r,d,112,1,true),tint);surface.rotation.x=PI/2;surface.position.z=z;return surface
}
function rim(p,outer,inner,z,tint){const o=mesh(p,new T.RingGeometry(inner,outer,112),tint);o.position.z=z;return o}
function knurl(p,r,z,n,size,mat,ratio=1){
 const teeth=new T.InstancedMesh(new T.BoxGeometry(...size),mat,n),obj=new T.Object3D();
 for(let i=0;i<n;i++){const a=i*tau/n;obj.position.set(r*cos(a),r*sin(a),z);obj.rotation.z=a;obj.scale.x=i%5?1:ratio;obj.updateMatrix();teeth.setMatrixAt(i,obj.matrix)}
 p.add(teeth)
}
function lensAssembly(scene) {
 const root=group(scene);
 const body=metal(0x192326,.29,.72), mid=metal(0x45616d,.32,.62),steel=metal(0x88a1a9,.28,.78),ebony=metal(0x101e22,.42,.45);
 const ink=color(0x071821),bright=color(0xaeffff),accent=color(ice),faint=color(0x188291);
 const layers=[], active=[];
 function part(i,outer,inner,depth){
   const piece=group(root),b=depth/2;
   layers.push(piece);
   barrel(piece,outer,depth,i===2?mid:body);
   barrel(piece,inner,depth,ebony);
   rim(piece,outer,inner,b,body);rim(piece,outer,inner,-b,ebony);
   tube(piece,outer-.008,steel,.019,b);tube(piece,outer-.008,mid,.02,-b);
   tube(piece,inner,mid,.017,b);
   if(i%2===0){
    knurl(piece,outer+.005,0,132,[.046,.04,depth*.79],body);
    tube(piece,outer+.014,accent,.014,b*.74);
    tube(piece,outer+.01,ebony,.012,-b*.75)
   }
   for(let k=0;k<3;k++)tube(piece,inner+.045+k*.033,ink,.011,b+.004);
   const glow=color(ice);tube(piece,inner+.045,glow,.024,b+.018);
   active.push(glow);
   if(i===0||i===2||i===4){
    const face=mesh(piece,new T.CircleGeometry(inner-.01,112),new T.ShaderMaterial({
     side:T.DoubleSide,transparent:true,depthWrite:false,
     uniforms:{u:{value:0},n:{value:i}},
     vertexShader:'varying vec2 v; void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:`varying vec2 v;uniform float u,n;
       void main(){
        float r=length(v);float a=atan(v.y,v.x);
        float rim=pow(r,8.);
        float b=pow(max(0.,1.-abs(r-.91)),52.)*(.52+.48*cos(a*2.-u));
        float glint=pow(max(0.,1.-abs(r-.65)),24.)*pow(max(0.,cos(a+u*.25-2.4+n*.3)),6.);
        float crest=pow(max(0.,1.-abs(v.x+.9*v.y+.45+.21*sin(u))),9.)*pow(r,2.);
        vec3 rgb=vec3(.005,.057,.085)+vec3(.005,.29,.41)*rim+vec3(.24,.9,1.)*(glint*.9+crest*.51+b*.7);
        gl_FragColor=vec4(rgb,.25+rim*.65+clamp(glint+crest+b,0.,.6));
       }`
    }));face.position.z=b-.02;face.renderOrder=4+i;
   }
   return piece
 }
 const rear=part(0,1.29,1.01,.26);
 const stop=part(1,1.46,1.24,.12);
 const midBody=part(2,1.55,1.23,.46);
 const hood=part(3,1.62,1.4,.14);
 const front=part(4,1.77,1.28,.33);
 knurl(front,1.648,.175,120,[.072,.014,.01],bright,1.9);
 tube(front,1.712,ink,.012,.18);tube(front,1.46,mid,.01,.17);tube(front,1.41,steel,.008,.17);
 tube(stop,1.42,accent,.013,.078);
 knurl(midBody,1.475,.245,80,[.048,.014,.02],accent,2);
 knurl(rear,1.2,.14,40,[.106,.02,.01],steel,1.45);
 const glass=mesh(stop,new T.CircleGeometry(1.24,112),new T.ShaderMaterial({
  uniforms:{t:{value:0},open:{value:.28}},side:T.DoubleSide,
  vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform float t,open;
  void main(){
    float a=atan(v.y,v.x)+t*.17;float r=length(v);
    float b=6.2831853/9.;
    float blades=mod(a+acos(clamp(open/max(.002,r),0.,1.)),b)/b;
    float aa=mod(a+b*.5,b)-b*.5;
    float iris=smoothstep(open-.01,open+.01,r*cos(aa));
    float light=pow(max(0.,cos(a*2.-t*.35)),5.);
    vec3 panel=mix(vec3(.015,.04,.064),vec3(.2,.38,.4),blades*.8)*(.2+.8*light+.17*r);
    panel*=smoothstep(.0,.026,blades);
    vec3 center=vec3(.0,.012,.024)+vec3(.07,.92,1.)*pow(max(0.,1.-r/open),6.);
    gl_FragColor=vec4(mix(center,panel,iris)+vec3(.0,.78,.86)*pow(1.-abs(r*cos(aa)-open),75.),1.);
  }`
 }));
 glass.position.z=.02;
 return function(s,W){
  const f=s.sectionPos,enter=smooth(2.23,2.98,f),exit=smooth(3.08,3.88,f);
  root.visible=enter>.002&&exit<.999;
  if(!root.visible)return;
  const small=s.compact;
  const scale=(small?min(W*.165,.58):min(W*.091,1.23))*mix(.49,1,enter)*(1+exit*.47);
  root.scale.setScalar(s.flightScale*scale);
  root.position.set(mix(W*.59,small?0:W*.232,enter)+W*.34*exit,small?2.4:-.06,0);
  root.rotation.set(.19+.055*sin(s.time*.59)+s.y*.11,-.77+(.65-enter*.65)+.13*s.x+.115*sin(s.time*.42)+exit*.58,-.32+.075*sin(s.time*.41)+.31*(1-enter));
  const focus=4-s.stage*2;
  layers.forEach((o,i)=>{
    const k=i-2;
    o.position.z=k*(.68+(1-enter)*.6+exit*.72+.043*sin(s.time*1.08))+.46*Math.tanh((i-focus)*1.4);
    o.rotation.z=(i%2?-1:1)*s.time*.07+i*.2+.32*s.stage+.55*exit;
    active[i].color.set(0x06717c).lerp(new T.Color(0x60ffff),max(0,1-abs(focus-i)*.94));
    for(const c of o.children)if(c.material?.uniforms?.u)c.material.uniforms.u.value=s.time*.54+s.x*.82
  });
  glass.material.uniforms.open.value=.23+.135*s.stage+exit*.36+.055*sin(s.time*1.39);
  glass.material.uniforms.t.value=s.time+2*s.stage;
 }
}
function ribbon(scene,films,paths,wake){
 const loom=group(scene),rafters=[],loader=new T.TextureLoader();
 let movieTex=null,playing=-1;
 // All frames sample the same curve, even part way through a drag.
 // Keep the active film flat at its native aspect ratio. Beyond either
 // gate the perforations recede and the emulsion curls into the orbit.
 const vert=`uniform float x0,frame,arc,stride;
 varying vec2 v;
 varying float tail;
 void main(){
   v=uv;
   float reel=x0+position.x;
   float side=sign(reel);
   tail=max(0.,abs(reel)-.5);
   float bend=1.-exp(-tail*1.56);
   float z=-stride*tail*(.59+.22*tail);
   float x=side*stride*(min(abs(reel),.5)+.55*bend+.11*tail);
   float y=frame*(position.y/(1.+.42*tail+.14*tail*tail)+side*(.19*bend+.062*tail))+arc*x;
   vec2 projected=vec2(x,y)*(1.-z*.1);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(projected,z,1.);
 }`;
 const frag=`varying vec2 v;
 varying float tail;
 uniform sampler2D poster; uniform sampler2D clip;
 uniform float gain,mixv,clock,opacity;
 void main(){
  float y=v.y;
  float d=min(y,1.-y);
  float edge=1.-smoothstep(.0,.004,min(d,min(v.x,1.-v.x)));
  vec2 uv=vec2((v.x-.012)/.976,(y-.081)/.838);
  vec3 c;
  if(d<.081||v.x<.012||v.x>.988){
    vec2 f=vec2(abs(fract(v.x*26.)-.5),abs(d-.04));
    float perforation=(1.-smoothstep(.245,.275,f.x))*(1.-smoothstep(.014,.018,f.y));
    vec3 rail=mix(vec3(.035,.085,.095),vec3(.005,.22,.26),gain);
    c=mix(rail,vec3(.001,.011,.027),perforation);
    float ridge=1.-smoothstep(.0005,.0035,abs(d-.079));
    c+=vec3(.05,.72,.8)*ridge*.69;
  }else{
    c=texture2D(poster,uv).rgb;
    if(mixv>.0)c=mix(c,texture2D(clip,uv).rgb,mixv);
    float tone=dot(c,vec3(.21,.72,.07));
    c=mix(c*.25+tone*vec3(.04,.35,.46),c,gain);
    c+=vec3(.0,.052,.073)*(1.-gain);
  }
  float beam=pow(max(0.,1.-abs(fract(clock*.09+v.x*.165)-.5)*2.),11.);
  c+=vec3(.05,.89,1.)*(edge*(.43+.46*gain)+beam*.44*step(d,.067));
  float fall=1.-smoothstep(.48,2.22,tail);
  gl_FragColor=vec4(c,opacity*fall*(1.-.24*smoothstep(.0,.8,tail)));
 }`;
 const plane=new T.PlaneGeometry(1,1,38,1);
 films.forEach((p,i)=>{
   const poster=loader.load(paths(i),wake);
   poster.minFilter=T.LinearMipmapLinearFilter;poster.anisotropy=4;
   const uniforms={poster:{value:poster},clip:{value:poster}};
   for(const name of ['gain','mixv','clock','opacity','x0','frame','arc','stride'])uniforms[name]={value:0};
   const mat=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:false,uniforms});
   const o=mesh(loom,plane,mat);
   o.frustumCulled=false;o.userData.index=i;
   rafters.push(o)
 });
 function video(i,videoElement){
   playing=i;
   if(i>=0&&!movieTex){
    movieTex=new T.VideoTexture(videoElement);movieTex.minFilter=T.LinearFilter;
   }
   for(const r of rafters){
     const u=r.material.uniforms;
     u.clip.value=i===r.userData.index?movieTex:u.poster.value;u.mixv.value=0
   }
 }
 function draw(s,W) {
  const f=s.pos,p=smooth(.08,.96,f),q=smooth(1.05,1.82,f);
  loom.visible=p>0&&q<1;
  if(!loom.visible)return;
  const stride=s.stripWidth;
  const width=stride*(1+.22*(1-p)+.2*q),height=width*.655;
  const entry=1-p;
  loom.position.set(W*(entry*.61-q*.62),s.stripY-entry*4.32+q*3.42,-1.04*entry+q*4.2);
  loom.rotation.set(.03*s.y-.55*entry,.035*s.x+(entry-q)*.42,.55*entry-.48*q-.006*s.x);
  const progress=s.frame+1.65*entry+q*1.52;
  for(const r of rafters){
    const u=r.material.uniforms,i=r.userData.index;
    const n=films.length, delta=((i-progress+n*.5)%n+n)%n-n*.5;
    r.visible=abs(delta)<3.22;
    if(!r.visible)continue;
    const selected=1-smooth(.17,1.1,abs(delta));
    u.gain.value=selected;
    u.opacity.value=smooth(0,.46,p)*(1-smooth(.44,1,q));
    u.x0.value=delta;u.clock.value=s.time+delta*1.83;
    u.frame.value=height;u.stride.value=width;
    u.arc.value=entry*.26+q*.19;
    u.mixv.value=i===playing?min(1,u.mixv.value+.12):0;
    r.renderOrder=40-Math.round(abs(delta)*10);

  }
 }
 return {video,draw}
}
function lightPath(scene){
 const geo=new T.PlaneGeometry(1,1,200,1);
 const uniforms={uT:{value:0},phase:{value:0},flow:{value:0},size:{value:new T.Vector2()},lean:{value:new T.Vector2()},cut:{value:1}};
 const fx=new T.ShaderMaterial({uniforms,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
 vertexShader:`uniform float uT,phase,flow;
 uniform vec2 size,lean;
 varying vec2 v;
 void main(){
  v=uv;
  float t=uv.x;
  float w=size.x;
  float side=uv.y-.5;
  float toFilm=smoothstep(.0,.89,phase);
  float away=smoothstep(1.02,1.95,phase);
  float near=1.-smoothstep(.25,.86,phase);
  float x=(t*1.7-.87)*w;
  float sway=sin(t*5.5-.48+uT*.31);
  float y=-3.18+.45*sway-.57*cos(7.7*t+.21*uT)+side*.9;
  // Keep the light trail below the launch target when it passes under the name.
  y+=.32*lean.y-.92*(1.-smoothstep(.0,.75,phase))*(1.-smoothstep(.3,.58,t));
  float z=-2.+.85*cos(t*8.+uT*.3);
  float target=sin(phase*3.141593);
  y+=target*(4.36+1.41*sin(t*7.));
  y+=toFilm*.34;
  y+=away*.51;
  y+=.13*flow*sin(7.*t);
  x+=lean.x*.27;
  z+=sin(t*10.-2.*phase)*target*2.1;
  if(phase>1.55){
   float arc=smoothstep(1.55,2.,phase);
   float a=(t*1.2-.65)*6.283185+.12*uT+.2*lean.x;
   float r=2.76+side*.74+.18*sin(2.*a+.37*uT);
   float end=smoothstep(2.15,3.,phase);
   float dx=mix(.235*w,.33*w,end);
   float xx=dx+r*cos(a)*1.36*(1.+end*.49);
   float yy=-.1+sin(a)*r*(1.+end*.51)+cos(a)*1.16;
   if(size.y>.5){xx=cos(a)*r*1.22;yy=2.33+sin(a)*r*.55-end*4.3;}
   x=mix(x,xx,arc);y=mix(y,yy,arc);z=mix(z,-3.2+cos(a)*2.35,arc);
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,z,1.);
 }`,
 fragmentShader:`varying vec2 v;uniform float uT,phase,flow,cut;
 void main(){
  float d=abs(v.y-.5);
  float running=fract(v.x*1.3-uT*.155-.33*phase);
  float a=smoothstep(.1,.52,phase)*(1.-smoothstep(.54,.97,phase))+smoothstep(1.06,1.42,phase)*(1.-smoothstep(1.49,1.95,phase));
  float k=.045+.113*a;
  float f=abs(d-k);
  float leds=pow(max(0.,1.-abs(running-.5)*2.),6.);
  float trace=.92*exp(-f*300.)+.34*exp(-f*72.)+.078*exp(-f*12.);
  float flank=.36*exp(-abs(d-k*1.72)*230.);
  float ticks=smoothstep(.52,.62,fract(85.*v.x-uT*.37))*step(d,k)*step(k-.041,d);
  float mask=smoothstep(.02,.12,v.x)*(1.-smoothstep(.85,.97,v.x));
  float sheen=(trace+flank)*(.77+1.3*leds+.38*a)+.44*ticks*a+.072*leds*exp(-d*3.7);
  vec3 sp=mix(vec3(.0,.54,.77),vec3(.57,1.,1.),min(1.,sheen));
  gl_FragColor=vec4(sp,sheen*mask*cut);
 }`});
 const band=mesh(scene,geo,fx);band.frustumCulled=false;band.renderOrder=-4;
 return function(s,W){
  const t=s.sectionPos,u=uniforms;
  u.uT.value=s.time;u.phase.value=t-smooth(1.67,2.31,t);u.flow.value=s.speed;u.size.value.set(W,s.compact?1:0);u.lean.value.set(s.x,s.y);
  // Close the ribbon behind the film strip and pick it up again around the lens.
  const leaveFilm=1-smooth(1.16,1.79,t);
  const filmGain=mix(.54,1,smooth(.01,.36,t))*(1-smooth(.6,.93,t)*.84+smooth(1.05,1.42,t)*.81);
  const lensGain=smooth(2.27,2.77,t)*(.32+smooth(3.1,3.94,t)*.54);
  u.cut.value=leaveFilm*filmGain*(1-smooth(.45,.88,t)*(1-smooth(1.1,1.5,t)))+lensGain;
 }
}
function specks(scene){
 const pts=[];
 for(let i=0;i<2400;i++)pts.push(rnd()-.5,rnd()-.5,rnd(),rnd());
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pts,4));
 const pos=geometry.attributes.position,xyz=[],phase=[];
 for(let i=0;i<pos.count;i++){xyz.push(pos.getX(i),pos.getY(i),pos.getZ(i));phase.push(pos.getW(i))}
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geometry.setAttribute('rand',new T.Float32BufferAttribute(phase,1));
 const uniforms={u:{value:0},span:{value:0},progress:{value:0},power:{value:0},offset:{value:new T.Vector2()},strength:{value:1}};
 const m=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute float rand;uniform float u,span,progress,power,strength;uniform vec2 offset;
   varying float amount;
   void main(){
    vec3 p=position;
    float z=fract(position.z+progress*.23+u*.006);
    p.x=p.x*span*2.+.42*sin(u*.28+rand*7.)+offset.x*z*.72;
    p.y=position.y*17.+z*1.2+sin(rand*11.+u*.43)*.31-offset.y*z*.48;
    p.z=-10.+16.*z;
    float exposure=pow(max(0.,.25+.75*sin(rand*49.+u*.75)),2.);
    float drift=(1.-smoothstep(.925,1.,z))*smoothstep(0.,.11,z);
    amount=drift*(.12+.87*exposure)*strength;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=(.85+z*1.6+rand*1.16)*(1.+.4*power);
   }`,
  fragmentShader:'varying float amount;void main(){float m=1.-smoothstep(.22,.51,length(gl_PointCoord-.5));gl_FragColor=vec4(.38,.92,1.,m*amount);}'
 });
 const o=new T.Points(geometry,m);scene.add(o);o.frustumCulled=false;o.renderOrder=-5;
 return (s,W)=>{
   uniforms.span.value=W;uniforms.u.value=s.time;uniforms.progress.value=s.pos;
   uniforms.offset.value.set(s.x,s.y);uniforms.power.value=abs(s.speed);
   uniforms.strength.value=.8*(.38+.17*abs(s.speed)+mix(.22,.14,smooth(0,1,s.pos)))
 }
}
function portal(scene){
 const node=group(scene);
 const metalA=metal(0x182a32,.21,.78),white=color(0xb5ffff),blue=color(0x08bacc);
 for(let i=0;i<6;i++){
  const a=new T.TorusGeometry(3+i*.18,i%2?.014:.047,8,150,tau*(i===0?.93:.53+i*.052));
  const o=mesh(node,a,i===0?white:i%2?blue:metalA);o.rotation.z=i*1.49;o.position.z=-i*.19
 }
 knurl(node,3.45,-.6,124,[.085,.013,.02],color(0x80faff),3.5);
 const bits=new T.InstancedMesh(new T.BoxGeometry(1,1,1),metal(0x2b5662,.27,.77),600),pin=new T.Object3D();
 for(let i=0;i<600;i++){
   const a=rnd()*tau,r=3.28+.4*rnd()+rnd()**6*1.05;
   pin.position.set(r*cos(a),r*sin(a),-rnd()*1.48);pin.rotation.set(rnd(),rnd(),a);const size=.02+rnd()**3*.24;
   pin.scale.set(size,size,size);pin.updateMatrix();bits.setMatrixAt(i,pin.matrix)
 }
 node.add(bits);
 return (s,W)=>{
   const q=smooth(3.13,4,s.sectionPos);
   node.visible=q>0;if(!node.visible)return;
   const factor=s.compact?min(W*.085,.465):min(W*.050,1.08);
   node.position.set(W*(s.compact?.15:.31)+(1-q)*3,s.compact?1.96:0,-4.9*(1-q)-.6);
   node.scale.setScalar(factor*(.16+q*.84));
   node.rotation.set(-.21+.13*s.y,.33-.12*s.x+.62*(1-q),-.85+s.time*.105);
   node.children[0].rotation.z=-s.time*.16;node.children[3].rotation.z=s.time*.27
 }
}
export function createSpace({state,films,framePath,wake}){
 const canvas=document.querySelector('#world');
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance',stencil:false});
 const stage=new T.Scene(),camera=new T.PerspectiveCamera(53.130102,1,.1,90);
 camera.position.z=10;
 stage.add(new T.HemisphereLight(0xeaffff,0x143141,1.75));
 function light(x,y,z,c,intensity){
   const l=new T.DirectionalLight(c,intensity);l.position.set(x,y,z);stage.add(l)
 }
 light(-3,5,8,0xd4f5ff,3.5);light(-3,-4,-2,0x00ddff,3);light(3,3,-1,0x17deff,6.5);
 // A second, depth-isolated pass on the same canvas keeps the entire craft
 // visible even as other meshes fly directly through the camera.
 const foreground=new T.Scene();
 for(const lamp of stage.children)if(lamp.isLight)foreground.add(lamp.clone());
 const craftCamera=camera.clone();
 renderer.autoClear=false;
 const horizon=wormhole(stage),cines=ribbon(stage,films,framePath,wake),dots=portrait(stage,wake),beam=lightPath(stage),snow=specks(stage),rings=portal(stage),optic=lensAssembly(stage),career=voyage(stage,foreground);
 let width;
 function resize(){
  const W=state.width,H=state.height;
  const ratio=min(devicePixelRatio||1,2,Math.sqrt(4200000/(W*H)),4096/W,2600/H);
  if(canvas.width!==Math.floor(W*ratio)||canvas.height!==Math.floor(H*ratio)){
   renderer.setPixelRatio(ratio);renderer.setSize(W,H,false)
  }
  camera.aspect=craftCamera.aspect=W/H;camera.updateProjectionMatrix();craftCamera.updateProjectionMatrix();width=10*W/H;
 }
 function draw(s){
   horizon(s,width);snow(s,width);beam(s,width);dots(s,width,canvas.height);cines.draw(s,width);optic(s,width);career(s,width);rings(s,width);
   renderer.clear();
   renderer.render(stage,camera);
   renderer.clearDepth();
   // Move the projection centre, not the ship geometry. Its proportions
   // are independent of the viewport aspect ratio and distance from centre.
   const {x,y}=s.flight.pose;
   craftCamera.projectionMatrix.elements[8]=-2*x/width;
   craftCamera.projectionMatrix.elements[9]=-y/5;
   craftCamera.projectionMatrixInverse.copy(craftCamera.projectionMatrix).invert();
   renderer.render(foreground,craftCamera)
 }
 const root=document.documentElement;
 root.classList.add('world-ready');
 canvas.addEventListener('webglcontextlost',()=>root.classList.remove('world-ready'));
 canvas.addEventListener('webglcontextrestored',()=>{root.classList.add('world-ready');resize();wake()});
 resize();return {resize,draw,video:cines.video}
}
