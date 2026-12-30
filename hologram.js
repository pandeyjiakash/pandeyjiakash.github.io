import * as T from './assets/three.module.min.js';
const smooth=(a,b,t)=>{const v=Math.min(1,Math.max(0,(t-a)/(b-a)));return v*v*(3-2*v)};

// Coordinates refer to the original 1536 x 1024 frame. Only the light and
// particles have depth. The portrait stays registered through the dissolve.
const field=`
float mound(vec2 uv,vec2 at,vec2 axes){
 vec2 d=(uv-at)/axes;
 return exp(-dot(d,d));
}
float relief(vec2 q){
 vec2 uv=vec2(q.x,1.-q.y);
 vec2 skull=(uv-vec2(.513,.478))/vec2(.179,.333);
 float z=.16*sqrt(max(0.,1.-dot(skull,skull)));
 z+=.032*mound(uv,vec2(.49,.32),vec2(.145,.16));
 z+=.045*mound(uv,vec2(.496,.506),vec2(.12,.081));
 z-=.014*(mound(uv,vec2(.47,.609),vec2(.038,.024))+mound(uv,vec2(.57,.607),vec2(.034,.023)));
 z+=.032*mound(uv,vec2(.517,.661),vec2(.019,.065))+.037*mound(uv,vec2(.522,.695),vec2(.027,.023));
 z+=.013*mound(uv,vec2(.513,.732),vec2(.054,.016))+.044*mound(uv,vec2(.519,.787),vec2(.057,.041));
 z+=.019*(mound(uv,vec2(.45,.661),vec2(.046,.049))+mound(uv,vec2(.585,.658),vec2(.046,.048)));
 z+=.068*mound(uv,vec2(.335,.81),vec2(.166,.137))+.059*mound(uv,vec2(.717,.822),vec2(.156,.109));
 return z;
}
float luma(vec3 rgb){return dot(rgb,vec3(.26,.64,.10));}
float feather(vec2 uv){
 return smoothstep(0.,.22,uv.x)*smoothstep(0.,.15,1.-uv.x)*smoothstep(0.,.12,1.-uv.y)*smoothstep(0.,.17,uv.y);
}
float front(vec2 q,float z){
 float d=length((q-origin)*vec2(1.5,1.));
 return mode*1.38-.14-d+.135*z;
}
`;
const shared=`
uniform sampler2D frame;
uniform float clock,scale,opacity,burst,mode,dpr;
uniform vec2 spot,origin;
`+field;

export function portrait(scene,wake){
 const image=document.querySelector('.stardust img');
 const frame=new T.Texture(image);
 const ready=()=>{frame.needsUpdate=true;document.documentElement.classList.add('portrait-ready');wake()};
 if(image.complete&&image.naturalWidth)ready();
 else image.addEventListener('load',ready,{once:true});
 const uniforms={frame:{value:frame},spot:{value:new T.Vector2()},origin:{value:new T.Vector2()}};
 for(const key of ['clock','scale','opacity','burst','mode','dpr'])uniforms[key]={value:0};
 const root=new T.Group();scene.add(root);
 const plate=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:shared+`
    varying vec2 q;varying float reliefZ;
    void main(){
     q=uv;reliefZ=relief(q);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy*scale,0.,1.);
    }`,
  fragmentShader:shared+`
   varying vec2 q;varying float reliefZ;
   float line(float x,float thickness){
    float px=max(.001,fwidth(x));
    return (1.-smoothstep(.0,px*thickness,abs(fract(x+.5)-.5)))*(1.-smoothstep(.32,.68,px));
   }
   void main(){
    vec3 film=texture2D(frame,q).rgb;
    float brightness=luma(film),z=reliefZ;
    film*=mix(.8,1.,smoothstep(.04,.45,brightness));
    float fade=feather(q)*opacity*(1.-smoothstep(.02,.55,burst));
    // Fade the plate into the starfield without putting the stars on his face.
    fade*=mix(.16,1.,smoothstep(.013,.086,brightness+.65*z));
    if(mode<=.0001){
     gl_FragColor=vec4(film,fade);return;
    }
    float wave=front(q,z);
    float energy=smoothstep(0.,.10,mode)*(1.-smoothstep(.77,1.,mode));
    float illuminate=smoothstep(-.125,.135,wave);
    float reveal=mode*.19+.81*illuminate;
    float edge=exp(-abs(wave)*80.)+.29*exp(-abs(wave)*17.);
    float distanceToCursor=length((q-spot)*vec2(1.5,1.));
    float follow=exp(-4.6*distanceToCursor);
    float gate=smoothstep(.015,.145,brightness+.15*z);
    float height=z+.009*brightness;
    float s=q.y-.172*height-.025*sin(8.*q.x+height*8.);
    float t=q.x-.13*(q.x-.516)*height+.005*sin(8.*q.y+height*6.);
    float latitude=line(s*114.,.86);
    float longitude=line(t*146.,.71);
    float filament=latitude*.72+longitude*.38+latitude*longitude*.5;
    float lattice=filament*smoothstep(.018,.115,z);
    float sweep=pow(.5+.5*cos(8.3*s-1.24*clock),12.);
    float grain=clamp(length(vec2(dFdx(brightness),dFdy(brightness)))*4.,0.,1.);
    float L=clamp(brightness*1.06+.085*grain,0.,1.);
    vec3 tint=mix(vec3(.003,.064,.11),vec3(.016,.725,.89),smoothstep(.008,.65,L));
    tint=mix(tint,vec3(.76,.977,1.),smoothstep(.465,1.02,L));
    tint*=.90+.1*sweep+.13*follow;
    tint+=vec3(.14,.74,.89)*(.28*grain+.17*lattice+.081*sweep+.09*follow)*gate;
    vec3 color=mix(film,tint,reveal);
    color+=vec3(.29,.91,1.)*energy*edge*gate*.72;
    gl_FragColor=vec4(color,fade);
   }`
 });
 const form=new T.Mesh(new T.PlaneGeometry(1.5,1,150,110),plate);
 form.frustumCulled=false;form.renderOrder=2;root.add(form);
 const points=new T.BufferGeometry(),coords=[];
 // Most particles are in the trail that is already peeling off camera right.
 for(let y=0;y<166;y++)for(let x=0;x<242;x++){
  coords.push(.13+.82*(x+Math.random())/242,.055+.79*(y+Math.random())/166,Math.random())
 }
 points.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 const glints=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:shared+`
   varying vec4 rgba;
   void main(){
    vec2 q=position.xy;
    float h=position.z,z=relief(q),light=luma(texture2D(frame,q).rgb);
    float dissolve=smoothstep(.52,.72,q.x)*pow(h,2.);
    float pulse=exp(-abs(front(q,z))*27.);
    float breath=clock*.64+h*6.28;
    float scatter=burst+.12*dissolve+.034*mode*h*pulse;
    vec3 p=vec3((q-.5)*vec2(1.5,1.),z*.068);
    p.x+=scatter*(.4+.31*cos(breath)+.29*sin(q.y*8.5));
    p.y+=scatter*(sin(breath+q.x*6.283)*.33+.11);
    p.z+=scatter*(h-.3);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p*scale,1.);
    gl_PointSize=max(1.,(.55+.56*dissolve+.7*h)*dpr);
    float intensity=dissolve*(.3+.35*mode)+pow(h,8.)*(.52*mode+1.3*pulse)+burst*2.6;
    float a=feather(q)*smoothstep(.035,.32,light)*(.55+.45*sin(breath*2.))*intensity;
    rgba=vec4(.27,.91,1.,opacity*a);
   }`,
  fragmentShader:`varying vec4 rgba;void main(){
   if(rgba.a<.004)discard;
   gl_FragColor=vec4(rgba.rgb,rgba.a*(1.-smoothstep(.16,.52,length(gl_PointCoord-.5))));
  }`
 });
 const dust=new T.Points(points,glints);dust.frustumCulled=false;dust.renderOrder=3;root.add(dust);
 return function(s,W,hh){
  const p=smooth(0,.87,s.pos),u=uniforms;
  root.visible=p<1&&image.complete&&image.naturalWidth>0;
  if(!root.visible)return;
  const {cx,cy,span}=s.portrait;
  const size=10*span/s.height;
  root.position.set(W*(cx/s.width-.5)-p*1.3,5-10*cy/s.height-p*.7,0);
  dust.rotation.set(.025*s.y,.026*s.x-p*.42,-p*.29);
  u.clock.value=s.time;u.scale.value=size;u.dpr.value=Math.min(2.5,hh/670);
  u.mode.value=s.exposure;u.opacity.value=1-p;u.burst.value=p;
  u.origin.value.set(...s.origin);
  u.spot.value.set(.5+((.5+.5*s.x)*s.width-cx)/(1.5*span),.5-((.5+.5*s.y)*s.height-cy)/span);
  form.visible=p<.55;
  // Dissolve the plate while the separate points continue into the film strip.
 }
}
