import * as T from 'three';

// Bake a lat-long radiance field once. Values are linear and can exceed 1.
// The luminous disc is shared by the sky, specular IBL and wet reflections.
export const lunarDirection=new T.Vector3(-.392,.785,-1).normalize();
export function makeSky(){
 const w=1024,h=w/2, pixels=new Uint16Array(w*h*4);
 const half=T.DataUtils.toHalfFloat, lut=new Float32Array(65536);
 let seed=903;
 for(let i=0;i<lut.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  lut[i]=seed/4294967296;
 }
 const lerp=(a,b,t)=>a+(b-a)*t;
 const clamp=x=>Math.min(1,Math.max(0,x));
 function fade(x){return x*x*(3-2*x)}
 function n(x,y){
  const u=Math.floor(x),v=Math.floor(y),a=fade(x-u),b=fade(y-v);
  const i=u&255,j=(u+1)&255,k=(v&255)<<8,l=((v+1)&255)<<8;
  return lerp(lerp(lut[k+i],lut[k+j],a),lerp(lut[l+i],lut[l+j],a),b);
 }
 function fbm(x,y){
  let a=.51,r=0;
  for(let i=0;i<6;i++){
   r+=a*n(x,y);
   const v=x*1.63+y*1.21+42;
   y=y*1.63-x*1.21+11;x=v;a*=.49;
  }
  return r;
 }
 const {x:mx,y:my,z:mz}=lunarDirection;
 for(let j=0;j<h;j++){
  const elevation=((j+.5)/h-.5)*Math.PI, y=Math.sin(elevation),radius=Math.cos(elevation);
  for(let i=0;i<w;i++){
   const k=(j*w+i)*4;
   if(y<-.07){
    pixels[k]=half(.018);pixels[k+1]=half(.024);pixels[k+2]=half(.037);pixels[k+3]=half(1);
    continue;
   }
   const az=((i+.5)/w-.5)*Math.PI*2;
   const x=Math.cos(az)*radius,z=Math.sin(az)*radius;
   const angle=Math.sqrt(Math.max(0,2-2*(mx*x+my*y+mz*z)));
   const u=3.55*x/(Math.max(0,y)+.14),v=3.55*z/(Math.max(0,y)+.14);
   const base=fbm(u+2,v-3);
   const detail=fbm(u+4*base,v*1.48+base*2);
   const cover=fade(clamp((.36*base+.64*detail-.425)*4.3));
   const horizon=Math.exp(-Math.max(0,y)*5.5);
   const rim=cover*(1-cover)*3.1;
   let glow=(.28*Math.exp(-angle*5.2)+.72*Math.exp(-angle*17))*(1-cover*.69);
   const t=lut[(i+233*j+(j*j*27))&65535];
   if(t>.9974)glow+=Math.pow((t-.9974)/.0026,3)*.258*(1-cover)*(1-horizon);
   const clouds=(1-.81*cover), scattered=rim*(.013+.09*Math.exp(-angle*3.6));
   let r=(.016+.19*horizon)*clouds+glow*.78+scattered;
   let g=(.038+.222*horizon)*clouds+glow*.92+scattered*1.29;
   let b=(.094+.225*horizon)*clouds+glow+scattered*1.56;
   if(angle<.051){
    const maria=fbm(i*.22,j*.21);
    const moon=fade(clamp((.051-angle)*225))*(.1+2.55*maria*maria)*(1-cover*.37);
    r+=moon;g+=moon*.97;b+=moon*.85;
   }
   pixels[k]=half(r);pixels[k+1]=half(g);pixels[k+2]=half(b);pixels[k+3]=half(1);
  }
 }
 const sky=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType);
 sky.mapping=T.EquirectangularReflectionMapping;
 sky.magFilter=sky.minFilter=T.LinearFilter;
 sky.colorSpace=T.LinearSRGBColorSpace;
 sky.wrapS=T.RepeatWrapping;sky.needsUpdate=true;
 return sky;
}

// A mirror camera below the paving, with its own cropped near plane. Reuse the
// last projective texture between updates rather than smearing it with the view.
export function makeMirror(material, mobile, type){
 const camera=new T.PerspectiveCamera(), matrix=new T.Matrix4(), projView=new T.Matrix4();
 const rt=new T.WebGLRenderTarget(1,1,{type});
 const clip=new T.Plane(), q=new T.Vector4(), plane=new T.Vector4();
 const position=new T.Vector3(),forward=new T.Vector3(),up=new T.Vector3();
 const bias=new T.Matrix4().set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1);
 const y=.004, clock={value:0}, visible={value:0};
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{pond:{value:rt.texture},projectPond:{value:matrix},pondTime:clock,pondAmount:visible});
  shader.vertexShader='uniform mat4 projectPond; varying vec4 pondCoords; varying vec2 paving;\n'+shader.vertexShader.replace(
   '#include <project_vertex>',`#include <project_vertex>
   vec4 pondWorld=modelMatrix*vec4(transformed,1.);
   pondCoords=projectPond*pondWorld;
   paving=pondWorld.xz;`);
  shader.fragmentShader=`uniform sampler2D pond;
  uniform float pondTime, pondAmount;
  varying vec4 pondCoords; varying vec2 paving;
  float hill(vec2 p){
   vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
   vec4 u=dot(i,vec2(109.,37.))+vec4(0.,109.,37.,146.);
   vec4 a=fract(sin(u)*1753.19);
   return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);
  }
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(pondAmount>.0&&pondCoords.w>0.){
    vec2 uv=pondCoords.xy/pondCoords.w;
    float margin=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
    float pool=hill(paving*1.15)+.37*hill(paving*3.5)+.12*hill(paving*14.);
    float wet=smoothstep(.57,.87,pool);
    vec3 nrm=normalize(normal*mat3(viewMatrix));
    vec2 ripple=vec2(sin(pondTime*1.1+paving.x*13.+paving.y*6.),sin(paving.y*34.+paving.x*8.+pondTime*.81));
    uv+=nrm.xz*mix(.032,.009,wet)+ripple*.0014;
    vec3 mirror=texture2D(pond,uv).rgb;
    float fresnel=pow(1.-abs(normalize(cameraPosition-vec3(paving.x,.004,paving.y)).y),3.);
    float weight=(.17+.54*fresnel)*(.11+.89*wet)*smoothstep(.0,.046,margin)*pondAmount;
    outgoingLight=mix(outgoingLight*(1.-wet*.21),mirror*vec3(.78,.89,.98),weight);
   }
   #include <opaque_fragment>`);
 };
 const last=new T.Vector3(1e3,1e3,1e3), orientation=new T.Quaternion();
 let lastTime=-10;
 function update(renderer,scene,view,paths,time,force){
  clock.value=time;
  const {x,z}=view.position;
  visible.value=(z<.85&&Math.abs(x)<10.3||view.position.y>3.9||view.rotation.x>1.0)?0:1;
  if(!visible.value)return;
  const lag=time-lastTime;
  const still=view.position.distanceToSquared(last)<.0008&&orientation.angleTo(view.quaternion)<.003;
  if(!force&&lag>=0&&lag<(still?.34:mobile?.065:.025))return;
  last.copy(view.position);orientation.copy(view.quaternion);lastTime=time;
  const w=mobile?352:576,h=Math.ceil(w/view.aspect);
  rt.setSize(w,Math.min(512,h));
  position.copy(view.position);position.y=2*y-position.y;
  view.getWorldDirection(forward);forward.y*=-1;
  up.set(0,1,0).applyQuaternion(view.quaternion);up.y*=-1;
  camera.position.copy(position);camera.up.copy(up);camera.lookAt(forward.add(position));camera.updateMatrixWorld();
  camera.near=view.near;camera.far=view.far;
  camera.projectionMatrix.copy(view.projectionMatrix);
  matrix.copy(bias).multiply(projView.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  // Oblique near-plane clipping of geometry below the water line.
  clip.setComponents(0,1,0,-y).applyMatrix4(camera.matrixWorldInverse);
  plane.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant);
  const p=camera.projectionMatrix.elements;
  q.set((Math.sign(plane.x)+p[8])/p[0],(Math.sign(plane.y)+p[9])/p[5],-1,(1+p[10])/p[14]);
  plane.multiplyScalar(2/plane.dot(q));
  p[2]=plane.x;p[6]=plane.y;p[10]=plane.z+1;p[14]=plane.w;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  for(const path of paths)path.visible=false;
  renderer.setRenderTarget(rt);
  renderer.render(scene,camera);
  for(const path of paths)path.visible=true;
 }
 return {update};
}
