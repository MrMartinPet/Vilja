import * as T from 'three';
import {HEIGHT, LEVELS, ROOMS} from './layout.js';

// The clocks, glass and furnishing fabrics are painted once, in local UV space.
// Keeping the details in the scene also makes them visible in the wet courtyard.
function painted(width,height,paint){
 const canvas=document.createElement('canvas');
 canvas.width=width; canvas.height=height;
 const c=canvas.getContext('2d');
 let seed=327;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 paint(c,random);
 const texels=c.getImageData(0,0,width,height);
 const data=texels.data;
 for(let p=0;p<data.length;p+=4){
  const n=1+(random()-.5)*.23;
  for(let i=p;i<p+3;i++)data[i]*=n;
 }
 c.putImageData(texels,0,0);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 return map;
}

function clockFace(c,rand){
 c.translate(192,192);
 function disk(radius,color){
  c.fillStyle=color;c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();
 }
 const light=c.createRadialGradient(0,16,5,0,0,180);
 light.addColorStop(0,'#ffecb8');light.addColorStop(.79,'#eeaa53');light.addColorStop(1,'#754b29');
 disk(193,'#1d1919');disk(179,light);
 for(const r of [173,153,110,106,65]){
  c.lineWidth=r===110?4:2;c.strokeStyle='#5e3821';c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
 }
 c.fillStyle='#241714';c.textAlign='center';c.textBaseline='middle';c.font='bold 30px Georgia, serif';
 const numbers=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
 for(let i=0;i<60;i++){
  c.fillRect(-1.5,-170,3,i%5?7:15);
  if(i%5===0)c.fillText(numbers[i/5],0,-130);
  c.rotate(Math.PI/30);
 }
 for(const [angle,r] of [[-.83,95],[.42,144]]){
  c.save();c.rotate(angle);
  c.beginPath();c.moveTo(0,-r);c.lineTo(7,-r*.68);c.lineTo(4,26);c.lineTo(-4,26);c.lineTo(-7,-r*.68);c.fill();
  c.restore();
 }
 disk(13,'#362117');disk(7,'#ad7d32');
 for(let i=0;i<120;i++){c.fillStyle='#2e180e18';c.fillRect(rand()*384-192,rand()*384-192,rand()*5,rand()*36);}
}

function glassMap(c,random){
 // Three variations of drapery, wavy glass, rain streaks and leaded panes.
 const lights=[['#ffefbb','#e5953c','#582213'],['#cc8246','#803514','#1e1614'],['#596775','#28363f','#131819']];
 for(const [k,colors] of lights.entries()){
  c.save();c.translate(k*192,0);
  c.beginPath();c.rect(0,0,192,320);c.clip();
  const g=c.createRadialGradient(k===1?138:74,215,5,90,166,200);
  colors.forEach((v,i)=>g.addColorStop(i*.5,v));
  c.fillStyle=g;c.fillRect(0,0,192,320);
  for(let x=0;x<192;x+=1){
   c.fillStyle='rgba(20,14,18,'+(.085+.045*Math.sin(x*.45)+.03*Math.sin(x*.81))+')';c.fillRect(x,0,1,320);
  }
  // Window reveals, scalloped valance and two layers of pleated fabric.
  const shade=c.createLinearGradient(0,0,0,320);
  shade.addColorStop(0,'#1d0f0bcd');shade.addColorStop(.24,'#1d0f0b00');
  shade.addColorStop(.83,'#170d0900');shade.addColorStop(1,'#170d09db');
  c.fillStyle=shade;c.fillRect(0,0,192,320);
  c.fillStyle='#160b095a';c.beginPath();c.moveTo(0,0);c.lineTo(0,33);
  for(let x=0;x<192;x+=48)c.quadraticCurveTo(x+24,57+random()*11,x+48,33);
  c.lineTo(192,0);c.fill();
  for(const s of [-1,1]){
   c.save(); if(s===1){c.translate(192,0);c.scale(-1,1);}
   const tie=176+random()*67,span=62+random()*36,waist=15+random()*14;
   for(let i=0;i<11;i++){
    const u=i*.1,top=span*u,end=waist*u;
    c.fillStyle=i%2?'#1f101595':'#220d0b26';c.beginPath();c.moveTo(top,0);
    c.bezierCurveTo(top-2,tie*.54,end+18,tie*.87,end,tie);
    c.lineTo(end+22*u+random()*6,320);c.lineTo(end+3+22*u,320);
    c.lineTo(end+4,tie);
    c.bezierCurveTo(end+23,tie*.87,top+6,tie*.54,top+11,0);c.fill();
   }
   c.fillStyle='#2d160e8e';c.fillRect(0,tie-3,waist+6,10);
   c.restore();
  }
  for(let i=0;i<370;i++){
   c.fillStyle=i%3?'#1e0a0a13':'#ffdeb530';c.fillRect(random()*192,random()*320,random()+.5,random()**3*62+1);
  }
  c.strokeStyle='#271815b3';c.lineWidth=2;
  for(let i=-6;i<7;i++){
   c.beginPath();c.moveTo(i*48,0);c.lineTo(i*48+240,320);
   c.moveTo(i*48,0);c.lineTo(i*48-240,320);c.stroke();
  }
  c.restore();
 }
}

function carpet(c,rand){
 c.fillStyle='#733731';c.fillRect(0,0,256,512);
 for(const r of [6,11,30,34,41]){
  c.strokeStyle=r%2?'#30272a':'#c49b58';c.lineWidth=r===11?5:3;c.strokeRect(r,r,256-2*r,512-2*r);
 }
 const diamond=(x,y,r,s,color)=>{
  c.fillStyle=color;c.beginPath();c.moveTo(x,y-s);c.lineTo(x+r,y);c.lineTo(x,y+s);c.lineTo(x-r,y);c.fill();
 };
 for(let i=0;i<31;i++)for(const x of [21,235])diamond(x,16+i*16,6,6,'#bc8f54');
 for(let y=59;y<468;y+=22)for(let x=58;x<210;x+=20)diamond(x,y,4,6,'#9b7147');
 for(const y of [125,256,387]){
  diamond(128,y,76,79,'#c79257');diamond(128,y,72,74,'#322c2e');
  diamond(128,y,60,62,'#79614a');diamond(128,y,50,53,'#552927');
  for(let i=0;i<8;i++)diamond(128+Math.cos(i*Math.PI/4)*24,y+Math.sin(i*Math.PI/4)*24,7,9,'#b68b53');
  diamond(128,y,10,12,'#b68b53');
 }
 for(let i=0;i<1700;i++){c.fillStyle='#2618201c';c.fillRect(rand()*256,rand()*512,rand()*15,rand()*3);}
}

function landscape(c,rand){
 const g=c.createLinearGradient(0,0,0,256);
 g.addColorStop(0,'#485254');g.addColorStop(.58,'#cda573');g.addColorStop(.72,'#564e45');g.addColorStop(1,'#273033');
 c.fillStyle=g;c.fillRect(0,0,384,256);
 c.fillStyle='#ffe2ad';c.beginPath();c.arc(240,88,26,0,Math.PI*2);c.fill();
 for(let i=0;i<90;i++){c.fillStyle='#43342c18';c.fillRect(rand()*384,rand()*121,rand()*140,rand()*8);}
 for(let k=0;k<4;k++){
  c.fillStyle=['#7b6959','#5c5549','#394040','#272d2c'][k];
  for(let x=0;x<384;x++){
   const h=(44+15*Math.sin(x*.032+k)+rand()*8)*(1-k*.19)*(1-.9*Math.sin(x*.012+k*.11));
   c.fillRect(x,169-h,1,h+1);
  }
 }
 for(let i=0;i<400;i++){c.fillStyle='#e3b47633';c.fillRect(rand()*384,170+rand()*83,rand()*22,1);}
 for(let i=0;i<46;i++){
  const x=rand()*384,h=5+rand()*170*(Math.abs(x-210)/210)**1.6;
  c.fillStyle='#141e1d';c.fillRect(x,256-h,2,h);
  for(let j=0;j<h;j+=2){
   const b=j*(rand()*.16+.043);
   c.beginPath();c.moveTo(x,256-h+j-10);c.lineTo(x-b,256-h+j+4);c.lineTo(x+b,256-h+j+4);c.fill();
  }
 }
}

export function dressManor(area,kit){
 const details=new T.Group();area.add(details);
 const timber=kit.material('wood'),masonry=kit.material('stone'),brick=kit.material('brick'),slate=kit.material('roof');
 const iron=new T.MeshStandardMaterial({color:0x292a2a,metalness:.43,roughness:.48});
 const copper=new T.MeshStandardMaterial({color:0xb08a54,metalness:.53,roughness:.38});
 const eaves=new T.MeshStandardMaterial({color:0x474137,roughness:.78});
 const glass=new T.MeshBasicMaterial({map:painted(576,320,glassMap),color:new T.Color(2.15,1.66,1.13)});
 const lit=new T.MeshBasicMaterial({color:new T.Color(3.2,1.46,.47)});
 const clock=new T.MeshBasicMaterial({map:painted(384,384,clockFace),color:new T.Color(1.7,1.3,1)});
 const rug=new T.MeshStandardMaterial({map:painted(256,512,carpet),roughness:.95});
 const picture=new T.MeshStandardMaterial({map:painted(384,256,landscape),roughness:.67});
 const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),globe=new T.SphereGeometry(1,8,6);
 const disk=new T.CircleGeometry(1,48),ring=new T.TorusGeometry(1,.052,6,40);
 const glassPanels=[0,1,2].map(i=>{
  const panel=plane.clone(),uv=panel.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setX(j,(i+.012+.976*uv.getX(j))/3);
  return panel;
 });
 function add(geo,mat,x,y,z,w,h,d){
  const obj=new T.Mesh(geo,mat);
  obj.position.set(x,y,z);obj.scale.set(w,h,d);details.add(obj);
  return obj;
 }
 const box=(mat,...dims)=>add(cube,mat,...dims);
 function beam(mat,x1,y1,x2,y2,z,h,d){
  const b=box(mat,(x1+x2)/2,(y1+y2)/2,z,Math.hypot(x2-x1,y2-y1),h,d);
  b.rotation.z=Math.atan2(y2-y1,x2-x1);
 }
 const spire=new T.CylinderGeometry(.009,.051,.77,7);
 function finial(x,y,z,size){
  add(spire,iron,x,y+.31*size,z,size,size,size);
  add(globe,copper,x,y+.15*size,z,.109*size,.109*size,.109*size);
 }
 function windowBay(x,y,z,w,h,style,face=1,hood=false){
  // The pane sits a few millimetres beyond the original crossbars.
  const raised=(mat,u,v,d,width,height,depth)=>box(mat,x+u,y+v,z+d*face,width,height,depth);
  raised(iron,0,0,-.021,w+.13,h+.13,.04);
  add(glassPanels[style],glass,x,y,z,w,h,1).rotation.y=face<0?Math.PI:0;
  raised(iron,0,0,.022,.036,h,.04);
  for(const yy of [-1,1])raised(iron,0,yy*h*.1667,.019,w,.039,.037);
  for(const side of [-1,1]){
   raised(eaves,side*(w*.5+.047),0,.017,.087,h+.09,.099);
   raised(eaves,0,side*(h*.5+.031),.02,w+.15,.065,.09);
   if(hood){
    raised(masonry,side*(w*.5+.135),0,-.013,.09,h+.14,.175);
    beam(masonry,x+side*(w*.5+.21),y+h*.5+.10,x,y+h*.5+.39,z+.06,.106,.23);
    beam(iron,x+side*(w*.5+.245),y+h*.5+.16,x,y+h*.5+.45,z+.06,.043,.31);
   }
  }
  if(hood){
   raised(masonry,0,-h*.5-.087,.05,w+.49,.122,.31);
   raised(masonry,0,h*.5+.095,.034,w+.41,.086,.19);
   raised(copper,0,h*.5+.235,.017,.12,.12,.065).rotation.z=Math.PI/4;
  }
 }
 // Towers with a flared skirt and copper finial. Eight folds give highlights
 // along the silhouette even when most of the facade is in moon shadow.
 for(const side of [-1,1]){
  const x=side*9.35,z=.97;
  for(const [y,w,h,d] of [[.33,1.24,.58,2.24],[3.29,1.19,.18,2.24],[6.46,1.21,.19,2.28],[9.28,1.25,.18,2.31],[9.66,1.48,.21,2.4]]){
   box(masonry,x,y,z,w,h,d);
   box(iron,x,y+h/2,z,w+.05,.044,d+.07);
  }
  for(const s of [-1,1]){
   for(let j=0;j<18;j++)box(masonry,x+s*.435,j*.49+.77,2.014,j%2?.18:.26,.24,.093);
   box(eaves,x+s*.46,9.52,z,.155,.39,2.25);
  }
  const spans=[[9.77,1.49],[10.23,1.01],[10.82,.82],[12.8,.044]];
  for(let i=1;i<spans.length;i++){
   const [y0,r0]=spans[i-1],[y1,r1]=spans[i];
   const roof=new T.CylinderGeometry(r1,r0,y1-y0,8,1,false,Math.PI/8);
   add(roof,slate,x,(y1+y0)/2,z,1,1,1);
   for(let j=0;j<8;j++){
    const a=Math.PI/8+j*Math.PI/4;
    const seam=box(iron,x+Math.sin(a)*(r0+r1)/2,(y1+y0)/2,z+Math.cos(a)*(r0+r1)/2,.038,Math.hypot(y1-y0,r1-r0),.045);
    seam.rotation.set(Math.atan2(r1-r0,y1-y0),a,0,'YXZ');
   }
  }
  finial(x,12.76,z,1.38);
  windowBay(x,7.65,2.167,.48,1.35,side===1?1:0,1,true);
  for(const y of [1.52,4.65]){
   for(const a of [3.9,7]){
    const index=(y<3?(side===1||a===7):(side===1)===(a===7))?0:a===7?2:1;
    windowBay(side*a,y,1.281,1.05,1.72,index,1,true);
    windowBay(side*a,y,.8,1.05,1.72,index===2?2:1,-1);
   }
  }
  // Extend the existing chimneys above the ridge.
  box(brick,6*side,10.96,-12,.8,1.04,.89);
  box(masonry,6*side,11.47,-12,1,.21,1.07);
  for(const u of [-.21,.21])box(iron,6*side+u,11.75,-12,.26,.46,.32);
  for(const y of [3.42,6.45]){
   box(eaves,5.54*side,y,1.231,6.9,.13,.25);
   box(masonry,5.54*side,y-.104,1.194,6.84,.079,.13);
  }
  box(eaves,side*10.19,6.52,-8,.43,.21,18.75);
  for(let j=0;j<17;j++)box(eaves,(2.42+j*.38)*side,6.32,1.31,.119,.23,.27);
 }
 // Front-facing dormers intersect the existing hipped roof. The deep webs
 // below the slates close the openings when viewed from the side.
 function gable(x,base,z,w,h,rise,depth,large){
  const m=large?brick:timber;
  // Keep the projection over the front wall outside the rooms below.
  const skirt=large?.78:depth;
  box(m,x,base+h/2,z-skirt/2,w,h,skirt);
  const web=cube.clone(),pos=web.attributes.position;
  for(let i=0;i<pos.count;i++)if(pos.getY(i)>0)pos.setX(i,.005*pos.getX(i));
  web.computeVertexNormals();
  add(web,m,x,base+h+rise*.5,z-depth/2,w,rise,depth);
  const top=base+h+rise;
  for(const s of [-1,1]){
   const edge=x+s*w*.5;
   beam(slate,edge+s*.18,base+h-.18*rise*2/w,x,top,z-depth*.5+.159,.17,depth+.53);
   beam(eaves,edge+s*.21,base+h-.21*rise*2/w,x,top,z+.439,.145,.12);
   beam(masonry,edge+s*.24,base+h-.24*rise*2/w+.09,x,top+.09,z+.458,.062,.157);
   box(masonry,edge-s*.084,base+h/2,z+.045,.173,h,.19);
   box(eaves,edge,base+h-.14,z+.11,.20,.245,.31);
  }
  finial(x,top+.054,z+.36,large?1.18:.74);
 }
 for(const side of [-1,1]){
  gable(side*5.45,6.52,.98,2.2,1.29,1.43,4,false);
  windowBay(side*5.45,7.277,1.072,.79,1.06,side===1?2:1);
  box(masonry,side*5.45,6.68,1.066,1.36,.1,.24);
 }
 gable(0,3.54,1.79,4.21,3.14,3.56,6.1,true);
 for(const side of [-1,1]){
  windowBay(.494*side,4.97,1.865,.763,1.97,1);
  windowBay(.494*side,4.97,.80,.763,1.97,1,-1);
  box(masonry,side*1.257,4.97,1.86,.19,2.45,.142);
  beam(masonry,side*1.39,6.17,0,6.7,1.949,.101,.21);
 }
 box(masonry,0,6.093,1.91,2.95,.162,.26);
 box(masonry,0,3.868,1.91,2.95,.17,.27);
 add(disk,clock,0,7.92,1.965,.821,.821,1);
 add(ring,copper,0,7.92,1.985,.836,.836,.84);
 add(ring,iron,0,7.92,1.908,.931,.931,1.01);
 // Recessed portico. The original wooden sign remains unobscured below.
 box(eaves,0,3.516,1.78,4.91,.197,1.375);
 box(slate,0,3.648,1.811,5.03,.099,1.476);
 box(masonry,0,3.406,2.407,4.86,.072,.113);
 for(const s of [-1,1]){
  const x=1.852*s;
  box(eaves,x,1.56,1.39,.258,2.18,.321);
  box(masonry,x,.291,1.39,.455,.561,.515);
  box(masonry,x,2.566,1.39,.393,.22,.486);
  box(copper,x,1.553,1.558,.049,1.947,.035);
  for(let i=0;i<3;i++)box(masonry,x,2.588+i*.059,1.67+i*.202,.237,.119,.212);
 }
 box(masonry,0,.031,1.451,3.362,.094,.727);
 // Keep the side buildings distinct from the grand house.
 for(const room of ROOMS.slice(1)){
  const {w,x,d,z}=room,front=z+d*.5;
  for(const side of [-1,1]){
   const center=x+side*(w*.5-1.28);
   windowBay(center,1.53,front+.274,.83,1.29,side===-1?1:0,1,true);
   windowBay(center,1.53,front-.20,.83,1.29,1,-1);
   box(eaves,x+side*w*.5,1.61,front+.07,.23,3.23,.297);
   box(eaves,x+side*w*.5,3.185,z,.54,.24,d+.64);
   box(masonry,x+side*1.238,.326,front+.163,.33,.655,.375);
  }
  box(eaves,x,3.419,front+.219,w+.78,.158,.509);
  for(const dz of [-2.4,0,2.4])box(eaves,x,3.15,z+dz,w-.19,.18,.186);
  box(iron,x,3.515,front+.187,w+.862,.062,.651);
  box(masonry,x,.034,front+.124,2.48,.088,.683);
 }
 // Rotate short runs of details into the side elevations before batching.
 function turn(x,z,angle,build){
  const first=details.children.length,axis=new T.Vector3(0,1,0);
  build();
  for(let i=first;i<details.children.length;i++){
   const obj=details.children[i];
   obj.rotateOnWorldAxis(axis,angle);
   obj.position.applyAxisAngle(axis,angle);
   obj.position.x+=x;obj.position.z+=z;
  }
 }
 for(const side of [-1,1]){
  turn(side*10,-8,side*Math.PI/2,()=>{
   for(const [i,x] of [-6.6,-2.36,2.4,6.6].entries())for(const y of [1.52,4.65]){
    const style=(i+(y>3?1:0)+(side===1?2:0))%3;
    windowBay(x,y,.228,1.05,1.64,style,1,true);
    windowBay(x,y,-.204,1.05,1.64,style===0?1:2,-1);
   }
   for(const x of [-8.52,8.52]){
    box(iron,x,3.22,.215,.099,6.44,.107);
    for(const y of [1.2,3.4,5.6])box(copper,x,y,.215,.138,.047,.165);
   }
   for(const y of [3.42,6.35])box(eaves,0,y,.19,18.3,.114,.21);
  });
  for(const room of ROOMS.slice(1)){
   turn(room.x+side*room.w/2,room.z,side*Math.PI/2,()=>{
    for(const x of [-2,1.95]){
     const style=x<0?2:1;
     windowBay(x,1.56,.227,.9,1.39,style,1,true);
     windowBay(x,1.56,-.207,.9,1.39,style,-1);
    }
    for(const x of [-3.9,0,3.9])box(eaves,x,1.56,.126,.165,3.12,.145);
   });
  }
 }
 turn(0,-17,Math.PI,()=>{
  for(const x of [-7.65,-2.65,2.65,7.65])for(const y of [1.52,4.65]){
   const style=(Math.abs(x)>6)===(y<3)?1:2;
   windowBay(x,y,.223,1.06,1.6,style,1,true);
   windowBay(x,y,-.193,1.06,1.6,style,-1);
  }
  for(const y of [3.42,6.35])box(eaves,0,y,.182,20.42,.156,.245);
  box(masonry,0,2.662,.185,2.54,.17,.242);
  box(slate,0,2.798,.297,2.86,.119,.66);
 });
 // Wood panelling on interior partitions follows the collision layout.
 for(const wall of LEVELS[0].walls){
  if(wall.kind!=='plaster')continue;
  const {x1,x2,z1,z2,level}=wall;
  const x=(x1+x2)/2,z=(z1+z2)/2,y=level*HEIGHT,dx=x2-x1,dz=z2-z1;
  box(timber,x,y+.55,z,dx+.034,.872,dz+.034);
  for(const yy of [.178,.987,3.015]){
   box(eaves,x,y+yy,z,dx+.097,.085,dz+.097);
  }
  const alongX=dx>dz,n=Math.ceil(Math.max(dx,dz)/.77);
  for(let i=0;i<=n;i++){
   const shift=i/n-.5;
   box(eaves,x+(alongX?shift*dx:0),y+.572,z+(alongX?0:shift*dz),alongX?.047:dx+.047,.762,alongX?dz+.047:.047);
  }
 }
 for(const [x,y,z,w,d] of [[0,.085,-2.62,2.1,6.6],[-.65,3.295,-6.52,1.97,5.57],[-21,.085,12.76,1.52,2.08],[22,.085,13.89,1.78,3.8]]){
  add(plane,rug,x,y,z,w,d,1).rotation.x=-Math.PI*.5;
 }
 for(const [x,y,z,w] of [[-7.45,1.86,-2.54,1.49],[3.56,1.87,-7.84,1.73],[-1.88,5.12,-3.04,1.2],[23.41,1.86,8.16,1.68]]){
  const h=w*2/3;
  box(eaves,x,y,z,w+.219,h+.219,.104);
  box(copper,x,y,z+.046,w+.124,h+.124,.044);
  box(iron,x,y,z+.067,w+.059,h+.059,.026);
  add(plane,picture,x,y,z+.085,w,h,1);
 }
 // Small props sit on the counters already present in the level.
 for(const [x,z,y] of [[-21,11,0],[21,10,0],[-5,-13,0],[-7,-15,HEIGHT],[7,-12,HEIGHT],[-7,-1,0]]){
  const top=1.145+y;
  for(let i=0;i<3;i++){
   const angle=Math.sin(x*z+i)*.3;
   box(eaves,x+.79,top+.036+i*.072,z,.356,.072,.258).rotation.y=angle;
   box(masonry,x+.79,top+.036+i*.072,z,.363,.045,.268).rotation.y=angle;
  }
  box(copper,x-.71,top+.029,z,.157,.058,.157);
  box(masonry,x-.71,top+.155,z,.079,.208,.079);
  add(globe,lit,x-.71,top+.309,z,.032,.066,.032);
 }
 // Closed ceiling stops the upstairs skylight leaking under the roof.
 box(timber,0,6.498,-8,19.84,.103,17.92);
 for(const z of [-1.6,-4.9,-8.2,-11.5,-14.8]){
  box(eaves,0,6.39,z,19.85,.218,.173);
  if(z!==-4.9&&z!==-8.2)box(eaves,0,3.032,z,19.85,.198,.155);
 }
 for(const [x,z,y] of [[-2,2.6,2.45],[2,2.6,2.45],[-22.59,14.9,2.8],[23.59,16.7,2.8],[-4,-6,2.66],[5,-13,2.62],[-5,-11,5.83],[4.5,-6,5.83],[26,6,2.95]]){
  box(iron,x,y-.22,z,.368,.067,.368);
  box(copper,x,y-.28,z,.206,.067,.206);
  box(iron,x,y+.198,z,.369,.065,.369);
  for(const s of [-1,1])for(const t of [-1,1])box(iron,x+.122*s,y,z+.122*t,.034,.444,.034);
  finial(x,y+.388,z,.46);
  const base=y<4?0:HEIGHT;
  box(iron,x,base+.249,z,.216,.503,.216);
  box(copper,x,base+.495,z,.255,.041,.255);
 }
 for(const [x,y,z] of [[0,2.52,-2.5],[.12,5.79,-7.2]]){
  box(iron,x,y+.227,z,.042,.736,.042);
  add(globe,copper,x,y-.155,z,.107,.166,.107);
  add(ring,copper,x,y-.153,z,.392,.392,.392).rotation.x=-Math.PI*.5;
  for(let j=0;j<6;j++){
   const a=j*Math.PI/3,dx=Math.sin(a)*.392,dz=Math.cos(a)*.392;
   box(iron,x+dx*.5,y-.155,z+dz*.5,.033,.036,.392).rotation.y=a;
   box(copper,x+dx,y-.134,z+dz,.091,.045,.091);
   box(masonry,x+dx,y-.056,z+dz,.053,.147,.053);
   add(globe,lit,x+dx,y+.061,z+dz,.032,.066,.032);
  }
 }
 kit.merge(details);
}
