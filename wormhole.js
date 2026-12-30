import * as T from './assets/three.module.min.js';

// The horizon is a single screen pass behind the real video planes. The
// disk has a near and a far image, with light bent around the dark centre.
export function wormhole(scene){
 const uniforms={aspect:{value:1},clock:{value:0},radius:{value:1},iris:{value:0},orbit:{value:0},offset:{value:new T.Vector2()},velocity:{value:0}};
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 coords;
  void main(){coords=uv;gl_Position=vec4(position.xy*2.,.998,1.);}`,
  fragmentShader:`
  varying vec2 coords;
  uniform float aspect,clock,radius,iris,orbit,velocity;
  uniform vec2 offset;

  float hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
               mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  float cloud(vec2 v){
    float a=.54*noise(v)+.29*noise(v*2.07+5.37)+.17*noise(v*5.16);
    return a*a;
  }
  vec3 blue(float f){
    return vec3(.009,.46,.64)*min(1.5,f)+vec3(.053,.5,.49)*smoothstep(.51,1.54,f)+vec3(.73,.36,.25)*smoothstep(1.01,2.3,f);
  }
  // Velocity of the visible dust increases towards the photon ring.
  float current(float radius,float angle,float time){
   float w=angle+time/(radius*.83+.62)+radius*.7;
   vec2 c=vec2(cos(w),sin(w));
   float swirl=noise(c*4.2+radius*2.3);
   float lane=radius+.017*swirl+.005*sin(w*9.+radius*3.);
   float fine=noise(vec2(lane*158.,c.y*6.+c.x*2.1));
   return .21+.95*cloud(vec2(lane*25.,c.x*3.+c.y*4.))+fine*.53;
  }
  float flecks(vec2 p,float count,float seed){
    vec2 tile=p*count+seed;
    vec2 cell=floor(tile);
    float h=hash(cell);
    vec2 dotPos=fract(tile)-.15-.7*vec2(hash(cell+12.4),hash(cell+28.1));
    float d=length(dotPos);
    return smoothstep(.7,1.,h)*exp(-d*(24.-h*h*8.))*(.38+.62*h);
  }
  void main(){
   vec2 p=(coords-.5)*vec2(aspect,1.)-offset;
   p/=radius;
   float tilt=.22+.028*sin(clock*.24)+offset.x*.65;
   p=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*p;
   float r=max(.001,length(p));
   if(r>4.1)discard;
   float a=atan(p.y,p.x);
   float t=.19*clock+orbit*.62;
   float x=p.x,y=p.y;
   float far=r-1.;
   float outer=smoothstep(-.004,.018,far);
   float ring=abs(far);
   float aa=max(.002,fwidth(r));
   float light=.7+.3*cos(a-1.9);
   vec3 shade=vec3(.0,.002,.006);
   if(r>.91){
    float rim=current(r,a,t);
    float glow=exp(-ring*6.5);
    float lens=exp(-ring*53.)*.86+exp(-ring*14.)*.38+exp(-ring*3.2)*.15;
    float core=exp(-ring*1.28/aa)*2.32+exp(-abs(r-1.032)*172.)*.27;
    float spun=sin(a*2.-.31*clock+orbit+1.1*log(max(.01,ring)));
    float haze=cloud(p*1.7+vec2(spun*.44,t*.12));
    float arcs=(.18+.82*rim)*light*(.88+.12*spun);
    float intensity=core*(.61+light*.45)+arcs*(lens+glow*.28);
    shade+=blue(intensity);
    shade+=vec3(.012,.22,.34)*outer*haze*(.50+glow);
    float filament=exp(-abs(far-.13-.052*sin(a*2.+orbit*.64+t)) * 225.);
    shade+=vec3(.08,.77,.95)*filament*rim*.35*outer;
    vec2 ray=p*(1.-.56/(r*r));
    ray+=.24*vec2(ray.y,-ray.x)/r;
    vec2 warp=ray*mat2(cos(.16*t),-sin(.16*t),sin(.16*t),cos(.16*t));
    float dust=flecks(warp,32.,2.3)+.52*flecks(warp,73.,19.1);
    shade+=vec3(.44,.88,1.)*dust*outer*(.85+.98*glow);
   }
   // The far image curves over the shadow. The near image runs in front
   // on the same inclination as the outer film frames.
   float axis=abs(x);
   float high=sqrt(max(0.,1.-x*x*.75));
   float warped=abs(y-.1*high);
   float lane=length(vec2(x,warped*3.25));
   float line=abs(y+.235*exp(-x*x*.67));
   float width=.028+.018*min(axis,3.);
   float disk=exp(-line/width)*1.22+.36*exp(-line/(width*4.3));
   float edge=exp(-abs(warped-high*.96)*13.)*smoothstep(.0,.92,high)*outer;
   float streak=exp(-abs(warped-high*.97)*110.)*.50*outer;
   float drive=(.5+current(lane,a,t+1.9))*(.77-.27*sin(a-.99));
   float power=(disk*(.27+.73*smoothstep(.54,1.1,r))+edge+streak)*drive;
   power+=.57*exp(-line*155.)+exp(-line*11.)*.32*velocity;
   power*=1.-smoothstep(1.1,3.66,r);
   shade+=blue(power);
   // Leave the film credit and section heading in shadow.
   float lower=smoothstep(.20,.28,coords.y);
   float upper=1.-smoothstep(.78,.935,coords.y);
   float title=1.-.92*(1.-smoothstep(.36,.52,coords.x))*smoothstep(.69,.81,coords.y);
   float mask=mix(.055,1.,lower*upper)*title;
   float alpha=max(1.-smoothstep(.89,1.03,r),smoothstep(.0,.11,length(shade)));
   shade*=mix(.8,1.,smoothstep(.06,.55,length(shade)));
   gl_FragColor=vec4(shade*mask,iris*alpha);
  }`});
 const portal=new T.Mesh(new T.PlaneGeometry(1,1),material);
 portal.frustumCulled=false;portal.renderOrder=-3;
 scene.add(portal);
 const curve=(v)=>{const x=Math.max(0,Math.min(1,v));return x*x*(3-2*x)};
 return function(s,W){
  const enter=curve((s.pos-.29)/.64),exit=curve((s.pos-1.06)/.65);
  const open=enter*(1-exit);
  portal.visible=open>.001;
  if(!portal.visible)return;
  uniforms.aspect.value=W*.1;
  // Leave headroom where the title and the rim share a column on tablets.
  const wide=curve((W-12)/4);
  const size=s.compact?Math.min(.24,W*.042):Math.min(.256+.026*wide,W*.029);
  uniforms.radius.value=size*(.39+.61*enter+exit*1.12);
  uniforms.iris.value=open;
  const centre=s.compact?.032:.017+.018*wide;
  uniforms.offset.value.set(.012*s.x*(W*.1),centre+.006*s.y-.082*(1-enter)+.11*exit);
  uniforms.clock.value=s.time;
  uniforms.orbit.value=s.frame;
  uniforms.velocity.value=Math.min(Math.abs(s.goal-s.frame),1);
 }
}
