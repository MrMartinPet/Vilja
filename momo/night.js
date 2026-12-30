import * as T from 'three';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {makeSky,makeMirror,lunarDirection} from './moonlight.js';
import {makeSurfaces} from './surfaces.js';
import {makeFilm} from './film.js';
import {dressManor} from './manor.js';
import {plantGarden} from './garden.js';

// Project each triangle onto the dominant plane. World units avoid stretching
// a single course of bricks across an entire wing of the building.
function project(geo,kind){
 const roof=kind==='roof';
 const pos=geo.attributes.position;
 const uv=new T.BufferAttribute(new Float32Array(pos.count*2),2);
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 for(let i=0;i<pos.count;i+=3){
  a.fromBufferAttribute(pos,i);b.fromBufferAttribute(pos,i+1);c.fromBufferAttribute(pos,i+2);
  const n=b.sub(a).cross(c.sub(a)).normalize();
  const x=Math.abs(n.x),y=Math.abs(n.y),z=Math.abs(n.z);
  for(let j=i;j<i+3;j++){
   const X=pos.getX(j),Y=pos.getY(j),Z=pos.getZ(j);
   let u=X,v=Y;
   if(y>x&&y>z){
    u=X;v=-Z;
    if(roof){
     if(x>z){u=Z;v=X*Math.sign(n.x||1)/y;}
     else v=Z*Math.sign(n.z||1)/y;
    }
   }else if(x>z)u=Z;
   if(kind==='bark'){
    u=(Y-.26)*.96-Z*.33;v=X*.7;
   }
   uv.setXY(j,u/2.4,v/2.4);
  }
 }
 geo.setAttribute('uv',uv);
}
function merge(group){
 const batches=new Map();
 group.updateWorldMatrix(true,true);
 const inverse=group.matrixWorld.clone().invert();
 for(const object of [...group.children]){
  if(!object.isMesh||object.isInstancedMesh||!object.visible)continue;
  const {geometry,material}=object;
  const geo=geometry.index?geometry.toNonIndexed():geometry.clone();
  geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,object.matrixWorld));
  if(!geo.attributes.normal||material.name==='roof')geo.computeVertexNormals();
  if(material.normalMap)project(geo,material.name);
  if(!batches.has(material))batches.set(material,[]);
  batches.get(material).push(geo);
  group.remove(object);
 }
 for(const [mat,geometries] of batches){
  const merged=mergeGeometries(geometries);
  const mesh=new T.Mesh(merged,mat);mesh.name=mat.name;
  mesh.castShadow=!mat.isMeshBasicMaterial&&!['path','grass'].includes(mat.name);
  mesh.receiveShadow=true;group.add(mesh);
 }
}

// A thin-surface approximation: use the back-lit lobe of a wrapped diffuse
// response, varying optical path length with viewing angle. Red travels farther.
function skinMaterial(base){
 const m=base.clone();
 m.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float thickness=.45+.75*abs(dot(normal,geometryViewDir));
   vec3 through=exp(-vec3(.39,1.31,2.44)*thickness);
   vec3 transmitted=vec3(0.);
   #if NUM_DIR_LIGHTS > 0
    vec3 L=directionalLights[0].direction;
    float back=pow(clamp(dot(geometryViewDir,-L-normal*.37),.0,1.),3.);
    transmitted+=directionalLights[0].color*(back+.21*max(0.,.4-dot(normal,L)));
   #endif
   #if NUM_POINT_LIGHTS > 0
    for(int j=0;j<NUM_POINT_LIGHTS;j++){
     vec3 toSource=pointLights[j].position+vViewPosition;
     float ds=max(dot(toSource,toSource),.005);
     vec3 lightDir=toSource*inversesqrt(ds);
     float lobe=pow(clamp(dot(geometryViewDir,-lightDir-normal*.35),.0,1.),2.);
     transmitted+=pointLights[j].color*lobe/(1.+ds);
    }
   #endif
   outgoingLight+=through*diffuseColor.rgb*(.056+.185*transmitted);
   #include <opaque_fragment>`);
 };
 return m;
}

function poolsOfLight(area){
 const g=document.createElement('canvas');g.width=g.height=128;
 const ctx=g.getContext('2d'),fill=ctx.createRadialGradient(64,64,0,64,64,64);
 for(const [offset,a] of [[0,1],[.08,.82],[.28,.32],[.56,.082],[1,0]])fill.addColorStop(offset,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=fill;ctx.fillRect(0,0,128,128);
 const halo=new T.CanvasTexture(g);
 const posts=[[-2,2.45,2.6],[2,2.45,2.6],[-22.59,2.8,14.9],[23.59,2.8,16.7],[-4,2.66,-6],[5,2.62,-13],[-5,5.83,-11],[4.5,5.83,-6],[26,2.95,6],[0,2.52,-2.5]];
 const amber=new T.SpriteMaterial({map:halo,color:0xff9a46,blending:T.AdditiveBlending,opacity:.67,transparent:true,depthWrite:false,fog:false});
 const dim=amber.clone();dim.opacity=.22;
 const add=(x,y,z,s,mat)=>{
  const sprite=new T.Sprite(mat);sprite.position.set(x,y,z);sprite.scale.setScalar(s);area.add(sprite);
 };
 for(const [x,y,z] of posts)add(x,y,z+.17,2.88,amber);
 for(const [x,y] of [[-7,1.52],[3.9,1.52],[7,1.52],[-3.9,4.65],[7,4.65],[0,7.92]])add(x,y,x?1.39:2.08,3.8,dim);
 const lights=posts.map(([x,y,z],i)=>{
  const l=new T.PointLight(0xffac61,i<2?14:10,8.35,1.83);
  l.position.set(x,y,z);area.add(l);return l;
 });
 const sources=lights.slice(0,3).map(l=>l.position.clone());
 const distance=l=>l.userData.d;
 function update(position,t){
  for(const light of lights)light.userData.d=position.distanceToSquared(light.position);
  lights.sort((a,b)=>distance(a)-distance(b));
  for(let i=0;i<lights.length;i++){
   const l=lights[i];l.visible=i<4;
   if(i<3)sources[i].copy(l.position);
   if(i>=4)continue;
   const phase=t+l.position.x*3;
   const fade=1-T.MathUtils.smoothstep(distance(l),18*18,25*25);
   l.intensity=(l.position.z===2.6?15.5:10)*fade*(1+.034*Math.sin(phase*9)+.027*Math.sin(phase*17));
  }
 }
 return {sources,update};
}

function fireflies(area,mobile){
 const count=mobile?260:480,points=new Float32Array(count*3);
 let seed=54321;
 const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
 for(let i=0;i<count;i++){
  points[i*3]=random()*48-24;points[i*3+1]=random()**2*5+.05;points[i*3+2]=random()*45-21;
 }
 const buf=new T.BufferGeometry();buf.setAttribute('position',new T.BufferAttribute(points,3));
 const clock={value:0};
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{clock},vertexShader:`
  uniform float clock; varying float phase;
  void main(){
   vec3 p=position;
   float t=clock*.53+position.z*40.;
   p+=vec3(.34*sin(t),.22*sin(t*1.35),.28*cos(t));
   vec4 mv=modelViewMatrix*vec4(p,1.);
   phase=(.18+.82*pow(abs(sin(t)),4.))*(1.-smoothstep(8.,18.,-mv.z));
   gl_Position=projectionMatrix*mv;
   gl_PointSize=clamp(35./max(.3,-mv.z),2.,12.);
  }`,fragmentShader:`varying float phase; void main(){
   float d=distance(gl_PointCoord,vec2(.5));
   gl_FragColor=vec4(1.,.72,.34,phase*pow(max(0.,1.-d*2.),2.));
  }`});
 area.add(new T.Points(buf,mat));
 return clock;
}

export function prepareNight({scene,camera,renderer,grounds,moon,lamp,handsScene,palette,motes}){
 const mobile=matchMedia('(pointer:coarse)').matches;
 const type=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')?T.HalfFloatType:T.UnsignedByteType;
 const originals=scene.children.filter(n=>n.isPointLight||n.isHemisphereLight||n===moon).concat(motes);
 const area=new T.Group();
 const material=makeSurfaces(),kit={material,merge};
 const mirror=makeMirror(material('path'),mobile,type);
 const iron=new T.MeshStandardMaterial({color:0x372d29,metalness:.37,roughness:.52});
 const bulb=new T.MeshBasicMaterial({color:new T.Color(4.5,2.2,.72)});

 const lookup=new Map([
  [palette.ground,'grass'],[palette.hedge,'hedge'],[palette.plaster,'plaster'],
  [palette.timber,'timber'],[palette.brick,'brick'],[palette.roof,'roof'],
  [palette.wood,'wood'],[palette.floor,'wood'],[0x85634a,'wood'],
  [0x6c6a56,'path'],[0x735640,'bark'],[palette.stone,'stone']
 ]);
 // Retain every original mesh for a real-time comparison and the SVG view.
 for(const obj of grounds[0].children){
  if(obj.userData.replace||!obj.isMesh)continue;
  const m=obj.clone(),color=m.material.color.getHex();
  if(color===0x735640){
   // A log with a slightly irregular cross section and bark along its length.
   const log=new T.CylinderGeometry(1,1,1,22,10);
   const v=log.attributes.position;
   for(let i=0;i<v.count;i++){
    const a=Math.atan2(v.getZ(i),v.getX(i)),t=v.getY(i);
    const r=1+.022*Math.sin(a*7+t)+.021*Math.cos(a*11+t*3)+.024*Math.sin(t*23+a);
    v.setXYZ(i,v.getX(i)*r,t,v.getZ(i)*r+.061*Math.sin(t*6));
   }
   log.computeVertexNormals();m.geometry=log;
  }
  if(m.material.isMeshBasicMaterial){
   if(color===palette.lit)m.material=bulb;
   else if(color===palette.glass)continue;
  }else if(lookup.has(color))m.material=material(lookup.get(color));
  else if(color===palette.trim)m.material=iron;
  area.add(m);
 }
 merge(area);
 const paths=area.children.filter(n=>n.material===material('path'));
 dressManor(area,kit);
 plantGarden(area,kit);
 const lights=poolsOfLight(area),dust=fireflies(area,mobile);
 const shade=new T.ShaderMaterial({transparent:true,depthWrite:false,
  vertexShader:'varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p; void main(){gl_FragColor=vec4(.001,.002,.003,.84*(1.-smoothstep(.36,1.,length(p))));}'});
 for(const [x,y,z,w,d] of [[0,.009,7,3.8,1.17],[-5.45,-.04,7.65,3.2,3.3],[6.2,-.04,7.35,3.2,3.3],[11.6,-.04,12,2.1,1.44]]){
  const patch=new T.Mesh(new T.PlaneGeometry(w,d),shade);
  patch.position.set(x,y,z);patch.rotation.x=-Math.PI*.5;area.add(patch);
 }
 const keyLight=new T.DirectionalLight(0xb7d8ff,2.7);
 keyLight.position.copy(lunarDirection).multiplyScalar(54);
 keyLight.castShadow=true;
 const resolution=mobile?1024:2048;
 keyLight.shadow.mapSize.set(resolution,resolution);
 Object.assign(keyLight.shadow.camera,{left:-34,right:34,top:32,bottom:-32,near:1,far:106});
 keyLight.shadow.camera.updateProjectionMatrix();
 keyLight.shadow.normalBias=.035;keyLight.shadow.bias=-.00043;
 area.add(keyLight,new T.HemisphereLight(0xb4d5ff,0x776b64,1.18));
 const film=makeFilm(type,keyLight,lights.sources);
 const sky=makeSky(),air=new T.FogExp2(0x4d6379,.025);
 const background=scene.background,oldFog=scene.fog;
 const skin=new Map(),swaps=[];
 function dressActor(root){
  root.traverse(obj=>{
   if(!obj.isMesh)return;
   const mat=obj.material;
   if(!mat.isMeshStandardMaterial)return;
   const hex=mat.color.getHex();
   if(!/mottled skin/i.test(mat.name)&&![
    0xb89982,0xc8a58a,0xc3a28a,0xd5a38c,0xa5765d,0xc7926c,0xbf947d,0xaa8b7d,0xb99080,0xa87c72
   ].includes(hex)&&!(mat.vertexColors&&mat.name===''))return;
   if(!skin.has(mat))skin.set(mat,skinMaterial(mat));
   const replacement=skin.get(mat);
   swaps.push([obj,mat,replacement]);
   if(active)obj.material=replacement;
  });
 }
 let active=false,cut=true,previousPreview=false;
 dressActor(handsScene);
 scene.add(area);
 function select(on){
  if(on===active)return;
  active=on;cut=true;
  area.visible=on;
  originals.forEach(n=>n.visible=!on);
  for(const [obj,a,b] of swaps)obj.material=on?b:a;
  scene.background=on?sky:background;
  scene.fog=on?air:oldFog;
  scene.environment=on?sky:null;
  scene.environmentIntensity=on?.58:1;
  renderer.shadowMap.enabled=on;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=!on;
  renderer.shadowMap.needsUpdate=on;
  renderer.toneMappingExposure=on?1.16:1.23;
  document.body.classList.toggle('moonlit',on);
 }
 // Scale the offscreen world only after sustained pressure. HUD is native.
 let prev=-1,frames=0,total=0,scale=1;
 function render(time,preview,backup){
  const delta=time-prev;prev=time;
  if(preview!==previousPreview){cut=true;previousPreview=preview;}
  if(!preview&&!cut&&delta>.002&&delta<=.201){
   frames++;total+=delta;
   if(frames>=45){
    if(total/frames>.038)scale=Math.max(.68,scale-.11);
    if(total/frames<.021)scale=Math.min(1,scale+.05);
    frames=total=0;
   }
  }
  dust.value=time;
  lights.update(camera.position,time);
  keyLight.intensity=backup?3.9:2.7;
  // Retain the spotlight shader when the torch is off.
  if(!lamp.visible||preview)lamp.intensity=0;
  lamp.visible=true;
  mirror.update(renderer,scene,camera,paths,time,cut);
  film(renderer,scene,camera,lamp.intensity/22,time,cut,scale);
  cut=false;
 }
 return {render,select,dressActor};
}
