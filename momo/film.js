import * as T from 'three';

// Only the world gets a shutter and atmospheric light. Hands, reticle, text
// and controls are drawn afterwards and remain crisp at all times.
const fragmentShader=`
#include <packing>
varying vec2 uv0;
uniform sampler2D beauty, zBuffer, moonShadow;
uniform mat4 previous, currentInv, shadowMatrix;
uniform vec3 eye, moon;
uniform vec2 pixel;
uniform float shutter, torch, time;
uniform vec3 lamps[3];

vec3 positionAt(vec2 uv, float depth) {
 vec4 p=currentInv*vec4(uv*2.-1.,depth*2.-1.,1.);
 return p.xyz/p.w;
}
// Short-range occlusion between separate objects. The material maps take
// over below the range of the depth buffer, e.g. in mortar joints.
float contact(vec3 pos,vec3 N,float dist,float noise){
 float total=0.;
 vec2 stepDir=vec2(cos(noise),sin(noise));
 float radius=clamp(.17/dist,2.*pixel.y,.045);
 vec2 span=vec2(pixel.x/pixel.y,1.)*radius;
 for(int i=0;i<6;i++){
  vec2 uv=uv0+stepDir*span*(.32+.13*float(i));
  vec3 d=positionAt(uv,texture2D(zBuffer,uv).r)-pos;
  float dd=length(d);
  total+=max(dot(N,d)/max(.001,dd)-.12,0.)*(1.-smoothstep(.03,.54,dd));
  stepDir=mat2(-.737,.676,-.676,-.737)*stepDir;
 }
 return 1.-min(.46,total*.157);
}
// Line integral of the light's scattering kernel, truncated by the first
// visible surface. Both foreground obstructions and view angle matter.
float hazeLamp(vec3 centre,vec3 ray,float limit){
 vec3 toLamp=centre-eye;
 float t=dot(toLamp,ray),d2=max(.0,dot(toLamp,toLamp)-t*t);
 float a=clamp(t,0.,limit)-t;
 float s=inversesqrt(.047+d2);
 float glow=(atan((limit-t)*s)+atan(t*s))*s;
 return glow*(1.-smoothstep(.06,3.8,d2+a*a))*.026;
}
vec3 fogLight(vec3 ray,float dist,float jitter){
 float len=min(dist,31.);
 vec3 stepRay=ray*(len/8.);
 vec3 march=eye+stepRay*jitter;
 float lit=0.,mist=0.;
 for(int i=0;i<8;i++){
  vec3 p=(shadowMatrix*vec4(march,1.)).xyz;
  float visible=step(p.z-.0004,unpackRGBAToDepth(texture2D(moonShadow,p.xy)));
  float dust=exp(-max(.0,march.y)*.58);
  // Low drifting banks in the garden. Samples stop at the facade.
  float field=sin(march.x*.62+time*.19)+cos(march.z*.86+march.x*.28-time*.21);
  float outside=smoothstep(1.,4.,march.z);
  dust+=outside*smoothstep(-1.3,1.65,field)*exp(-abs(march.y-.48)*2.5)*3.3;
  lit+=visible*(.36+dust);
  mist+=dust;
  march+=stepRay;
 }
 float phase=pow(max(.0,dot(ray,moon)),7.);
 float amount=lit*len*(.00036+.0017*phase);
 vec3 light=vec3(.39,.66,1.)*amount+vec3(.52,.67,.91)*mist*len*.000084;
 float amber=0.;
 for(int i=0;i<3;i++)amber+=hazeLamp(lamps[i],ray,dist);
 // Forward scattering in the narrow cone of the player's lamp.
 float cone=1.-smoothstep(.065,.32,length((uv0-.5)*vec2(pixel.y/pixel.x,1.)));
 amber+=torch*cone*cone*(1.-exp(-dist*.24))*.022;
 return light+vec3(1.,.51,.19)*amber;
}
void main(){
 float depth=texture2D(zBuffer,uv0).r;
 vec3 p=positionAt(uv0,depth), ray=p-eye;
 float dist=length(ray);ray/=dist;
 vec3 N=normalize(cross(dFdx(p),dFdy(p)));
 float rnd=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec3 rgb=texture2D(beauty,uv0).rgb;
 // Reproject each visible point, so parallax changes with depth. Shutter
 // width is bounded, reset across cuts and zero with reduced motion.
 vec4 last=previous*vec4(p,1.);
 vec2 velocity=shutter*(last.xy/max(.01,last.w)*.5+.5-uv0);
 float speed=length(velocity);
 if(speed>pixel.y*.66){
  velocity*=min(1.,.013/speed);
  vec3 sum=rgb;
  for(int i=1;i<=4;i++)sum+=texture2D(beauty,uv0+velocity*(float(i)*.25)).rgb;
  rgb=mix(rgb,sum*.2,smoothstep(.0,.0045,speed));
 }
 if(depth<.99999&&dist<19.)rgb*=contact(p,N,dist,rnd*6.28318);
 rgb+=fogLight(ray,dist,rnd);
 // Split toning in scene-linear light. Keep amber lamps and cool shadows
 // distinguishable even with the handheld torch switched off.
 float lum=dot(rgb,vec3(.2126,.7152,.0722));
 rgb=mix(vec3(lum),rgb,1.06);
 rgb*=mix(vec3(.88,.994,1.09),vec3(1.055,1.01,.944),smoothstep(.058,.54,lum));
 rgb*=1.-.24*dot(uv0-.5,uv0-.5);
 gl_FragColor=vec4(max(vec3(.0),rgb),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(rnd-.5)*.006;
}`;
export function makeFilm(type,moon,lightPositions){
 const target=new T.WebGLRenderTarget(1,1,{type,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});
 const uniforms={
  beauty:{value:target.texture},zBuffer:{value:target.depthTexture},moonShadow:{value:null},
  previous:{value:new T.Matrix4()},currentInv:{value:new T.Matrix4()},shadowMatrix:{value:moon.shadow.matrix},
  eye:{value:new T.Vector3()},moon:{value:moon.position.clone().normalize()},pixel:{value:new T.Vector2()},
  shutter:{value:0},torch:{value:0},time:{value:0},lamps:{value:lightPositions}
 };
 const mat=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
 vertexShader:`varying vec2 uv0; void main(){ uv0=uv; gl_Position=vec4(position.xy,0.,1.); }`,fragmentShader});
 const screen=new T.Mesh(new T.PlaneGeometry(2,2),mat);
 screen.frustumCulled=false;
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const film=new T.Scene();film.add(screen);
 const size=new T.Vector2(), m=new T.Matrix4(),motion=matchMedia('(prefers-reduced-motion: reduce)');
 let lastTime=-1;
 return (renderer,scene,camera,light,time,cut,scale)=>{
  renderer.getDrawingBufferSize(size);
  const w=Math.max(2,Math.floor(size.x*scale)),h=Math.max(2,Math.floor(size.y*scale));
  const resized=target.width!==w||target.height!==h;
  target.setSize(w,h);
  renderer.setRenderTarget(target);renderer.render(scene,camera);
  const dt=time-lastTime;lastTime=time;
  m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  uniforms.pixel.value.set(1/w,1/h);
  uniforms.moonShadow.value=moon.shadow.map?.texture??null;
  uniforms.currentInv.value.copy(m).invert();
  uniforms.shutter.value=(cut||resized||motion.matches||dt<=0||dt>.1)?0:Math.min(.5,.008/dt);
  uniforms.time.value=time;uniforms.torch.value=light;
  uniforms.eye.value.copy(camera.position);
  renderer.setRenderTarget(null);
  renderer.render(film,ortho);
  uniforms.previous.value.copy(m);
 };
}
