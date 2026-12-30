import * as T from './assets/three.module.min.js';
const {min,max}=Math;
const smooth=(a,b,t)=>{const f=min(1,max(0,(t-a)/(b-a)));return f*f*(3-2*f)};

// Surface depth is used for lighting and floating points only. Keep the photo
// on its original square so off-axis perspective can't pull on hair or features.
// hair mass, jaw, eye sockets, cheeks, nose, lip, chin, shoulders
const field = `
float bump(vec2 p,vec2 center,vec2 radii){
 vec2 f=(p-center)/radii;
 return exp(-dot(f,f));
}
float heightAt(vec2 uv){
 vec2 p=vec2(uv.x,1.-uv.y);
 float torso=.024+.05*bump(p,vec2(.51,.7),vec2(.43,.45));
 torso+=.024*bump(p,vec2(.82,.68),vec2(.21,.22))+.032*bump(p,vec2(.17,.67),vec2(.17,.21));
 vec2 h=(p-vec2(.522,.376))/vec2(.274,.437);
 float skull=.124*sqrt(max(0.,1.-dot(h,h)));
 float head=skull+.037*bump(p,vec2(.49,.21),vec2(.285,.21));
 head+=.022*bump(p,vec2(.46,.34),vec2(.19,.16));
 float eyes=bump(p,vec2(.457,.54),vec2(.062,.031))+bump(p,vec2(.613,.54),vec2(.059,.032));
 head-=eyes*.012;
 head+=.016*(bump(p,vec2(.453,.498),vec2(.09,.025))+bump(p,vec2(.623,.506),vec2(.069,.028)));
 head+=.013*bump(p,vec2(.54,.57),vec2(.024,.089))+.044*bump(p,vec2(.54,.648),vec2(.044,.033));
 head+=.017*bump(p,vec2(.54,.688),vec2(.088,.022))+.044*bump(p,vec2(.541,.763),vec2(.092,.052));
 head+=.012*(bump(p,vec2(.430,.604),vec2(.07,.057))+bump(p,vec2(.635,.598),vec2(.065,.064)));
 return torso+head;
}
float body(vec3 rgb,vec2 uv){
 float far=smoothstep(0.,.115,uv.y)*smoothstep(.0,.11,min(uv.x,1.-uv.x));
 return far*smoothstep(.0,.046,1.-uv.y)*smoothstep(.002,.075,max(rgb.g,max(rgb.r,rgb.b)));
}
float rnd(vec2 p){return fract(sin(dot(p,vec2(22.41,77.299)))*4382.235);}
float lum(vec3 c){return dot(c,vec3(.24,.66,.10));}
`;
const common = `
uniform sampler2D face,sourcePhoto;
uniform float clock,scale,opacity,sweep,burst,mode,dpr;
uniform vec2 spot;
varying vec2 q;
varying float zed;
` + field;
export function portrait(scene,wake){
 const loader=new T.TextureLoader();
 const face=loader.load('assets/holograph.webp',wake),sourcePhoto=loader.load('assets/portrait.webp',wake);
 const uniforms={face:{value:face},sourcePhoto:{value:sourcePhoto},spot:{value:new T.Vector2()}};
 for(const k of ['clock','scale','opacity','sweep','burst','mode','dpr'])uniforms[k]={value:0};
 const root=new T.Group();scene.add(root);
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,
  vertexShader:common+`
   void main(){
    q=uv;zed=heightAt(q);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy*scale,0.,1.);
   }`,
  fragmentShader:common+`
   void main(){
    vec3 c=texture2D(face,q).rgb;
    float a=body(c,q);
    // Let the projected filaments respond to a moving light in world space.
    float edge=smoothstep(.19,.43,length(q-.5));
    float glint=exp(-abs(q.y+.067*zed-sweep)*34.);
    float follow=exp(-length(q-.5-spot)*9.);
    float travel=pow(.5+.5*cos(5.*q.x-4.*q.y+21.*zed-clock*.82),8.);
    vec3 shade=c*(.89+.15*travel+.20*glint+.25*follow);
    shade+=vec3(.04,.75,.93)*(.09*glint+.04*follow+.045*edge*travel)*smoothstep(.03,.36,c.g);
    // A narrow horizontal exposure passes down the surface, revealing the ungraded photo.
    float front=mode*1.16-.08;
    float stepY=1.-q.y;
    float energy=smoothstep(0.,.08,mode)*(1.-smoothstep(.9,1.,mode));
    float band=(rnd(vec2(floor(q.y*220.),floor(clock*35.)))-.5)*.019;
    float dist=stepY-front+band*energy;
    float beam=exp(-abs(dist)*133.)+.19*exp(-abs(dist)*25.);
    float show=1.-smoothstep(-.035,.035,dist);
    float crop=min(min(q.x,1.-q.x),min(q.y,1.-q.y));
    float chamfer=min(q.x+stepY,1.-q.x+q.y);
    float inset=min(crop,(chamfer-.068)*.7071);
    float border=1.-smoothstep(.002,.005,inset);
    vec3 photo=texture2D(sourcePhoto,q).rgb;
    photo=mix(photo,vec3(.18,.88,.98),border*.94);
    shade=mix(shade,photo,show);
    shade+=vec3(.26,1.,1.)*beam*energy;
    a=mix(a,smoothstep(0.,.002,inset),show);
    a=max(a,beam*energy*smoothstep(.001,.02,inset));
    float fall=opacity*(1.-smoothstep(.0,.34,burst));
    gl_FragColor=vec4(shade,a*fall);
   }`
 });
 const form=new T.Mesh(new T.PlaneGeometry(1,1,76,76),material);
 form.frustumCulled=false;form.renderOrder=2;root.add(form);
 const grid=219;
 const pts=new T.BufferGeometry(),coords=[];
 for(let y=0;y<grid;y++)for(let x=0;x<grid;x++)coords.push((x+.5)/grid,(y+.5)/grid,Math.random());
 pts.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 const sparks=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:common+`
   varying vec4 rgba;
   void main(){
    q=position.xy;zed=heightAt(q);
    vec3 c=texture2D(face,q).rgb;float h=position.z;
    float alpha=body(c,q);
    float l=lum(c);
    float rim=length(q-vec2(.51,.52));
    float flare=exp(-abs(q.y-sweep)*41.);
    float hot=exp(-length(q-.5-spot)*13.);
    float mist=smoothstep(.26,.48,rim)*pow(h,5.);
    float t=clock*.83+h*6.283;
    float scatter=mist*.15+hot*.023+burst;
    vec3 p=vec3(q-.5,(zed-.13)*.13);
    p.x+=scatter*(cos(t)*.56+.25*sin(q.y*5.));
    p.y+=scatter*(sin(t+q.y*9.)*.29-.4);
    p.z+=scatter*(h-.3);
    vec4 mv=modelViewMatrix*vec4(p*scale,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=max(1.,(.7+mist*.57+.6*h)*dpr);
    float exposure=(.1+.8*l)*(.57*mist+.31*flare*mist+burst*2.3+hot*.39*mist+.54*pow(h,12.)*smoothstep(.27,.48,rim));
    rgba=vec4(.23,.93,1.,opacity*alpha*exposure*(1.-mode));
   }`,
  fragmentShader:'varying vec4 rgba;void main(){if(rgba.a<.002)discard;gl_FragColor=rgba;}'
 });
 const dust=new T.Points(pts,sparks);dust.frustumCulled=false;dust.renderOrder=3;root.add(dust);
 return function(s,W,hh){
  const p=smooth(.0,.87,s.pos),u=uniforms;
  root.visible=s.portraitAmount>.001&&p<1;
  if(!root.visible)return;
  const size=s.compact?min(W*.80,s.height<700?2.72:3.43):min(W*.49,6.88);
  const cx=W*(s.compact?.092:.217),cy=s.compact?(s.height<700?-1.96:-1.82):.27;
  root.position.set(cx-p*1.3,cy-p*.7,0);
  dust.rotation.set(.028*s.y,.045*(s.x-.34)-p*.42,-p*.29);
  const alpha=(1-p)*s.portraitAmount;
  u.clock.value=s.time;u.scale.value=size*(1.-s.photo*.145);u.dpr.value=hh*s.compact*.00015+Math.min(2,hh/750);
  u.mode.value=s.photo;u.opacity.value=alpha;u.burst.value=p+(1-s.portraitAmount)*.65;
  u.sweep.value=s.still?1.25:(s.time*.21+.3)%1.57-.26;
  u.spot.value.set((s.x*W*.5-cx)/size,(-s.y*5.-cy)/size)
 }
}
