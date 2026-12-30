import * as T from './assets/three.module.min.js';
import {RoundedBoxGeometry} from './assets/RoundedBoxGeometry.js';
const {sin,cos,PI,abs,min,max,pow}=Math;
const clamp=x=>max(0,min(1,x)),smooth=(a,b,x)=>{let f=clamp((x-a)/(b-a));return f*f*(3-2*f)};
const add=(p,o)=>{p.add(o);return o};
const group=p=>add(p,new T.Group());
const mesh=(p,g,m)=>add(p,new T.Mesh(g,m));
const solid=(color,metalness=.42,roughness=.41)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide,flatShading:true});
const lit=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
const tau=2*PI;
let seed=55;
const random=()=>{seed=seed*16807%2147483647;return seed/2147483647};
const surface=`
varying vec3 axis,wPos,faceN;
uniform float t,idx;
uniform vec3 sun,shade,sky,sand;
float hash(vec3 p){
 p=fract(p*.1031);
 p+=dot(p,p.yxz+33.33);
 return fract((p.x+p.y)*p.z);
}
float noise(vec3 p){
 vec3 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),
 mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),f.x),f.y),f.z);
}
float fbm(vec3 p){
 float c=0.;float a=.51;
 for(int i=0;i<6;i++){
 c+=a*noise(p);
 p=p.yzx*2.13+vec3(4.3,2.6,1.8);a*=.494;
 }
 return c;
}

// Graphical mapping of the sphere in local (rotating) surface coordinates.
// A derivative-scaled threshold prevents the fine lines aliasing at distance.
float wire(float x,float width){
 float f=abs(fract(x+.5)-.5);
 float px=max(.0001,fwidth(x));
 return (1.-smoothstep(.012,.012+px*width,f))*(1.-smoothstep(.42,1.5,px));
}
float seam(float x,float width){
 return exp(-abs(x)*width);
}
void main(){
 vec3 N=normalize(faceN),V=normalize(cameraPosition-wPos),L=normalize(sun);
 vec3 p=normalize(axis);
 float mu=clamp(dot(V,N),0.,1.);
 float light=clamp(.42+dot(N,L)*.68,0.,1.);
 float rim=1.-mu;
 float lng=atan(p.z,p.x)*.15915494+.5;
 float lat=asin(clamp(p.y,-1.,1.))*.31830989+.5;
 vec2 uv=vec2(lng,lat);
 float q=fbm(p*3.3+idx*2.33);
 float r=fbm(p*10.+q*1.42);
 float signal=fbm(p*2.8+idx*.6+t*.014);
 float line=wire(16.*lng,.69)+wire(9.*lat,.68);
 float panel=wire(48.*lng,.58)+wire(27.*lat,.58);
 float wash=.5+.5*cos((p.y+.15*p.x)*3.4-t*.8);
 float w=0.,f=0.,hint=0.;
 float h=(q-.5)*.22+(r-.5)*.041;
 float band=seam(fract(lat-.084*t+.07*q)-.5,43.);
 vec2 cells=uv*vec2(224.,126.);
 float dt=length(fract(cells)-.5);
 float pix=(1.-smoothstep(.13,.31,dt))*(1.-smoothstep(.68,1.65,fwidth(cells.x)));
 float blink=step(.958,hash(vec3(floor(cells),idx)))*(.45+.55*sin(q*51.+t*2.2));
 if(idx<.5){
   // Isolines that resemble a recorded waveform.
   float lat0=lat+h*(1.4+.51*sin(19.*lng+t*.19));
   w=wire(lat0*46.,.76)*(.3+.47*wash);
   f=wire(lat0*11.5,.96)*.75+seam(lat0-.54,95.)*.65;
   hint=smoothstep(.42,.7,q)*(.13+pix*.53);
 }else if(idx<1.5){
   // A topographic world.
   float land=.82*q+.18*r;
   float levels=land*18.5;
   w=wire(levels,.82);
   f=wire(levels/4.,1.12)*.62;
   hint=.08*floor(land*5.)+.6*pix*smoothstep(.5,.65,r);
 }else if(idx<2.5){
   // Broken latitude bands and a second, offset meridian lattice.
   float scan=lat+.019*sin(13.*lng+signal*4.)+h*.27;
   w=wire(scan*70.,.89)*(.19+.73*smoothstep(.26,.75,r));
   f=wire(scan*17.5,.95)*.64+wire(lng*48.,.9)*step(.85,fract(17.5*scan))*1.36;
   hint=.18*step(.53,r)+.36*pix;
 }else{
   // Radiant crosslinked clusters and short arcs.
   float region=q*.81+.19*r;
   float shelf=smoothstep(.46,.51,region);
   w=wire(region*14.,.65)*.36;
   f=wire((region-.46)*3.,1.2)*.86+wire((region-.49)*3.,.65)*.34;
   hint=shelf*(.17+1.09*pix+.77*blink);
 }
 float scan=wire(lat*145.+t*.61,.74);
 float spark=(.19+.8*blink)*pix;
 float core=.042+hint*.64+line*.27+panel*.075+spark*.64+w*.63+f*.69;
 float shine=(.13+core)*band+.11*scan+.75*seam(lat-.5,270.)+.17*wire(lng*4.,1.);
 float bloom=pow(rim,2.37)*.42+pow(rim,8.)*.92;
 float intensity=core*(.42+.57*light+.21*wash)+shine*.44+bloom;
 vec3 ink=vec3(.001,.009,.016)+shade*(.29+.65*light)+sky*intensity;
 ink+=sand*(pow(rim,10.)*.9+pow(max(0.,intensity-.51),2.)*.66);
 ink+=sky*(.046+.065*wash)*signal;
 gl_FragColor=vec4(ink,.94);
}`;
const vertex=`varying vec3 axis,wPos,faceN;
void main(){
 vec4 world=modelMatrix*vec4(position,1.);
 wPos=world.xyz;axis=position;
 faceN=normalize(mat3(modelMatrix)*normal);
 gl_Position=projectionMatrix*viewMatrix*world;
}`;
const v = a=>new T.Vector3(...a);
function planets(scene){
 const map=[
  [[.002,.034,.053],[.81,1.,1.],[.022,.858,1.],[-.85,.65,-.19]],
  [[.002,.042,.046],[.6,1.,.98],[.01,1.,.84],[.79,.66,-.16]],
  [[.0,.02,.073],[.61,.92,1.],[.067,.59,1.],[-.96,.37,-.25]],
  [[.002,.042,.059],[.69,1.,1.],[.07,.95,1.],[.39,.92,-.32]]
 ];
 const sphere=new T.SphereGeometry(1,100,74);
 return map.map(([shade,sand,sky,sun],i)=>{
  const planet=group(scene);
  const uniforms={idx:{value:i},t:{value:0},shade:{value:v(shade)},sand:{value:v(sand)},sky:{value:v(sky)},sun:{value:v(sun)}};
  const earth=mesh(planet,sphere,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:surface}));
  earth.rotation.z=[.34,-.24,.48,-.1][i];
  const atmosphere=mesh(planet,sphere,new T.ShaderMaterial({side:T.BackSide,uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,vertexShader:vertex,
   fragmentShader:`uniform vec3 sky,sun;varying vec3 wPos,faceN;
   void main(){vec3 n=normalize(faceN),V=normalize(cameraPosition-wPos);
    float d=dot(n,V);
    float f=abs(sqrt(max(0.,1.-d*d))*1.33-1.);
    float bloom=exp(-f*25.)*.5+exp(-f*120.)*.67+exp(-f*9.)*.13;
    float sunward=.56+.48*max(.0,dot(n,normalize(sun)));
    gl_FragColor=vec4(sky,sunward*bloom*(1.-smoothstep(.22,.33,f)));}`}));
  atmosphere.scale.setScalar(1.33);atmosphere.renderOrder=1;
  {
   const orbit=(outer,tilt,slant,seed)=>{
    const ring=mesh(planet,new T.RingGeometry(1.07,outer,244,6),new T.ShaderMaterial({
     uniforms:{...uniforms,extent:{value:outer},id:{value:seed}},vertexShader:vertex,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
     fragmentShader:`
      varying vec3 axis;uniform vec3 sky;uniform float t,idx,extent,id;
      float stroke(float x,float px){
       float d=abs(x)/max(.001,fwidth(x));
       return exp(-d*d/(px*px))+.18*exp(-d*.38);
      }
      void main(){
        float r=length(axis.xy);
        float u=atan(axis.y,axis.x)/6.283185+.5;
        float x=(r-1.07)/(extent-1.07);
        float pulse=pow(max(0.,cos(18.84955*u-1.81*t+id)),18.);
        float pieces=step(.14,fract(u*5.+.055*t+idx));
        float teeth=step(.5,fract(u*110.+.25*t));
        float tick=step(.73,x)*step(x,.83)*teeth;
        float inner=stroke(x-.11,.56)*.42*pieces+stroke(x-.15,.55)*.28;
        float mid=stroke(x-.62,.88)*(.65+pulse*.9)+stroke(x-.684,.56)*.49+stroke(x-.59,.52)*.61*pieces;
        float outer=stroke(x-.87,.57)*.79+stroke(x-.92,.88)*.28*pieces;
        float glow=exp(-abs(x-.62)*14.)*(.18+pulse*.54);
        float power=(inner+mid+outer+tick*.54+glow)*(.53+.49*pulse);
        gl_FragColor=vec4(mix(sky,vec3(.89,1.,1.),.46*pulse),power*(id>.5?.49:1.));}`}));
    ring.rotation.order='ZXY';ring.rotation.z=slant;ring.rotation.x=tilt;ring.renderOrder=2;
    return ring;
   };
   orbit([1.98,1.54,1.94,1.65][i],[1.39,1.17,1.41,1.34][i],[.24,-.55,-.55,.39][i],0);
   if(i===1||i===3)orbit(i===3?1.94:1.49,1.29,i===3?-.43:.94,1);
  }
  const moon=mesh(planet,new T.SphereGeometry(.11,32,20),new T.ShaderMaterial({uniforms,vertexShader:vertex,
    fragmentShader:`uniform vec3 sky,sun;varying vec3 faceN,wPos;
     void main(){vec3 n=normalize(faceN);float m=max(0.,dot(n,normalize(sun)));float f=pow(max(0.,1.-dot(n,normalize(cameraPosition-wPos))),4.);
     gl_FragColor=vec4(vec3(.001,.017,.027)+sky*(m*.24+f*.89)+m*.035,1.);}`}));
  return {planet,earth,moon,uniforms};
 });
}
function flare(plane,r,c,a=1){
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 uniforms:{tint:{value:v(c)},power:{value:a}},
 vertexShader:'varying vec2 q;void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 q;uniform vec3 tint;uniform float power;void main(){float k=length(q);float shine=exp(-k*16.)+exp(-k*6.)*.38;gl_FragColor=vec4(tint,power*shine*(1.-smoothstep(.38,.5,k)));}'});
 const o=mesh(plane,new T.PlaneGeometry(r,r),m);o.renderOrder=8;return o;
}

// The exhaust ribbons are attached to the two nozzles, in ship-local coordinates.
// Bending increases on each bank so acceleration reads clearly at phone size.
function stream(nac,side){
 const trail=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  uniforms:{turn:{value:0},speed:{value:0},time:{value:0},side:{value:side}},
  vertexShader:`uniform float turn,speed,time,side;
  varying vec2 v;
  void main(){
    v=uv;float u=uv.y;
    float z=u*(3.85+speed*1.38);
    float dx=turn*z*z*.096+z*z*.046*sin(time*.61)+side*z*.025;
    vec3 pos=vec3(dx+(uv.x-.5)*(.58+.26*u),.026+.034*z*z,z+.972);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
   }`,
  fragmentShader:`varying vec2 v;uniform float speed,time;
   void main(){
    float x=abs(v.x-.5),u=v.y;
    float crest=exp(-x*62.)*1.25+exp(-abs(x-.104)*96.)*.71;
    float haze=.6*exp(-x*6.)+.31*exp(-x*15.);
    float pulse=.77+.23*cos(u*50.-time*12.);
    float fade=pow(1.-u,1.7);
    vec3 c=mix(vec3(0.,.78,.98),vec3(.65,1.,1.),crest*.66);
    gl_FragColor=vec4(c,fade*(haze+crest*pulse+speed*.20)*1.47);
   }`});
 const o=mesh(nac,new T.PlaneGeometry(1,1,1,40),trail);
 o.renderOrder=7;o.frustumCulled=false;
 return trail.uniforms
}
function floorGrid(scene){
 const uniforms={trip:{value:0},time:{value:0},height:{value:.53},power:{value:0},compact:{value:0},aspect:{value:1},center:{value:.70}};
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy*2.,.9998,1.);}`,
 fragmentShader:`uniform float trip,time,height,power,compact,aspect,center;
 varying vec2 v;
 float grid(float t){
   float px=max(.0001,fwidth(t));
   float d=abs(fract(t+.5)-.5)/px;
   return (exp(-d*1.78)+.09*exp(-d*.43))*(1.-smoothstep(.07,.46,px));
 }
 void main(){
   float x=(v.x-center)*aspect;
   float y=height-v.y;
   float horizon=exp(-abs(y)*94.)*.17+.047*exp(-abs(y)*20.);
   float h=max(.018,y);
   float lon=x/h;
   float z=.495/h;
   float g=grid(lon*.76)*.27+grid(z+time*.22+trip*3.)*.37;
   float visor=(exp(-abs(abs(lon)-.69)*130.)+.090*exp(-abs(abs(lon)-.69)*18.))*.62;
   float veil=smoothstep(.0,.058,y)*(1.-smoothstep(.13,.46,y))*(1.-smoothstep(.12,.38,y)*compact);
   float light=exp(-x*x*1.35)*(.35+.65*smoothstep(.26,.54,v.x));
   float strength=(horizon+(g+visor)*veil+.065*exp(-abs(y)*12.))*light*power;
   gl_FragColor=vec4(.02,.72,.96,strength);
 }`});
 const o=mesh(scene,new T.PlaneGeometry(),material);o.renderOrder=-4;o.frustumCulled=false;
 return uniforms;
}

function shuttle(scene){
 const body=group(scene),heavy=solid(0x0e222d,.78),black=solid(0x02080b,.75),steel=solid(0x145060,.68),ceramic=solid(0x0d1b23,.82),teal=solid(0x00aab7,.66);
 const cold=lit(0x00efff),white=lit(0xd3ffff),tips=lit(0xaaffff);
 const piece=(p,shape,mat,x=0,y=0,z=0)=>{const o=mesh(p,shape,mat);o.position.set(x,y,z);return o};
 const box=(p,sz,m,x,y,z,r=.025)=>piece(p,new RoundedBoxGeometry(...sz,1,r),m,x,y,z);
 function bodywork(p,strips,mat){
  const coords=[],faces=[];
  for(const [z,w,h,bot] of strips){const i=coords.length/3;
    for(const [x,y] of [[-w,bot],[-w,bot+.12*h],[-w*.64,bot+h],[w*.64,bot+h],[w,bot+.12*h],[w,bot]])coords.push(x,y,z);
    if(i>0)for(let k=0;k<6;k++){const j=(k+1)%6;faces.push(i+k,i+j,i-6+k,i+j,i-6+j,i-6+k)}
  }
  const k=coords.length/3-6;for(let j=1;j<5;j++)faces.push(k,k+j,k+j+1,0,j+1,j);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.setIndex(faces);geo.computeVertexNormals();
  return mesh(p,geo,mat)
 }
 bodywork(body,[[-1.74,.092,.05,.02],[-.93,.25,.22,-.06],[.26,.45,.35,-.18],[.77,.39,.32,-.14],[.92,.27,.21,-.1]],heavy);
 bodywork(body,[[-1.73,.098,.05,.04],[-.86,.24,.18,.04],[.28,.33,.21,.017],[.64,.26,.15,.09]],ceramic);
 bodywork(body,[[-1.16,.04,.03,.125],[-.63,.19,.17,.193],[-.35,.2,.23,.198],[.08,.16,.19,.214],[.29,.1,.03,.223]],black);
 const vents=[];
 for(let s of [-1,1]){
   const wing=group(body);wing.scale.x=s;
   const skin=(points,depth,tone,h=0)=>{
     const shape=new T.Shape();points.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
     const o=mesh(wing,new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),tone);o.rotation.x=-PI/2;o.position.y=h;return o
   };
   skin([[.21,-.98],[1.97,.78],[2.11,1.27],[1.33,1.07],[.68,.49],[.25,.79]],.092,heavy,-.064);
   skin([[.34,-.76],[1.91,.82],[2.04,1.15],[1.28,.9],[.45,.21]],.039,ceramic,.03);
   skin([[.87,.07],[1.06,.17],[1.97,1.04],[1.61,.94]],.028,teal,.076);
   skin([[.32,-.65],[1.95,.83],[1.99,.94],[.39,-.37]],.016,steel,.074);
   skin([[1.34,.972],[2.03,1.19],[2.06,1.24],[1.36,1.034]],.033,cold,.005);
   skin([[.37,.19],[1.21,.91],[1.13,.91],[.38,.36]],.029,black,.035);
   skin([[.30,-.74],[1.96,.80],[1.963,.87],[.30,-.68]],.021,cold,.088);
   skin([[.92,.27],[1.55,.88],[1.45,.84],[.87,.28]],.013,white,.106);
   skin([[.285,-.41],[.414,.47],[.39,.49],[.254,-.39]],.014,cold,.13);
   const nac=group(wing);nac.position.set(.64,-.02,.13);
   bodywork(nac,[[-.95,.05,.085,.023],[-.29,.173,.27,-.093],[.25,.222,.4,-.15],[.77,.2,.36,-.14]],steel);
   bodywork(nac,[[-.86,.05,.034,.07],[-.19,.132,.13,.108],[.26,.174,.11,.189],[.63,.13,.09,.163]],ceramic);
   const tail=box(nac,[.048,.55,.35],heavy,.145,.415,.32,.018);tail.rotation.x=.54;tail.rotation.z=-.38;
   const tip=box(nac,[.053,.058,.35],cold,.238,.63,.446);tip.rotation.copy(tail.rotation);
   box(nac,[.37,.32,.137],black,0,.017,.811,.051);
   box(nac,[.293,.186,.07],cold,0,.022,.903,.038);
   box(nac,[.225,.097,.081],white,0,.022,.915,.039);
   box(wing,[.1,.04,.12],tips,2.03,.044,1.18);
   for(let i=0;i<5;i++)box(nac,[.23,.025,.026],black,0,.283-i*.008,.28+i*.067,.006);
   const glow=flare(nac,1.52,[.02,.76,1.],2.7);glow.position.set(0,.021,.985);
   const streak=flare(nac,1.57,[.055,.81,1.],1.74);streak.scale.set(1.5,.049,1.);streak.position.copy(glow.position);
   const flame=mesh(nac,new T.ConeGeometry(.102,1,14,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 q;void main(){gl_FragColor=vec4(.018,.75,1.,pow(max(0.,1.-q.y),2.8)*.59);}' }));
   flame.rotation.x=PI/2;flame.renderOrder=7;vents.push({flame,glow,jet:stream(nac,s)});
 }
 box(body,[.49,.19,.098],black,0,.014,.963);
 box(body,[.36,.034,.03],cold,0,.052,1.02);
 for(let i=0;i<5;i++)box(body,[.27,.03,.018],steel,0,.24,.36+.052*i);
 const fine=new T.LineBasicMaterial({color:0x14f4ff,transparent:true,opacity:.65,depthWrite:false,blending:T.AdditiveBlending});
 body.traverse(o=>{
  if(!o.isMesh||![ceramic,heavy,teal,steel].includes(o.material)||o.geometry.type==='RoundedBoxGeometry')return;
  const edges=new T.LineSegments(new T.EdgesGeometry(o.geometry,36),fine);
  edges.renderOrder=6;edges.scale.setScalar(1.006);o.add(edges)
 });
 return {body,vents}
}
// Far from the planets the craft reads as a folded, illuminated delta.
// Share the same camera and bank as the close-up, but use a single exhaust.
function scout(foreground){
 const hull=group(foreground),skin=solid(0x0c3944,.52,.28),glass=solid(0x07303f,.81,.21);
 const rim=lit(0x4aeaf6),ice=lit(0xc4ffff),kevlar=solid(0x04141e,.51,.48);
 const face=(mat,...v)=>{
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(v.flat(),3));geo.computeVertexNormals();
  return mesh(hull,geo,mat);
 };
 const nose=[0,.06,-1.97],spine=[0,.38,.46],keel=[0,-.15,.73];
 for(const sign of [-1,1]){
  const wing=[2.02*sign,-.06,1.25],aft=[.45*sign,.06,.69],root=[.29*sign,.18,.79];
  face(skin,nose,wing,aft);
  face(glass,nose,aft,spine);
  face(kevlar,spine,aft,keel);
  face(rim,nose,wing,[1.75*sign,-.035,1.10]);
  face(rim,wing,[1.68*sign,-.012,1.11],[1.66*sign,.001,1.04]);
  face(ice,nose,[.06*sign,.303,-.14],spine);
  face(skin,root,keel,spine);
 }
 const port=mesh(hull,new T.BoxGeometry(.49,.135,.145),ice);
 port.position.set(0,.08,.80);
 const core=flare(hull,1.08,[.04,.84,1.],1.95);
 core.position.set(0,.085,.92);
 const jet=new T.ShaderMaterial({
  uniforms:{bank:{value:0},thrust:{value:0}},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:`varying vec2 v;uniform float bank,thrust;
    void main(){
     v=uv;float t=uv.y;
     float z=t*(1.55+thrust*2.1);
     vec3 p=vec3((uv.x-.5)*(.65-.32*t)+.085*z*z*bank,.07+.022*z*z,.86+z);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
  fragmentShader:`varying vec2 v;
    void main(){
     float d=abs(v.x-.5);
     float trail=exp(-d*18.)+.19*exp(-d*4.);
     gl_FragColor=vec4(.08,.84,1.,trail*pow(1.-v.y,1.55));
    }`
 });
 const tail=mesh(hull,new T.PlaneGeometry(1,1,1,20),jet);tail.frustumCulled=false;tail.renderOrder=7;
 return {hull,jet,core}
}
function warp(scene){
 const coords=[],seed=[];
 for(let i=0;i<900;i++)for(let e=0;e<2;e++){
  if(e===0)seed.push(random(),random(),random());
  const [r,a,z]=seed.slice(-3);coords.push(r,a,z,e);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(coords.filter((v,i)=>i%4!==3),3));
 g.setAttribute('edge',new T.Float32BufferAttribute(coords.filter((v,i)=>i%4===3),1));
 const extras=new T.ShaderMaterial({uniforms:{eye:{value:new T.Vector2()},flight:{value:0},amount:{value:0},aspect:{value:1},age:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float flight,amount,aspect,age;uniform vec2 eye;attribute float edge;
 varying float a;
 void main(){
  float x=position.x,u=position.y*6.283185,z=fract(position.z+flight*.61+age*.018);
  float r=.025+x*x*.36+z*z*.94;
  float l=edge*(.001+amount*.087)*z;
  gl_Position=vec4(eye+vec2(cos(u)/aspect,sin(u))*(r+l),.997,1.);
  a=(1.-edge*.86)*smoothstep(.07,.58,z)*(1.-smoothstep(.82,.99,z))*(.23+amount*.72);
 }`,fragmentShader:'varying float a;void main(){gl_FragColor=vec4(.27,.85,1.,a);}'});
 const points=new T.LineSegments(g,extras);points.frustumCulled=false;points.renderOrder=-2;scene.add(points);return extras.uniforms;
}
export function voyage(stage,foreground){
 // One uninterrupted path moves from the distant delta to the detailed fly-by.
 const root=group(stage),dest=planets(root),craft=shuttle(foreground),streaks=warp(root),floor=floorGrid(root);
 const takeoff=group(stage),fast=warp(takeoff);
 const ship=craft.body,delta=scout(foreground);
 const contrast=mesh(foreground,new T.PlaneGeometry(1,1),new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:'varying vec2 q; void main(){q=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 q;
    void main(){
      float r=length(q);
      float a=(1.-smoothstep(.11,.43,r))*.76;
      gl_FragColor=vec4(.002,.017,.029,a);
    }`
 }));
 contrast.renderOrder=-1;
 function fire(seconds,speed,turn,thrust=1){
  craft.vents.forEach(({glow,flame,jet})=>{
   jet.time.value=seconds;jet.turn.value=turn;jet.speed.value=speed;
   const l=(.91+speed*1.6+.045*sin(seconds*14))*thrust;
   flame.scale.y=l;flame.position.set(0,.021,.952+l*.5);
   glow.material.uniforms.power.value=2.9+speed*3.1+.38*sin(10*seconds);
  });
 }
 function navigate(s){
  const {size,pitch,yaw,roll,turn,boost,trail}=s.flight.pose;
  // Constant projected size across depths. Fly in front of the glass and film.
  const depth=.54+.108*(1-smooth(0,1,abs(s.sectionPos-2)));
  const detail=1-smooth(.14,.64,abs(s.sectionPos-2));
  const distant=delta.hull;
  ship.visible=detail>.001;
  distant.visible=detail<.999;
  if(ship.visible){
   ship.position.set(0,0,10-10*depth);
   ship.scale.setScalar(size*depth*detail);
   ship.rotation.set(pitch,yaw,roll,'ZXY');
   fire(s.time,boost,turn,trail);
  }
  if(distant.visible){
   distant.position.set(0,0,10-10*depth);
   distant.scale.setScalar(size*depth*(1-smooth(.44,1,detail)));
   distant.rotation.set(pitch+.09,yaw,roll,'ZXY');
   delta.jet.uniforms.bank.value=turn;
   delta.jet.uniforms.thrust.value=boost;
   delta.core.material.uniforms.power.value=1.55+boost*1.7;
  }
  contrast.position.set(0,0,0);
  contrast.scale.setScalar(size*(5.3+detail*1.9));
  const t=s.flight.launch,arc=smooth(.15,.98,t);
  takeoff.visible=!s.still&&s.flight.active&&t>.16&&t<1;
  if(takeoff.visible){
    fast.flight.value=arc*1.58;fast.amount.value=sin(PI*arc)*.87;
    fast.eye.value.set(.05,.31);fast.aspect.value=s.width/s.height;fast.age.value=s.time;
  }
 }
 const flecks=new T.InstancedMesh(new T.OctahedronGeometry(1,0),lit(0x22ddea),157);
 const pin=new T.Object3D();
 for(let i=0;i<157;i++){
  const a=random()*tau,r=2.8+random()*1.05;
  pin.position.set(cos(a)*r,sin(a)*r,random()*.95-.48);pin.scale.setScalar(.002+.011*pow(random(),5));pin.rotation.set(a,2*a,.2*a);pin.updateMatrix();flecks.setMatrixAt(i,pin.matrix);
 }
 const belt=group(root);belt.add(flecks);belt.rotation.order='ZXY';belt.rotation.z=-.37;belt.rotation.x=1.28;
 return (s,W)=>{
  const enter=smooth(1.28,1.95,s.sectionPos),exit=smooth(2.08,2.85,s.sectionPos);
  navigate(s);
  root.visible=enter>0&&exit<1;
  if(!root.visible)return;
  const k=s.story,small=s.compact,speed=clamp(abs(s.speed)*.21);
  const cx=W*(small?.086:.212),cy=small?(s.height<610?1.64:1.87):.60;
  floor.power.value=enter*(1-exit);floor.trip.value=k;floor.time.value=s.time;
  floor.aspect.value=W*.1;floor.height.value=small?.69:.474;floor.compact.value=small?1:0;
  floor.center.value=.5+cx/W;
  const r=s.planetRadius;
  for(let i=0;i<4;i++){
    const p=dest[i],d=i-k,away=max(-d,0),ahead=max(d,0),direction=i%2?-1:1;
    const grow=(1+.38*away+2.42*away*away)/(1+3.9*ahead+2.45*ahead*ahead);
    const w=(1-smooth(.47,.865,away))*(1-smooth(.79,1.35,ahead));
    const radius=r*grow*w*enter*(1-exit);
    const x=cx+direction*r*(-.228-.1*(i%2)+1.72*ahead-4.23*away*away)+s.x*.09;
    const y=cy+.15*direction+r*(1.92*away*away-.49*ahead)+s.y*.066;
    const depth=1.87+ahead*.9-away*.32;
    const o=p.planet;
    o.visible=radius>.012;
    if(!o.visible)continue;
    o.position.set(x*depth,y*depth,10-10*depth);o.scale.setScalar(radius*depth);
    p.uniforms.t.value=s.time;
    p.earth.rotation.y=s.time*.057+1.1*k+i*47;
    const a=-.46-i*1.75+s.time*.054;
    p.moon.position.set(cos(a)*1.48,sin(a)*1.31,.72);
    if(Math.round(k)===i){belt.position.copy(o.position);belt.scale.setScalar(radius*depth*.54);flecks.rotation.z=s.time*.033+k*.47}
  }
  streaks.flight.value=k;streaks.amount.value=speed;streaks.eye.value.set(2*cx/W,cy*.2);
  streaks.aspect.value=W*.1;streaks.age.value=s.time;
 }
}
