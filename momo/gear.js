import * as T from 'three';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';

// Mounted beneath the original hand and item pivots, so aiming, bobbing,
// recoil and the equipped item use exactly the same controls as before.
export function addGear({left,right,torch,tools,handsScene}) {
 const foam=tools.get('foam');
 const parents=[left,right,torch,foam], originals=[], parts=[];
 for (const p of parents) {
  originals.push(...p.children.filter(o=>o.isMesh));
  const g=new T.Group();g.visible=false;
  p.add(g); parts.push(g);
 }
 const [lHand,rHand,lamp,toy]=parts;
 const lights=new T.Group();handsScene.add(lights);parts.push(lights);
 const key=new T.DirectionalLight(0xb6d6ff,2.4), edge=new T.DirectionalLight(0xffc889,2.1);
 key.position.set(-4,5,-2);edge.position.set(3,3,1.9);
 lights.add(key,edge);
 const ambient=handsScene.children.find(o=>o.isHemisphereLight);
 const strength=ambient?.intensity;

 const finish=(metalness,roughness)=>new T.MeshStandardMaterial({metalness,roughness,vertexColors:true});
 const alloy=finish(.54,.31),paint=finish(.13,.41),hide=finish(.03,.72);
 // Fine scuffing on the gloves and cuffs. Separate from the polished fittings.
 const grain=new Uint8Array(128*128*4);
 let seed=127;
 for(let i=0;i<grain.length;i+=4){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const tone=194+(seed>>>26);
  grain[i]=grain[i+1]=grain[i+2]=tone;grain[i+3]=255;
 }
 hide.map=new T.DataTexture(grain,128,128);
 hide.map.generateMipmaps=true;
 hide.map.minFilter=T.LinearMipmapLinearFilter;hide.map.magFilter=T.LinearFilter;
 hide.map.needsUpdate=true;
 const led=new T.MeshBasicMaterial({vertexColors:true});
 const brass=0xd3984b, gold=0xffd989, nickel=0x9caab5, steel=0x405263, rubber=0x20232b;
 const orange=0xf16a19, ivory=0xffe6ac, leather=0x55382b, trim=0x271f1c;
 const batch=new Map();
 function add(g,geo,mat,col,x,y,z,rotation) {
  if(rotation)geo.applyQuaternion(rotation);
  geo.translate(x,y,z);
  const c=new T.Color(col);
  const rgb=new Float32Array(geo.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
  geo.setAttribute('color',new T.BufferAttribute(rgb,3));
  if(!batch.has(g))batch.set(g,new Map());
  const byMaterial=batch.get(g);
  if(!byMaterial.has(mat))byMaterial.set(mat,[]);
  byMaterial.get(mat).push(geo);
 }
 function tube(g,mat,c,a,b,r,endR=r,sides=24){
  const axis=new T.Vector3(...b).sub(new T.Vector3(...a));
  const geo=new T.CylinderGeometry(endR,r,axis.length(),sides);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
  add(g,geo,mat,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,q);
 }
 function axial(g,mat,c,y,z,len,r,endR=r) {
  tube(g,mat,c,[0,y,z],[0,y,z-len],r,endR);
 }
 function oval(g,mat,c,x,y,z,w,h,d,angle=0,side=0){
  const geo=new T.SphereGeometry(1,16,10);
  geo.scale(w,h,d);geo.rotateX(angle);geo.rotateY(side);add(g,geo,mat,c,x,y,z);
 }
 function box(g,mat,c,x,y,z,w,h,d,angle=0) {
  const geo=new T.BoxGeometry(w,h,d);geo.rotateZ(angle);add(g,geo,mat,c,x,y,z);
 }
 for(const [g,s] of [[lHand,-1],[rHand,1]]) {
  // A rounded leather palm, a separate thumb saddle and four rolled fingers.
  oval(g,hide,leather,0,-.001,-.017,.058,.048,.083);
  oval(g,hide,0x38241e,s*.012,.013,-.009,.047,.042,.084);
  for(let i=0;i<4;i++){
   const z=-.025-i*.021;
   oval(g,hide,0x644330,s*.031,.016,z,.026,.034-i*.002,.014,.1);
   oval(g,hide,leather,s*.029,.033,z,.021,.021,.013);
  }
  oval(g,hide,leather,-s*.039,.013,.01,.03,.034,.049,.46,-s*.21);
  oval(g,hide,0x73503b,-s*.05,.039,-.026,.018,.022,.047,.28,-s*.18);
  oval(g,hide,0x482d22,-s*.048,.05,-.05,.017,.018,.025,.25,-s*.17);
  for(let i=0;i<6;i++){
   oval(g,hide,0xba8d68,-s*.061,.046+i*.003,-.002-i*.006,.0014,.0016,.0023,.44);
  }
  const wrist=t=>[s*t*.35,-.014-t*.55,.018+t];
  const sleeve=(t0,t1,r,r1,c,m=hide)=>tube(g,m,c,wrist(t0),wrist(t1),r,r1,24);
  sleeve(0,.15,.049,.066,trim);
  for(let i=0;i<6;i++) sleeve(.018+i*.005,.023+i*.005,.058+i*.001,.055+i*.001,0x593d30);
  sleeve(.047,.06,.065,.067,0x96623e);
  sleeve(.054,.065,.067,.067,trim);
  sleeve(.063,.21,.07,.092,0x304642);
  sleeve(.065,.076,.073,.075,0x4d6358);
  sleeve(.076,.081,.075,.069,0x192c2c);
  sleeve(.087,.095,.073,.079,0x3e544b);
  oval(g,alloy,brass,-s*.018,-.012,.122,.009,.006,.009,.53);
 }
 // Brass flashlight with a tapered reflector, knurled cap and rocker switch.
 axial(lamp,paint,rubber,0,.104,.218,.035);
 axial(lamp,alloy,brass,0,.111,.022,.036,.038);
 axial(lamp,alloy,steel,0,.113,.005,.028);
 axial(lamp,alloy,brass,0,.115,.004,.021);
 axial(lamp,paint,rubber,0,.116,.003,.017);
 for(let i=0;i<7;i++)axial(lamp,alloy,i%2?steel:brass,0,.087-i*.007,.004,.037);
 axial(lamp,alloy,brass,0,.032,.12,.038);
 axial(lamp,alloy,steel,0,-.075,.043,.039,.043);
 for(let i=0;i<4;i++)axial(lamp,alloy,brass,0,-.079-i*.009,.004,.044);
 axial(lamp,alloy,brass,0,-.111,.044,.044,.065);
 axial(lamp,alloy,steel,0,-.153,.045,.066);
 for(let i=0;i<4;i++)axial(lamp,alloy,i===3?gold:brass,0,-.154-i*.012,.005,.068);
 axial(lamp,led,ivory,0,-.198,.004,.059);
 oval(lamp,alloy,steel,0,.036,-.018,.021,.009,.039);
 oval(lamp,paint,rubber,0,.042,-.015,.014,.006,.03);
 for(let i=0;i<5;i++)box(lamp,alloy,nickel,0,.048,-i*.006,.019,.0016,.002);
 oval(lamp,led,0x91f6db,0,.044,-.042,.006,.003,.006);

 // Orange foam launcher. A round pressure dial and large toy collar remain
 // legible even when the scene is scaled down for a phone.
 box(toy,paint,rubber,0,-.002,.018,.058,.10,.062);
 axial(toy,paint,orange,.047,.091,.213,.055);
 axial(toy,alloy,steel,.047,.097,.022,.055);
 axial(toy,alloy,nickel,.047,.083,.005,.056);
 axial(toy,alloy,steel,.047,-.053,.066,.056,.049);
 for(let i=0;i<5;i++)axial(toy,alloy,nickel,.047,-.059-i*.012,.005,.056-i*.0015);
 axial(toy,paint,orange,.047,-.113,.113,.046,.039);
 axial(toy,paint,ivory,.047,-.17,.019,.045);
 axial(toy,paint,orange,.047,-.211,.045,.049);
 axial(toy,alloy,steel,.047,-.218,.009,.05);
 for(const s of [-1,1]){
  box(toy,paint,ivory,.046*s,.051,.01,.023,.047,.105);
  for(let i=0;i<4;i++)box(toy,paint,steel,.058*s,.051,.032-i*.018,.003,.024,.01);
  box(toy,alloy,steel,.017*s,.1,.049,.007,.018,.029);
  box(toy,led,0x6eeddf,.017*s,.107,.064,.005,.004,.003);
 }
 box(toy,alloy,steel,0,.1,.004,.038,.007,.085);
 box(toy,paint,orange,0,.103,-.168,.017,.03,.018);
 box(toy,led,0xffeca3,0,.114,-.158,.006,.006,.002);
 axial(toy,alloy,brass,.047,.104,.009,.044);
 axial(toy,paint,rubber,.047,.106,.005,.038);
 axial(toy,paint,ivory,.047,.107,.003,.034);
 for(let i=0;i<21;i++){
  const a=-2.2+i*.22;
  box(toy,paint,i<4?0xb52f22:rubber,Math.sin(a)*.027,.047+Math.cos(a)*.027,.108,.002,i%5 ? .005 : .009,.001,-a);
 }
 box(toy,paint,0xbb3624,.007,.055,.109,.003,.031,.001,-.72);
 box(toy,paint,steel,0,.031,.108,.019,.002,.001);
 box(toy,paint,steel,0,.027,.108,.011,.001,.001);
 axial(toy,alloy,steel,.047,.111,.004,.005);
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3;
  const x=.048*Math.cos(a),y=.047+.048*Math.sin(a);
  tube(toy,alloy,nickel,[x,y,.097],[x,y,.101],.0035,.0035,6);
 }
 for(const [g,materials] of batch)for(const [mat,geos] of materials){
  g.add(new T.Mesh(mergeGeometries(geos),mat));
 }
 batch.clear();
 const y1=left.position.y,y2=right.position.y;
 return on=>{
  for(const g of parts)g.visible=on;
  for(const mesh of originals)mesh.visible=!on;
  left.position.y=y1-(on ? .015 : 0);
  right.position.y=y2-(on ? .026 : 0);
  if(ambient)ambient.intensity=on?1.14:strength;
 };
}
