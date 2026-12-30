import {addGear} from './gear.js';
import {prepareNight} from './night.js';
import * as T from 'three';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {SVGObject,SVGRenderer} from './renderers/SVGRenderer.js';
import {HEIGHT, WALLS, ROOMS, STAIR, LADDER, SHOP, OAKS, LEVELS} from './layout.js';

const palette={
 moss:0x394936,ground:0x3e4b3e,hedge:0x354e38,brick:0x686153,plaster:0x797c6a,timber:0x544a42,
 roof:0x3d4946,wood:0x625445,floor:0x4d4539,trim:0x302f28,stone:0x777a68,gold:0xe2ad60,
 lit:0xffbf72,glass:0xe3a35e,black:0x1a201d,hair:0x241e1e,skin:0xc9a994,chicken:0x927d69
};
const sky=0x596c68;
const noise=()=>{
 let state=541;
 return ()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
};
function surface(kind){
 const cv=document.createElement('canvas');
 cv.width=cv.height=128;
 const g=cv.getContext('2d'), random=noise();
 g.fillStyle='#eee8df';g.fillRect(0,0,128,128);
 for(let i=0;i<850;i++){
  const shade=160+Math.floor(random()*82);
  g.fillStyle='rgba('+shade+','+shade+','+shade+','+(.07+random()*.23)+')';
  g.fillRect(random()*128,random()*128,1+random()*5,1+random()*4);
 }
 if(kind==='brick')for(let y=0;y<=128;y+=16){
  g.fillStyle='#999790';g.fillRect(0,y,128,1);
  for(let x=y%32===0?0:-16;x<128;x+=32)g.fillRect(x,y,1,16);
 }
 if(kind==='wood')for(let y=0;y<=128;y+=16){
  g.fillStyle='#937d60';g.fillRect(0,y,128,1.5);
  for(let i=0;i<12;i++){g.fillStyle='#7768513a';g.fillRect(random()*128,y+random()*15,12+random()*40,.7);}
 }
 const t=new T.CanvasTexture(cv);
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;
 return t;
}
export function createWorld(host){
 let renderer, software=false;
 try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}
 catch{renderer=new SVGRenderer();renderer.setQuality('low');software=true;}
 renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia('(pointer:coarse)').matches?1.32:1.55));
 if(!software){renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.23;}
 host.append(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color(sky);
 if(!software)scene.fog=new T.FogExp2(sky,.032);
 const camera=new T.PerspectiveCamera(73,1,.06,93);
 camera.rotation.order='YXZ';
 scene.add(camera);
 scene.add(new T.HemisphereLight(0xaabec8,0x444332,software?1.5:1.58));
 const moon=new T.DirectionalLight(0xdef5ff,software?1.0:1.55);moon.position.set(-12,24,-18);scene.add(moon);
 const material=new Map();
 const textures=software?{}:{brick:surface('brick'),wood:surface('wood'),ground:surface('ground')};
 function mat(color, emissive=false,texture=''){
  const key=[color,emissive,texture].join('/');
  if(!material.has(key))material.set(key,emissive||software?
   new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,map:textures[texture]??null,roughness:.92,metalness:0}));
  return material.get(key);
 }
 const boxGeom=new T.BoxGeometry(),sphereGeom=new T.SphereGeometry(1,software?7:14,software?5:9);
 const cylinder=new T.CylinderGeometry(1,1,1,software?6:10);
 const cone=new T.ConeGeometry(1,1,software?5:9);
 function mesh(parent,geo,color,x,y,z,sx,sy,sz,glow=false,texture=''){
  const obj=new T.Mesh(geo,mat(color,glow,texture));
  obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);parent.add(obj);return obj;
 }
 function box(group,x,y,z,w,h,d,c,glow=false,tx=''){return mesh(group,boxGeom,c,x,y,z,w,h,d,glow,tx);}
 function ball(group,x,y,z,a,b,c,col,glow=false){return mesh(group,sphereGeom,col,x,y,z,a,b,c,glow);}
 function stick(group,a,b,r,c,shape=cylinder){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start);
  const mid=start.lerp(end,.5), obj=mesh(group,shape,c,mid.x,mid.y,mid.z,r,dir.length(),r);
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return obj;
 }
 function glassSign(text,w,h,x,y,z,rotation=0){
  if(software){
   const node=document.createElementNS('http://www.w3.org/2000/svg','text');
   node.setAttribute('text-anchor','middle');node.setAttribute('fill','#ffe1a9');node.setAttribute('font-size','12');
   node.setAttribute('font-family','Georgia');node.textContent=text;
   const sign=new SVGObject(node);sign.position.set(x,y,z);scene.add(sign);
   return;
  }
  const cv=document.createElement('canvas');cv.width=512;cv.height=128;
  const c=cv.getContext('2d');c.fillStyle='#282c25';c.fillRect(0,0,512,128);
  c.strokeStyle='#caa174';c.lineWidth=5;c.strokeRect(9,9,494,110);
  c.font='small-caps 66px Georgia';c.fillStyle='#f6d7a2';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,67,460);
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));
  sign.position.set(x,y,z);sign.rotation.y=rotation;scene.add(sign);
 }
 const random=noise();
 const stageStart=new Set(scene.children);
 if(!software){
  const ground=box(scene,0,-.17,0,94,.25,94,palette.ground,false,'ground');
  const groundTex=textures.ground;groundTex.repeat.set(39,39);ground.material.roughness=1;
 }else{
  const tile=new T.PlaneGeometry(4.01,4.01);
  for(let x=-32;x<32;x+=4)for(let z=-32;z<32;z+=4){
   const patch=mesh(scene,tile,((x+z)/4)%2?0x414f41:palette.ground,x+2,-.038,z+2,1,1,1);
   patch.rotation.x=-Math.PI/2;patch.renderOrder=-3;
  }
 }
 for(const [x,z,w,d] of [[0,15.7,3.2,28.9],[-11,15.1,19,2.5],[11,16.1,18.5,2.4],[17,7.4,2.1,14],[-21,16.1,2.1,5.2],[22,17.4,2.1,3.7]]){
  const nx=Math.ceil(w/3),nz=Math.ceil(d/3);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const path=box(scene,x-w/2+w*(i+.5)/nx,-.017,z-d/2+d*(j+.5)/nz,w/nx+.012,.042,d/nz+.012,0x6c6a56,false,'wood');
   if(software)path.renderOrder=-2;
  }
 }
 for(const wall of LEVELS[0].walls){
  if(wall.kind==='fixture')continue;
  const {x1,x2,z1,z2,height,kind,level}=wall,w=x2-x1,d=z2-z1;
  const x=(x1+x2)/2,z=(z1+z2)/2,y=level*HEIGHT;
  const thick=kind==='hedge'?.83:0;
  box(scene,x,y+height/2,z,Math.max(w,thick),height,Math.max(d,thick),palette[kind],false,kind==='hedge'?'ground':'brick');
  if(kind==='hedge'){
   const long=w>d;
   const n=Math.ceil(Math.max(w,d)/(software?3.4:1.6));
   for(let i=0;i<n;i++){
    const shift=(i+.5)/n-.5;
    const g=[0x3b553c,0x435d43,0x3e5740][i%3];
    ball(scene,x+(long?w*shift:0),height-.09,z+(long?0:d*shift),long?Math.max(w/n,.7):.55,.36,long?.56:Math.max(d/n,.7),g).userData.replace=true;
   }
  }else{
   box(scene,x,y+.11,z,w+.025,.19,d+.025,palette.trim);
   if(kind==='brick')box(scene,x,y+height-.13,z,w+.09,.17,d+.09,palette.stone);
  }
 }
 for(const room of ROOMS){
  const {x,z,w,d,kind}=room, front=z+d/2;
  const floor=box(scene,x,.035,z,w,.09,d,palette.floor,false,'wood');
  if(software)floor.renderOrder=-1;
  const doorW=kind==='manor'?3.2:2.1;
  box(scene,x,2.86,front,doorW,.88,.27,palette[kind==='manor'?'brick':'timber']);
  for(const side of [-1,1])box(scene,x+side*(doorW*.5),1.32,front+.045,.19,2.68,.35,palette.stone);
  box(scene,x,2.61,front+.04,doorW+.22,.25,.35,palette.stone);
  glassSign(kind==='manor'?'Spökhuset':kind==='shop'?'Nattbutiken':'Trädgårdsstugan',doorW+1,.55,x,3.06,front+.212);
  if(kind==='manor'){
   box(scene,0,2.92,z-d/2,2.2,.76,.27,palette.brick,false,'brick');
   for(const xw of [-1.1,1.1])box(scene,xw,1.32,z-d/2,.19,2.68,.35,palette.stone);
   for(const xw of [-7,-3.9,3.9,7])for(const y of [1.52,4.65])windowAt(xw,y,front+.17,1.05,1.72);
   for(const xw of [-9.35,9.35]){
    box(scene,xw,4.95,front-.03,1,9.9,2.1,palette.brick,false,'brick');
    mesh(scene,cone,palette.roof,xw,10.41,front-.03,1.23,1.51,1.25);
    windowAt(xw,7.65,front+1.05,.48,1.35);
   }
   mansard(x,6.55,z,w+1,d+.8,4.0);
   for(const [xc,zc] of [[-6,-12],[6,-12]])box(scene,xc,9.25,zc,.8,2.7,.9,palette.brick,false,'brick');
  }else{
   mansard(x,3.15,z,w+.8,d+.8,2.1);
   for(const side of [-1,1])windowAt(x+side*(w/2-1.28),1.53,front+.163,.83,1.29);
  }
 }
 function mansard(x,y,z,w,d,h){
  const vertices=[-w/2,0,-d/2,w/2,0,-d/2,w/2,0,d/2,-w/2,0,d/2,-w*.31,h,0,w*.31,h,0];
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setIndex([0,4,5,0,5,1,3,2,5,3,5,4,0,3,4,1,5,2]);geo.computeVertexNormals();
  const roof=new T.Mesh(geo,mat(palette.roof));roof.material.side=T.DoubleSide;roof.position.set(x,y,z);scene.add(roof);
  stick(scene,[x-w*.31,y+h,z],[x+w*.31,y+h,z],.085,palette.trim);
 }
 function windowAt(x,y,z,w,h){
  box(scene,x,y,z,w+.17,h+.15,.11,palette.trim);
  box(scene,x,y,z+.065,w,h,.025,palette.glass,true);
  box(scene,x,y,z+.085,.065,h,.035,palette.trim);
  box(scene,x,y+.06,z+.085,w,.065,.035,palette.trim);
  box(scene,x,y-h*.5-.045,z+.08,w+.23,.12,.26,palette.stone);
 }
 const floorY=HEIGHT-.11;
 function upperFloor(x1,x2,z1,z2){box(scene,(x1+x2)/2,floorY,(z1+z2)/2,x2-x1,.2,z2-z1,palette.floor,false,'wood');}
 upperFloor(-9.9,9.9,-16.9,STAIR.z1);
 upperFloor(-9.9,9.9,STAIR.z2,.9);
 upperFloor(-9.9,STAIR.x1,STAIR.z1,STAIR.z2);
 upperFloor(STAIR.x2,9.9,STAIR.z1,LADDER.z-.5);
 upperFloor(STAIR.x2,9.9,LADDER.z+.52,STAIR.z2);
 upperFloor(STAIR.x2,LADDER.x-.46,LADDER.z-.5,LADDER.z+.52);
 upperFloor(LADDER.x+.46,9.9,LADDER.z-.5,LADDER.z+.52);
 const stairWidth=STAIR.x2-STAIR.x1,stairRun=STAIR.z2-STAIR.z1;
 for(let i=0;i<17;i++){
  const tread=(i+1)*HEIGHT/17;
  box(scene,(STAIR.x1+STAIR.x2)/2,(tread-.1)/2,STAIR.z2-(i+.5)*stairRun/17,stairWidth,tread-.1,stairRun/17+.012,palette.wood,false,'wood');
 }
 for(const x of [STAIR.x1+.04,STAIR.x2-.04]){
  stick(scene,[x,.95,STAIR.z2],[x,HEIGHT+.95,STAIR.z1],.055,palette.wood);
  for(let i=0;i<=4;i++){
   stick(scene,[x,i*HEIGHT/4,STAIR.z2-i*stairRun/4],[x,i*HEIGHT/4+.93,STAIR.z2-i*stairRun/4],.042,palette.wood);
  }
 }
 for(const x of [LADDER.x-.35,LADDER.x+.35])stick(scene,[x,0,LADDER.z+.38],[x,HEIGHT+.48,LADDER.z-.38],.065,palette.wood);
 for(let i=0;i<10;i++)box(scene,LADDER.x,.27+i*.34,LADDER.z+.33-i*.07,.76,.055,.11,palette.stone);
 for(const [x,z,h] of [[SHOP.x,SHOP.z,1],[21,10,1],[-5,-13,1],[-7,-15,4.3],[7,-12,4.3],[-7,-1,1]]){
  box(scene,x,h-.4,z,2.4,.95,.73,palette.wood,false,'wood');
  box(scene,x,h+.08,z,2.54,.13,.86,palette.stone);
 }
 for(const [x,z,y] of [[-2,2.6,2.45],[2,2.6,2.45],[-22.59,14.9,2.8],[23.59,16.7,2.8],[-4,-6,2.66],[5,-13,2.62],[-5,-11,5.83],[4.5,-6,5.83],[26,6,2.95],[-3,29,2.9],[3,29,2.9]]){
  stick(scene,[x,y>4?HEIGHT:0,z],[x,y,z],.075,palette.trim);
  box(scene,x,y,z,.25,.42,.25,palette.lit,true);
  mesh(scene,cone,palette.trim,x,y+.28,z,.23,.26,.23);
  if(!software&&y<4){
   const light=new T.PointLight(0xffae67,5.8,8.8,1.6);light.position.set(x,y,z);scene.add(light);
  }
 }
 const forestStart=scene.children.length;
 for(let i=0;i<(software?18:36);i++){
  const x=(i%2===0?-1:1)*(20+random()*17),z=-36+random()*68;
  if((x>13&&z<7&&z>-19)||(x>16&&z>6&&z<20)||(x<-15&&z>5&&z<18))continue;
  const h=3+random()*4;
  stick(scene,[x,0,z],[x+.22,h*.9,z],.15,palette.wood);
  for(let j=0;j<3;j++)mesh(scene,cone,[0x3d5141,0x435644,0x465e49][j],x,h*.58+j*.83,z,1.48-j*.22,2.9,1.42-j*.2);
 }
 for(const tree of scene.children.slice(forestStart))tree.userData.replace=true;
 for(const [x,z] of OAKS){
  stick(scene,[x,0,z],[x,4,z],.32,palette.wood).userData.replace=true;
  mesh(scene,cone,0x3d5141,x,4.2,z,1.65,4.1,1.6).userData.replace=true;
 }
 const grounds=LEVELS.map(()=>new T.Group());
 const stageSkies=[sky,0x4b5553,0x22242d];
 for(const child of [...scene.children]){
  if(!stageStart.has(child)&&!child.isLight)grounds[0].add(child);
 }
 for(const [index,level] of LEVELS.entries()){
  const area=grounds[index];
  scene.add(area);
  area.visible=index===0;
  if(index){
   const dark=index===2;
   const floor=box(area,0,-.14,0,24,.27,24,dark?0x42454e:0x494a3f,false,'ground');
   if(software)floor.renderOrder=-3;
   for(const {x1,x2,z1,z2,height} of level.walls){
    const x=(x1+x2)/2,z=(z1+z2)/2,w=x2-x1,d=z2-z1;
    box(area,x,height/2,z,w,height,d,dark?0x585766:0x626458,false,'brick');
    box(area,x,height,z,w+.10,.14,d+.10,dark?0x353442:0x3c4238);
   }
   if(dark){
    box(area,0,3.42,0,24,.22,24,0x32323c,false,'brick');
    for(const z of [-8,-3,2,7])box(area,0,3.18,z,23.2,.27,.30,0x3d3237,false,'wood');
   }
   const markers=dark?[[-4.8,7.5],[8.4,3.4],[-8.8,-4.3],[2,-9.5]]:[[-9,7.6],[-7,7.3],[7,4.9],[8.2,-2],[-8.7,-8.5]];
   for(const [x,z] of markers){
    box(area,x,.37,z,.56,.75,.21,0x72736d,false,'brick');
    if(!dark)ball(area,x,.75,z,.28,.19,.109,0x72736d);
    if(dark||x<0){
     box(area,x,.98,z,.18,.20,.18,0xffa556,true);
     ball(area,x,1.13,z,.045,.09,.045,0xffcf75,true);
    }
   }
  }
  for(const b of level.obstacles){
   if(b.kind==='timber'){
    stick(area,[b.x-b.w/2,b.height/2,b.z],[b.x+b.w/2,b.height/2,b.z],b.height/2,0x735640);
    for(const sign of [-1,1]){
     stick(area,[b.x+sign*b.w/2,b.height/2,b.z],[b.x+sign*(b.w/2+.014),b.height/2,b.z],b.height*.385,0xa58663);
    }
   }else{
    box(area,b.x,b.height/2,b.z,b.w,b.height,b.d,b.kind==='crate'?0x85634a:0x77776b,false,b.kind==='crate'?'wood':'brick');
    box(area,b.x,b.height-.04,b.z,b.w+.035,.08,b.d+.035,0xa39176);
    if(b.kind==='crate')for(const sign of [-1,1]){
     box(area,b.x+sign*b.w*.34,b.height/2,b.z+b.d/2,.075,b.height,.035,0xb0906d);
    }
   }
  }
 }
 let levelIndex=0;
 function showLevel(index){
  grounds[levelIndex].visible=false;
  levelIndex=index;
  grounds[index].visible=true;
  updateLook();
  if(!night){
   scene.background.setHex(stageSkies[index]);
   if(scene.fog)scene.fog.color.setHex(stageSkies[index]);
  }
  const {exit}=LEVELS[index];
  gate.position.set(exit.x,0,exit.gateZ);
 }
 const gate=new T.Group();scene.add(gate);gate.position.set(LEVELS[0].exit.x,0,LEVELS[0].exit.gateZ);
 for(const x of [-1.95,1.95])box(gate,x,1.5,0,.36,3,.44,palette.stone);
 const bars=new T.Group();gate.add(bars);
 for(let i=-5;i<=5;i++){
  const h=2.32-.075*Math.abs(i);
  box(bars,i*.31,h/2+.24,0,.07,h,.07,palette.trim);
  mesh(bars,cone,palette.trim,i*.31,h+.33,0,.065,.23,.065);
 }
 for(const y of [.56,1.58])box(bars,0,y,0,3.4,.07,.09,palette.trim);
 const gateLamp=ball(gate,0,2.96,0,.22,.22,.13,palette.gold,true);
 const collectibles=[
  ...LEVELS.flatMap((level,stage)=>[
   ...level.keys.map(key=>({...key,key:true,stage})),
   ...level.coins.map(([x,z,y],i)=>({id:'coin'+stage+'-'+i,x,z,y,key:false,stage}))
  ])
 ].map(p=>{
  const node=new T.Group();scene.add(node);node.position.set(p.x,p.y+.73,p.z);
  if(p.key){
   const ring=new T.Mesh(new T.TorusGeometry(.12,.039,5,12),mat(palette.gold,true));node.add(ring);ring.position.x=-.16;
   box(node,.04,0,0,.27,.063,.063,palette.gold,true);box(node,.12,-.038,0,.05,.115,.06,palette.gold,true);
   ball(node,0,0,0,.28,.25,.047,0xffbd63).material = new T.MeshBasicMaterial({color:0xffbf63,transparent:true,opacity:.16,depthWrite:false});
  }else{
   const coin=mesh(node,cylinder,palette.gold,0,0,0,.107,.026,.107,true);coin.rotation.x=Math.PI/2;
  }
  node.visible=p.stage===0;
  return {...p,node};
 });
 function momoSkull(head){
  // Cross-sections from chin to crown, with a flatter face and a rounded back.
  const rings=[
   [-.154,.030,.032,.11],[-.135,.135,.114,.09],[-.088,.206,.157,.083],
   [-.020,.249,.189,.074],[.066,.277,.223,.059],[.155,.300,.246,.038],
   [.253,.339,.260,.012],[.352,.376,.270,-.019],[.456,.390,.268,-.039],
   [.570,.377,.261,-.056],[.675,.346,.239,-.066],[.764,.296,.208,-.072],
   [.829,.235,.164,-.080],[.881,.151,.126,-.083],[.912,.039,.040,-.084]
  ];
  const slices=software?26:48, positions=[], colors=[], indices=[];
  const base=new T.Color(0xb28c7f), shadow=new T.Color(0x76505a), warm=new T.Color(0xb28676);
  const bell=(d,w)=>Math.exp(-((d/w)**2));
  for(const [ring,[y,w,d,offset]] of rings.entries()){
   for(let i=0;i<slices;i++){
    const angle=i*Math.PI*2/slices, side=Math.sin(angle), forward=Math.cos(angle);
    const x=w*side, front=Math.max(0,forward);
    const socket=bell(Math.abs(x)-.166,.098)*bell(y-.437,.106)*front**2;
    const cheek=bell(Math.abs(x)-.190,.087)*bell(y-.259,.083)*front;
    const bridge=bell(x+.024,.062)*bell(y-.336,.144)*front**5;
    const z=offset+d*Math.sign(forward)*Math.abs(forward)**(forward>0?.73:1)+
     cheek*.062+bridge*.119-socket*.037;
    positions.push(x,y,z);
    const variation=.955+.033*Math.sin(i*7.14+ring*3.82)+.032*forward+.07*cheek;
    const color=base.clone().lerp(warm,cheek*.35).lerp(shadow,Math.min(.56,socket*.55+Math.max(0,-forward)*.19)).multiplyScalar(variation);
    colors.push(color.r,color.g,color.b);
    if(ring+1<rings.length){
     const a=ring*slices+i,b=ring*slices+(i+1)%slices;
     indices.push(a,b,b+slices,a,b+slices,a+slices);
    }
   }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const material=software?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.86});
  head.add(new T.Mesh(geo,material));
 }
 function curveOn(parent,points,radius,color,segments=10){
  const curve=new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)));
  return mesh(parent,new T.TubeGeometry(curve,software?Math.min(segments,6):segments,radius,software?4:6,false),
   color,0,0,0,1,1,1);
 }
 function momo(){
  const g=new T.Group();g.visible=false;scene.add(g);
  const legs=[], skin=0xaa8b7d, sienna=0x765b51, scale=0x998073;
  for(const side of [-1,1]){
   const leg=new T.Group();leg.position.set(side*.28,1.22,0);g.add(leg);legs.push(leg);
   ball(leg,0,-.105,-.038,.18,.27,.185,0x8a7265);
   stick(leg,[0,.08,-.02],[side*.068,-.48,-.16],.115,sienna);
   stick(leg,[side*.068,-.46,-.16],[side*.075,-1.13,.038],.081,sienna);
   for(let i=0;i<9;i++){
    const y=-.49-i*.067,z=-.139+i*.0185;
    ball(leg,side*.07,y,z,.087-i*.001,.024,.086-i*.001, i%3?scale:0x897063);
   }
   ball(leg,side*.07,-1.14,.05,.112,.07,.11,scale);
   for(const [i,dx] of [-.195,-.062,.068,.191].entries()){
    const f=side*.071+dx, step=.331-Math.abs(i-1.5)*.055;
    const toe=[f,-1.182,step],knuckle=[f*.8,-1.157,.184];
    stick(leg,[side*.071,-1.13,.06],knuckle,.048,sienna);
    stick(leg,knuckle,toe,.037,scale);
    ball(leg,...knuckle,.042,.036,.045,scale);
    stick(leg,toe,[f+.012,-1.205,step+.08],.027,0x302727);
    stick(leg,[f+.012,-1.205,step+.08],[f+.02,-1.218,step+.131],.021,0x261d21,cone);
   }
  }
  ball(g,0,1.15,-.18,.43,.38,.34,0x78615b);
  ball(g,0,1.53,-.037,.405,.49,.329,skin);
  ball(g,-.29,1.48,-.116,.16,.28,.22,0x91766c);
  ball(g,.29,1.49,-.15,.16,.27,.20,0x8d7268);
  stick(g,[0,1.51,-.04],[.015,2.27,.145],.153,skin);
  const head=new T.Group();head.position.set(.015,2.17,.17);g.add(head);
  ball(head,0,.493,-.256,.389,.453,.246,0x211b20);
  ball(head,0,.768,-.120,.343,.174,.262,0x211b20);
  momoSkull(head);
  const eyes=[];
  for(const [x,y,z,r] of [[-.16,.451,.234,.123],[.157,.427,.224,.141]]){
   ball(head,x,y,z-.023,r*1.25,r*1.25,.065,0x61434e);
   ball(head,x,y-.006,z+.018,r*1.09,r*1.07,.074,0x3e2a34);
   ball(head,x,y,z+.062,r,r*1.005,r*.74,0xbeb9a6);
   const iris=new T.Group();iris.position.set(x-.023,y-.004,z+.062+r*.71);head.add(iris);
   ball(iris,0,0,0,r*.53,r*.55,.018,0x6b655e);
   ball(iris,-.003,0,.015,r*.34,r*.39,.013,0x1a1718);
   ball(iris,-.020,.025,.026,.015,.017,.008,0xe6ddc7);
   ball(iris,.019,-.020,.019,.007,.008,.004,0xaead9d);
   eyes.push({iris,x:x-.023,y:y-.004});
   curveOn(head,[[x-r,y-.029,z+.047],[x-r*.76,y+r*.74,z+.087],[x,y+r*.99,z+.101],
    [x+r*.7,y+r*.68,z+.088],[x+r,y-.005,z+.059]],.013,0x50333d);
   curveOn(head,[[x-r*.98,y-.021,z+.060],[x-r*.56,y-r*.79,z+.089],[x,y-r*.98,z+.096],
    [x+r*.7,y-r*.65,z+.081],[x+r,y-.011,z+.059]],.010,0x78535a);
  }
  ball(head,-.031,.260,.356,.077,.083,.077,0xb99080).rotation.z=.14;
  for(const side of [-1,1]){
   ball(head,-.032+side*.039,.224,.390,.029,.025,.031,0xa87c72);
   ball(head,-.032+side*.033,.218,.416,.013,.016,.008,0x4e3035).rotation.z=side*-.30;
  }
  const grin=new T.Group();head.add(grin);grin.position.set(0,.109,.259);
  const smile=[[-.261,.067,-.089],[-.205,.004,-.025],[-.112,-.040,.024],[-.006,-.047,.043],
   [.095,-.027,.032],[.191,.025,-.005],[.270,.114,-.060]];
  curveOn(grin,smile,.028,0x2e171d,16);
  curveOn(grin,smile.map(([x,y,z])=>[x,y-.022*Math.sqrt(1-(x/.28)**2),z+.003]),.016,0xa16b69,16);
  for(const [x,y,z] of [smile[0],smile.at(-1)]){
   ball(grin,x,y,z,.025,.019,.013,0x573238).rotation.z=Math.sign(x)*.5;
  }
  const strands=[];
  for(const side of [-1,1])for(let i=0;i<(software?8:19);i++){
   const phase=(i/(software?8:19))*.99;
   const x=side*(.264+.15*phase), z=.12-.34*phase;
   const lock=new T.Group();head.add(lock);lock.position.set(x,.707+.10*Math.sin(phase*2.6),z);
   const len=1.63+.32*Math.sin(i*5.15)+.14*Math.cos(i*2.34);
   const t1=[side*(.059+phase*.02),-.57,-.045];
   const t2=[side*(.026+.12*Math.sin(i*1.42)),-len,.035*Math.cos(i)];
   const curve=new T.CatmullRomCurve3([new T.Vector3(),new T.Vector3(...t1),new T.Vector3((t1[0]+t2[0])*.52,-len*.73,-.015),new T.Vector3(...t2)]);
   mesh(lock,new T.TubeGeometry(curve,software?5:11,.022+(i%5)*.004,software?4:6,false),
    [0x211d23,0x2a2226,0x382b2b,0x18181d][i%4],0,0,0,1,1,1);
   strands.push(lock);
  }
  for(let i=0;i<12;i++){
   const side=i<7?-1:1,u=(i%7)/6;
   const x=side*(.022+.245*u), tip=side*(.095+.256*u);
   curveOn(head,[[x*.57,.876-.053*u,.035],[x*.86,.836-.071*u,.204],
    [x,.736-.085*u,.276],[tip,.676-.19*u,.229+.017*Math.sin(i*2.4)]],
    .010+.010*u,[0x1e171d,0x261e25,0x33282f][i%3],9);
  }
  const model={g,head,legs,strands,eyes,grin,character:null};
  const source=software?'momo-character-compat.glb':'momo-character.glb';
  new GLTFLoader().load(new URL(source,import.meta.url).href,({scene:character})=>{
   const controls=[];
   character.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const morph=mesh.morphTargetDictionary;
    if(morph)controls.push({weights:mesh.morphTargetInfluences,morph});
    if(software)mesh.material=new T.MeshBasicMaterial({vertexColors:true});
   });
   night?.dressActor(character);
   character.scale.setScalar(1.53);
   character.position.y=-.004;
   g.clear();
   g.add(character);
   model.character={root:character,controls,gait:0};
  },undefined,error=>console.warn('Momos GLB kunde inte läsas.',error));
  night?.dressActor(g);
  return model;
 }
 const people={
  ester:{skin:0xd5a38c,hair:0x5a3528,iris:0x5b705b,width:.132,chin:.104,style:'long',pants:0x303b37},
  noel:{skin:0xa5765d,hair:0x241e1c,iris:0x503526,width:.14,chin:.114,style:'curls',pants:0x292e39},
  tam:{skin:0xc7926c,hair:0x292221,iris:0x35251b,width:.147,chin:.119,style:'part',pants:0x353932},
  merchant:{skin:0xbf947d,hair:0x716a64,iris:0x526e77,width:.148,chin:.122,style:'cap',pants:0x3d3931}
 };
 function person(color,id){
  const p=people[id],c=new T.Color(color).getHex(),g=new T.Group();scene.add(g);
  const shade=(hex,light)=>new T.Color(hex).multiplyScalar(light).getHex();
  const skinShade=shade(p.skin,.78),lip=shade(p.skin,.66),clothShade=shade(c,.65);
  const legs=[-.135,.135].map(x=>{
   const q=new T.Group();g.add(q);q.position.set(x,.73,0);
   ball(q,0,-.19,0,.101,.25,.11,p.pants);
   ball(q,0,-.47,.01,.082,.21,.087,p.pants);
   ball(q,0,-.683,.062,.105,.062,.153,0x242522);return q;
  });
  ball(g,0,.79,0,.24,.128,.14,p.pants);
  ball(g,0,1.047,0,.252,.352,.151,c);
  ball(g,0,1.18,0,.275,.19,.146,c);
  ball(g,0,1.328,0,.099,.043,.086,clothShade);
  ball(g,0,1.354,0,.076,.13,.074,p.skin);
  const arms=[-1,1].map(side=>{
   const arm=new T.Group();g.add(arm);arm.position.set(side*.233,1.228,0);
   ball(arm,side*.039,-.093,0,.091,.174,.095,c).rotation.z=side*.18;
   ball(arm,side*.075,-.308,.018,.064,.144,.061,c).rotation.z=side*.077;
   ball(arm,side*.083,-.426,.032,.062,.034,.057,clothShade);
   ball(arm,side*.084,-.489,.041,.047,.072,.05,p.skin);
   ball(arm,side*.048,-.477,.07,.024,.043,.026,p.skin);
   return arm;
  });
  const face=new T.Group();g.add(face);face.position.set(0,1.51,0);
  ball(face,0,.039,-.019,p.width,.154,.138,p.skin);
  ball(face,0,-.051,.024,p.chin,.108,.113,p.skin);
  ball(face,0,-.123,.063,p.chin*.62,.04,.068,p.skin);
  for(const side of [-1,1]){
   const x=side*p.width*.42;
   ball(face,side*(p.width-.003),-.021,-.007,.029,.049,.031,p.skin);
   ball(face,side*(p.width+.017),-.021,.011,.009,.027,.014,skinShade);
   ball(face,x*1.12,-.041,.096,.058,.049,.042,p.skin);
   ball(face,x,.023,.123,.036,.022,.017,skinShade);
   ball(face,x,.020,.134,.03,.014,.012,0xd7c1a9);
   ball(face,x+side*.001,.019,.145,.0125,.013,.004,p.iris);
   ball(face,x+side*.001,.019,.149,.0054,.008,.002,0x211d1c);
   ball(face,x-.004,.024,.151,.003,.003,.0015,0xe3cfb9);
   ball(face,x,.035,.132,.031,.007,.009,skinShade);
   ball(face,x,.055,.123,.037,.0075,.011,p.hair).rotation.z=side*-.13;
   ball(face,side*.017,-.039,.152,.012,.011,.012,p.skin);
   ball(face,side*.013,-.046,.159,.0065,.004,.004,skinShade);
  }
  ball(face,0,.001,.130,.019,.045,.027,p.skin).rotation.x=-.16;
  ball(face,0,-.032,.153,.021,.017,.022,p.skin);
  const mouth=new T.Group();face.add(mouth);mouth.position.set(0,-.081,.131);
  ball(mouth,0,0,0,.041,.009,.011,0x573631);
  ball(mouth,0,.009,-.003,.036,.009,.011,lip);
  ball(mouth,0,-.01,-.002,.036,.009,.012,shade(p.skin,.86));
  ball(face,0,.122,-.036,p.width*1.025,.087,.137,p.hair);
  ball(face,0,.026,-.085,p.width*1.02,.128,.075,p.hair);
  if(p.style==='long'){
   for(const side of [-1,1]){
    ball(face,side*.119,-.112,-.02,.037,.209,.098,p.hair).rotation.z=side*.115;
    for(let i=0;i<4;i++)ball(face,side*(.041+i*.022),.134-i*.008,.078-i*.006,.025,.06+i*.007,.043,shade(p.hair,.85+i*.09)).rotation.z=side*(.28+i*.13);
   }
  }else if(p.style==='curls'){
   for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9;
    ball(face,Math.sin(a)*.101,.147+Math.sin(i*2)*.012,Math.cos(a)*.097-.026,.052,.048,.058,shade(p.hair,.9+(i%3)*.13));
   }
  }else if(p.style==='part'){
   ball(face,-.041,.129,.07,.095,.048,.062,p.hair).rotation.z=.23;
   ball(face,.086,.108,.058,.049,.049,.063,shade(p.hair,1.2)).rotation.z=-.41;
  }else{
   for(const side of [-1,1])ball(face,side*.021,-.059,.143,.025,.009,.009,p.hair).rotation.z=-side*.24;
   ball(face,0,.151,-.029,.153,.065,.145,0x645a47);
   ball(face,0,.112,.081,.145,.014,.111,0x524937);
  }
  night?.dressActor(g);
  return {g,legs,arms,face,mouth};
 }
 const handsScene=new T.Scene();
 const handsCamera=new T.PerspectiveCamera(54,1,.035,4);
 const handRoot=new T.Group();handsScene.add(handRoot);
 handsScene.add(new T.HemisphereLight(0xf9e4c9,0x7f6c57,2.9));
 const tools=new Map();
 function fingers(x,y,z,right=false){
  const hand=new T.Group();hand.position.set(x,y,z);hand.rotation.y=right?-.12:.12;handRoot.add(hand);
  stick(hand,[right?.077:-.077,-.16,.21],[0,-.018,.03],.071,0x394944);
  ball(hand,0,0,0,.064,.044,.098,0xb89982);
  for(let i=0;i<4;i++)ball(hand,-.039+i*.023,.012,-.071,.016,.026,.058-i*.005,0xc8a58a);
  ball(hand,right?-.05:.05,.031,.013,.026,.026,.058,0xc3a28a);
  return hand;
 }
 const left=fingers(-.21,-.231,-.69),right=fingers(.232,-.235,-.67,true);
 const torch=new T.Group();torch.position.set(-.006,.039,-.072);left.add(torch);
 stick(torch,[0,0,.048],[0,0,-.167],.04,0x363c35);
 stick(torch,[0,0,-.113],[0,0,-.187],.059,0x575b45);
 stick(torch,[0,0,-.185],[0,0,-.191],.044,0xffdfa6);
 for(const [id,c,w,len] of [['foam',0xc1884d,.075,.23],['pulse',0x748ea6,.077,.27],['flare',0xad7867,.085,.23],['bell',0x9f8360,.078,.15]]){
  const t=new T.Group();t.position.set(.003,.043,-.066);right.add(t);tools.set(id,t);
  if(id==='bell'){
   mesh(t,cone,c,0,.022,-.045,.065,.11,.065);
   ball(t,0,.074,-.045,.026,.032,.026,0xc3a075);
  }else{
   box(t,0,.029,.016,w,.068,.095,0x394748);
   box(t,0,.045,-.076,w,.07,len,c);
   stick(t,[0,.047,-.13],[0,.047,-len-.015],.034,0xe5ab69);
   ball(t,0,.047,-len-.021,.035,.034,.01,0xffc685,true);
   box(t,0,.093,-.048,.025,.013,.1,0xadbeaa);
  }
 }
 const sparkGeo=new T.IcosahedronGeometry(.026);
 const particles=Array.from({length:36},()=>{
  const particle=new T.Mesh(sparkGeo,new T.MeshBasicMaterial({transparent:true,depthWrite:false}));
  scene.add(particle);particle.visible=false;
  return {particle,start:-Infinity};
 });
 const traces=Array.from({length:4},()=>{
  const beam=box(scene,0,0,0,.017,1,.017,0xffcea0,true);
  beam.material=new T.MeshBasicMaterial({transparent:true,depthWrite:false});
  beam.visible=false;return {beam,start:-Infinity};
 });
 const muzzle=new T.Group();right.add(muzzle);
 for(let i=0;i<6;i++){
  const blade=mesh(muzzle,cone,i%2?0xffb769:0xffeacf,0,0,0,.026,.145,.029,true);
  blade.rotation.z=i*Math.PI/3;
 }
 ball(muzzle,0,0,0,.062,.043,.056,0xffedc5,true);
 const muzzleLight=new T.PointLight(0xffc182,0,7,1.3);camera.add(muzzleLight);
 let latestShot=-Infinity,lastKind='foam',traceIndex=0,particleIndex=0;
 const shotColors={foam:0xffc57a,pulse:0x99dff0,long:0xe4beff,flare:0xff9869,bell:0xcaa8ef};
 function resetShots(){
  latestShot=-Infinity;
  for(const p of particles){p.start=-Infinity;p.particle.visible=false;}
  for(const t of traces){t.start=-Infinity;t.beam.visible=false;}
 }
 function shot(player,impact,kind,struck,at){
  latestShot=at;lastKind=kind;
  const side=.22, start=new T.Vector3(player.x+Math.cos(player.yaw)*side,player.y+1.46,player.z-Math.sin(player.yaw)*side);
  const end=new T.Vector3(impact.x,impact.y,impact.z),dir=end.clone().sub(start);
  const color=shotColors[kind],entry=traces[traceIndex++%traces.length];
  entry.start=at;entry.beam.position.copy(start).lerp(end,.5);
  entry.beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize());
  entry.beam.scale.set(kind==='flare'?.036:.019,dir.length(),kind==='flare'?.036:.019);
  entry.beam.material.color.setHex(color);
  if(!impact.hit&&kind!=='bell')return;
  const count=(kind==='flare'||kind==='bell')?15:9;
  for(let i=0;i<count;i++){
   const p=particles[particleIndex++%particles.length];
   p.start=at;p.origin=end.clone().addScaledVector(dir,-.035);p.life=.19+random()*.26;
   p.velocity=new T.Vector3((random()-.5)*4,random()*2.7+.4,(random()-.5)*4);
   p.particle.material.color.setHex(struck?0xfbcbbb:color);
  }
 }
 function shotFrame(t){
  const age=t-latestShot, flash=age>=0&&age<.145;
  muzzle.visible=flash;
  muzzle.position.set(.005,lastKind==='bell'?.075:.094,lastKind==='pulse'||lastKind==='long'?-.365:lastKind==='bell'?-.17:-.322);
  muzzle.scale.setScalar(flash?(2.15-age*10)*(lastKind==='flare'?1.4:1):0);
  if(flash)muzzle.rotation.z=age*14;
  muzzleLight.intensity=flash?12*(1-age/.145):0;
  for(const e of traces){
   const u=(t-e.start)/.13;
   e.beam.visible=u>=0&&u<1;
   if(e.beam.visible)e.beam.material.opacity=.82*(1-u);
  }
  for(const p of particles){
   const dt=t-p.start;
   p.particle.visible=dt>=0&&dt<p.life;
   if(!p.particle.visible)continue;
   p.particle.position.copy(p.origin).addScaledVector(p.velocity,dt);
   p.particle.position.y-=4.15*dt*dt;p.particle.scale.setScalar(1.55-dt/p.life);
   p.particle.material.opacity=1-dt/p.life;
  }
 }
 const lamp=new T.SpotLight(0xffe9bf,software?0:22,19,.58,.55,1.3);
 camera.add(lamp);lamp.position.set(-.16,-.10,.08);const target=new T.Object3D();target.position.set(0,0,-8);camera.add(target);lamp.target=target;
 const motes=[];
 if(!software){
  const pts=[];
  for(let i=0;i<220;i++)pts.push((random()-.5)*66,.3+random()*9,(random()-.5)*66);
  const fog=new T.BufferGeometry();fog.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  const dots=new T.Points(fog,new T.PointsMaterial({color:0xdac297,size:.055,transparent:true,opacity:.48}));
  scene.add(dots);motes.push(dots);
 }
 let night=null,enhanced=true;
 const lookButton=document.getElementById('look');
 if(!software){
  try{night=prepareNight({scene,camera,renderer,grounds,moon,lamp,handsScene,palette,motes});}
  catch(error){console.warn('Byter till originalgrafik',error);}
 }
 const gear=night?addGear({left,right,torch,tools,handsScene}):null;
 const nightOn=()=>night&&enhanced&&levelIndex===0;
 function updateLook(){
  if(!night)return;
  const on=nightOn();
  night.select(on);
  if(!on){
   scene.background.setHex(stageSkies[levelIndex]);
   scene.fog.color.setHex(stageSkies[levelIndex]);
  }
  gear(on);
  handsScene.environment=scene.environment;handsScene.environmentIntensity=.65;
  grounds[0].visible=levelIndex===0&&!on;
  if(lookButton){
   lookButton.hidden=levelIndex!==0;
   lookButton.textContent=on?'Månsken':'Original';
   lookButton.setAttribute('aria-pressed',String(on));
   lookButton.title=on?'Visa originalgrafik':'Visa månsken';
  }
 }
 if(night){
  lookButton?.addEventListener('click',()=>{enhanced=!enhanced;updateLook();});
  updateLook();
 }
 function resize(){
  const w=host.clientWidth||innerWidth,h=host.clientHeight||innerHeight;
  renderer.setSize(w,h);camera.aspect=handsCamera.aspect=w/h;
  camera.fov=w/h<.78?79:73;
  camera.updateProjectionMatrix();handsCamera.updateProjectionMatrix();
 }
 resize();window.addEventListener('resize',resize);
 // The software renderer draws the view model in a second transparent layer.
 let handsRenderer=renderer;
 if(software){
  handsRenderer=new SVGRenderer();handsRenderer.setQuality('low');
  const el=handsRenderer.domElement;el.style.position='absolute';el.style.inset='0';el.style.pointerEvents='none';
  host.append(el);
  const sizeHands=()=>handsRenderer.setSize(host.clientWidth||innerWidth,host.clientHeight||innerHeight);
  sizeHands();window.addEventListener('resize',sizeHands);
 }
 function draw({player,time,moving,lampOn,lampBoost,backup,equipment,recoil,keys,preview,shotTime}){
  const sway=moving?Math.sin(time*10)*.021:Math.sin(time*2.3)*.005;
  camera.position.set(player.x,player.y+(player.lift??0)+1.67+sway,player.z);
  camera.rotation.set((player.pitch||0)+recoil*.013,player.yaw,recoil*.003);
  shotFrame(shotTime);
  camera.updateMatrixWorld(true);
  lamp.visible=lampOn;
  lamp.intensity=lampBoost?48:22;
  lamp.distance=lampBoost?29:19;
  moon.intensity=backup?2.1:software?1:1.55;
  document.body.classList.toggle('lamp-off',!lampOn);
  document.body.classList.toggle('lamp-boost',lampBoost&&lampOn);
  document.body.classList.toggle('backup-light',backup);
  handsScene.visible=!preview;
  torch.visible=lampOn;
  for(const [id,t] of tools)t.visible=id===equipment;
  const spread=Math.min(1,Math.max(.72,camera.aspect));
  left.position.x=-.21*spread;right.position.x=.232*spread;
  handRoot.position.set(sway*.44,moving?Math.sin(time*10)*.01:0,recoil*.075);
  handRoot.rotation.x=recoil*.12;
  const open=keys===LEVELS[levelIndex].keys.length;
  bars.position.y=open?2.6:0;
  gateLamp.material=mat(open?0x8dc897:palette.gold,true);
  for(const item of collectibles)if(item.node.visible){
   item.node.rotation.y=time*(item.key?1.4:2.3);
   item.node.position.y=item.y+(item.key?.78:.32)+Math.sin(time*2.3+item.x)*.08;
  }
  for(const cloud of motes)cloud.rotation.y=time*.008;
  renderer.autoClear=true;
  if(nightOn())night.render(time,preview,backup);
  else renderer.render(scene,camera);
  if(software){
   handsRenderer.render(handsScene,handsCamera);
   handsRenderer.domElement.style.backgroundColor='transparent';
   handsRenderer.domElement.style.visibility=preview?'hidden':'visible';
  }else if(!preview){
   renderer.autoClear=false;renderer.clearDepth();renderer.render(handsScene,handsCamera);
  }
 }
 function actorPose(actor,time,twitch=0,talkingTime=0){
  const {g,legs,head,arms,face,mouth}=actor.model;
  g.visible=actor.active!==false;
  if(!g.visible)return;
  g.position.set(actor.x,actor.y,actor.z);
  g.rotation.y=actor.turn||0;
  const character=actor.model.character;
  if(character){
   const target=actor.moving?1:0;
   character.gait=T.MathUtils.lerp(character.gait,target,.22);
   const phase=Math.sin(time*(actor.lunging?15:6.5)), gait=character.gait;
   const weights={
    StepLeft: Math.max(0,-phase)*gait,
    StepRight: Math.max(0,phase)*gait,
    Tilt: .40*Math.sin(time*1.43)+.34*twitch,
    Look: .23*Math.sin(time*1.11)+(talkingTime>0?.18*Math.sin(talkingTime*8):0),
   };
   character.root.position.y=-.004+gait*.032*(1-Math.abs(phase));
   character.root.rotation.z=gait*.028*phase;
   for(const {weights:influences,morph} of character.controls){
    for(const name of Object.keys(morph))influences[morph[name]]=weights[name]??0;
   }
   return;
  }
  if(legs)for(const [i,leg] of legs.entries())leg.rotation.x=actor.moving?Math.sin(time*(head?6:10)+i*Math.PI)*.37:0;
  if(face){
   const talking=talkingTime>0;
   face.rotation.x=Math.sin(time*1.65)*.032+(talking?.03*Math.sin(talkingTime*8):0);
   face.rotation.z=.036*Math.sin(time*1.35);
   mouth.scale.y=talking?1+.9*Math.abs(Math.sin(talkingTime*14)*Math.cos(talkingTime*4)):1;
   for(const [i,arm] of arms.entries())arm.rotation.x=actor.moving?-.26*Math.sin(time*10+i*Math.PI):talking&&i===1?-.15-.15*Math.sin(talkingTime*5):0;
  }
  if(head){
   head.rotation.z=Math.sin(time*1.2)*.086+twitch*.125;
   head.rotation.x=Math.sin(time*1.66)*.058-(actor.moving?.12:0);
   head.rotation.y=Math.sin(time*.82)*.11;
   head.position.y=2.17+(actor.moving?Math.abs(Math.sin(time*5.7))*.046:0);
   const {eyes,grin}=actor.model;
   for(const {iris,x,y} of eyes){
    iris.position.x=x+Math.sin(time*.81)*.014;
    iris.position.y=y+Math.cos(time*1.2)*.011;
   }
   grin.scale.y=1+(talkingTime>0?.43*Math.abs(Math.sin(talkingTime*11)):.035*Math.sin(time*1.35));
   actor.model.strands.forEach((lock,i)=>{
    lock.rotation.z=Math.sin(time*(actor.moving?5.45:1.1)-i*.41)*(actor.moving?.082:.024);
    lock.rotation.x=Math.sin(time*(actor.moving?5.6:1.44)-i*.31)*(actor.moving?.09:.027);
   });
  }
 }
 return {draw,momo,person,actorPose,collectibles,shot,resetShots,showLevel,software};
}
