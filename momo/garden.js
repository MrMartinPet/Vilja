import * as T from 'three';
import { LEVELS, ROOMS, OAKS } from './layout.js';

const TAU=Math.PI*2;
const v=(x,y,z)=>new T.Vector3(x,y,z);
const radial=(a,r,y=0)=>v(Math.cos(a)*r,y,Math.sin(a)*r);

// Build directly into indexed buffers. The garden never allocates per-frame objects.
function batch(){
 const positions=[],indices=[],colors=[],uv=[];
 function point(p,c,k=1,u=0,t=0){
  positions.push(p.x,p.y,p.z);
  colors.push(c.r*k,c.g*k,c.b*k);
  uv.push(u,t);
  return positions.length/3-1;
 }
 function triangle(a,b,c){indices.push(a,b,c);}
 function finish(parent,name,material,casts=false,receives=true){
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  if(material.map)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  if(!material.isMeshBasicMaterial)g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);
  mesh.name=name;mesh.castShadow=casts;mesh.receiveShadow=receives;
  parent.add(mesh);
 }
 return {point,triangle,finish};
}

export function plantGarden(area,kit){
 let seed=9428;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const range=(a,b)=>a+rand()*(b-a);
 const palette=hex=>hex.map(x=>new T.Color(x));
 const pick=arr=>arr[Math.floor(rand()*arr.length)];
 const dry=palette([0xc87938,0x985332,0x844635,0xa47644,0xd3984b,0x6a4628]);
 const green=palette([0x687041,0x7d803b,0x486136,0x907947,0x8e894f,0x446440]);
 const ivy=palette([0x704126,0x697236,0x354e30,0x7c352a,0x975731,0x4c6037]);
 const flowerColors=palette([0xb4a69e,0x9b7883,0xba9e65]);
 const wood=new T.Color(0xffffff),twig=new T.Color(0x51341d);
 const plants=batch(),boughs=batch(),litter=batch(),pines=batch();
 const root=new T.Group();
 root.name='Herrgårdsparken';
 area.add(root);

 // A pointed blade or a folded pair of triangles. The graded base supplies
 // contact shade even to leaves smaller than one texel of the moon shadow.
 function blade(b,p,delta,side,c,shade=.45){
  const start=b.point(p.clone().sub(side),c,shade);
  const end=b.point(p.clone().add(side),c,shade);
  b.triangle(start,end,b.point(p.clone().add(delta),c,1.3));
 }
 function leaf(b,p,delta,side,c){
  const mid=p.clone().addScaledVector(delta,.43);
  const base=b.point(p,c,.58),tip=b.point(p.clone().add(delta),c,1.1);
  b.triangle(base,b.point(mid.clone().sub(side),c,.82),tip);
  b.triangle(base,tip,b.point(mid.add(side),c,1.16));
 }

 // Irregular tapered tubes with continuous lengthwise bark coordinates.
 function stem(nodes,radii,sides){
  let ref=v(0,0,1),offset=0,last;
  const phase=range(0,1);
  const fluting=Array.from({length:sides},()=>range(.85,1.12));
  for(let i=0;i<nodes.length;i++){
   const p=nodes[i],before=nodes[i-1]||p,after=nodes[i+1]||p;
   const axis=after.clone().sub(before).normalize();
   if(Math.abs(axis.dot(ref))>.995)ref=v(1,0,0);
   const x=axis.clone().cross(ref).normalize();
   ref=x.clone().cross(axis).normalize();
   offset+=p.distanceTo(before);
   let first;
   for(let j=0;j<=sides;j++){
    const angle=j/sides*TAU;
    const radius=fluting[j%sides]*radii[i];
    const pos=p.clone().addScaledVector(x,radius*Math.cos(angle)).addScaledVector(ref,radius*Math.sin(angle));
    const k=boughs.point(pos,wood,Math.min(.96,.54+p.y*.38)*fluting[j%sides],phase+j/sides,offset/2.1);
    if(!j)first=k;
    else if(i){
     boughs.triangle(last+j-1,k-1,k);
     boughs.triangle(last+j-1,k,last+j);
    }
   }
   last=first;
  }
 }

 function limb(base,azimuth,slope,length,r,depth){
  const nodes=[base],radii=[r];
  const count=depth===0?2:4;
  for(let i=1;i<=count;i++){
   azimuth+=range(-.34,.34);
   slope=T.MathUtils.clamp(slope+range(-.33,.42),-.4,1.45);
   const d=length/count*range(.75,1.17);
   nodes.push(nodes[i-1].clone().add(radial(azimuth,Math.cos(slope)*d,Math.sin(slope)*d)));
   radii.push(r*(1-.98*i/count));
  }
  stem(nodes,radii,depth===2?7:depth===1?4:3);
  if(depth>0){
   const sign=rand()<.5?-1:1;
   for(let i=1;i<=3;i++){
    const angle=azimuth+(i%2?sign:-sign)*range(.48,1.24);
    limb(nodes[i],angle,range(.1,1.19),length*range(.32,.54),radii[i]*.72,depth-1);
   }
  }else{
   // Fine shoots and a few remaining leaves, with gaps for the sky.
   const bare=rand()<.62;
   for(let i=0;i<3;i++){
    const a=azimuth+range(-1.6,1.6);
    const p=nodes[1].clone().lerp(nodes[2],rand());
    const dir=radial(a,range(.08,.27),range(.04,.31));
    blade(plants,p,dir,radial(a+1.57,.011),twig);
    if(!bare)for(let k=0;k<4;k++){
     const tip=p.clone().addScaledVector(dir,rand()),angle=range(0,TAU);
     leaf(plants,tip,radial(angle,range(.07,.17),range(-.13,.06)),radial(angle+1.57,.047,.018),pick(dry));
    }
   }
  }
 }

 function oak(x,z,sign){
  const base=v(x,-.1,z),nodes=[],radii=[.55,.37,.31,.29,.26,.23,.18,.14,.08,.04,.008];
  const bend=[0,.03,.13,.06,-.18,.03,.32,.14,-.27,-.53,-.42];
  [0,.45,1.26,2.1,2.81,3.54,4.27,5.22,6.14,7.23,7.85].forEach((y,i)=>{
   nodes.push(base.clone().add(v(sign*bend[i],y,Math.sin(i*.94)*.14)));
  });
  stem(nodes,radii,12);
  for(let i=0;i<8;i++){
   const a=i/8*TAU+rand()*.28;
   stem([nodes[1],base.clone().add(radial(a,.51,.18)),base.clone().add(radial(a+range(-.3,.3),range(.85,1.35),-.05))],[.22,.14,.012],6);
  }
  const inwards=sign>0?Math.PI:0;
  limb(nodes[4],inwards-.18,.5,3.65,.161,2);
  limb(nodes[4],inwards+2.86,.42,3.45,.146,2);
  for(let i=0;i<7;i++){
   const j=5+Math.floor(i/2);
   limb(nodes[j],inwards+1.16+i*2.39,range(.15,.83),range(2.5,4.0)-(j-5)*.24,radii[j]*.66,2);
  }
  for(let i=0;i<24;i++){
   const p=base.clone().add(radial(range(0,TAU),range(.4,1.1),.055));
   tuft(p,range(.13,.41));
  }
 }

 // Distant spruce silhouettes. Staggered whorls leave slivers of sky between
 // the branches and give each stand a different outline from every direction.
 function spruce(x,z,h){
  const foot=v(x,-.06,z),needle=new T.Color(pick([0x162326,0x192726,0x22302f,0x202c2e]));
  const lean=range(-.58,.58),width=h*range(.115,.19);
  const top=v(lean,h,0);
  for(const a of [0,Math.PI*.5])blade(pines,foot,top,radial(a,.23),needle);
  const start=range(.13,.35),phase=range(0,TAU);
  for(let j=0;j<8;j++){
   const f=start+(1-start)*j/8;
   const center=foot.clone().addScaledVector(top,f);
   const apex=pines.point(foot.clone().addScaledVector(top,Math.min(1,f+.235)),needle,.89+f*.42);
   let last,first;
   for(let i=0;i<14;i++){
    const angle=phase+j*.76+i/14*TAU;
    const reach=width*(1-f)**.7*(i%2?range(.4,.8):range(1,1.35));
    const pos=center.clone().add(radial(angle,reach,-reach*range(.1,.48)));
    const k=pines.point(pos,needle,range(.47,1.03));
    if(i)pines.triangle(last,k,apex);else first=k;
    last=k;
   }
   pines.triangle(last,first,apex);
  }
 }

 const beds=[
  [0,15.7,3.2,28.9],[-11,15.1,19,2.5],[11,16.1,18.5,2.4],
  [17,7.4,2.1,14],[-21,16.1,2.1,5.2],[22,17.4,2.1,3.7]
 ];
 const paved=(x,z)=>beds.some(([a,b,w,d])=>Math.abs(x-a)<w*.5&&Math.abs(z-b)<d*.5);
 const indoors=(x,z)=>ROOMS.some(r=>Math.abs(x-r.x)<r.w*.5+.15&&Math.abs(z-r.z)<r.d*.5+.15);

 function tuft(p,h){
  const c=pick(green);
  for(let i=0;i<8;i++){
   const angle=i*2.4+rand()*.55;
   const start=p.clone().add(radial(angle,rand()*.12));
   const rise=h*range(.55,1.15);
   blade(plants,start,radial(angle,h*range(.08,.65),rise),radial(angle+1.57,range(.007,.023)),c,.17);
  }
 }
 function fern(x,z,scale){
  const base=v(x,-.05,z);
  for(let i=0;i<7;i++){
   const angle=i*2.4+rand()*.48,c=pick(green);
   const side=radial(angle+1.57,1);
   const length=range(.33,.56)*scale;
   let last=base;
   for(let j=1;j<=7;j++){
    const t=j/7;
    const p=base.clone().add(radial(angle,t*length,length*Math.sin(t*2.48)));
    blade(plants,last,p.clone().sub(last),side.clone().multiplyScalar(.01),c);
    if(j>=2)for(const sign of [-1,1]){
     const dir=radial(angle,.041,.046-t*.04).addScaledVector(side,sign*(1.15-t)*length*.29);
     blade(plants,p,dir,radial(angle,.019,.005),c);
    }
    last=p;
   }
  }
 }
 function flower(x,z){
  const base=v(x,-.05,z),h=range(.25,.55),c=pick(green);
  const stem=radial(range(0,TAU),.071,h);
  blade(plants,base,stem,v(.011,0,0),c);
  const k=pick(flowerColors);
  for(let i=0;i<7;i++){
   const p=base.clone().addScaledVector(stem,1-i*.038);
   blade(plants,p,radial(i*2.4,.039,.023),radial(i*2.4+1.57,.025,.02),k,.69);
  }
 }

 function bramble(x,z,h){
  const foot=v(x,-.07,z);
  for(let i=0;i<13;i++){
   const a=range(0,TAU),spread=rand();
   const shoot=radial(a,h*(.18+spread*.63),h*(1-spread*.45)*range(.8,1.18));
   blade(plants,foot,shoot,radial(a+1.57,.013),twig);
   for(let j=0;j<8;j++){
    const theta=a+2.4*j;
    const p=foot.clone().addScaledVector(shoot,.32+.094*j);
    const direction=radial(theta,range(.12,.21),range(-.06,.12));
    leaf(plants,p,direction,radial(theta+1.57,.069,.028),rand()<.16?pick(dry):pick(green));
   }
  }
 }

 function vine(x,z,h){
  const phase=range(0,TAU);
  let p=v(x,0,z);
  for(let i=0;i<h/.108;i++){
   const y=(i+1)*.108;
   const t=v(x+.11*Math.sin(phase+y*2.37)+range(-.04,.04),y,z+range(-.008,.022));
   blade(plants,p,t.clone().sub(p),v(.015,0,0),twig);
   for(const sign of [-1,1]){
    const width=range(.09,.24)*(1-.45*y/h);
    const start=p.clone().lerp(t,rand());
    const dir=v(sign*width,range(-.2,.03),rand()*.054);
    const side=v(-dir.y*.44,dir.x*.44,.027);
    leaf(plants,start,dir,side,pick(ivy));
   }
   p=t;
  }
 }

 for(let side=0;side<4;side++)for(let i=0;i<32;i++){
  const a=range(-33,33),b=range(28.6,38)*(side%2?1:-1);
  spruce(side>=2?a:b,side>=2?b:a,range(7.5,18.4));
 }
 oak(...OAKS[0],-1);
 oak(...OAKS[1],1);
 for(const sign of [-1,1]){
  for(const [x,z,height] of [[9.23,2.09,5.7],[9.56,2.1,3.7],[8.46,1.2,6.3],[8.16,1.23,4.6],[5.5,1.22,2.8]]){
   vine(sign*x,z,height*range(.77,1.04));
  }
  for(let j=0;j<8;j++)fern(sign*range(2.5,8.15),range(1.48,2.34),range(.75,1.34));
  for(let j=0;j<5;j++)fern(sign*range(2.13,3.33),range(4.4,12.9),range(.63,.98));
  for(let i=0;i<240;i++){
   const x=sign*(1.68+rand()**2*1.95),z=range(1.65,23.5);
   if(paved(x,z))continue;
   tuft(v(x,-.054,z),range(.1,.31));
   if(rand()<.09)flower(x,z);
  }
 }
 for(let i=0;i<1180;i++){
  const x=range(-26.5,26.5),z=range(-22.5,23.5);
  if(indoors(x,z)||paved(x,z))continue;
  tuft(v(x,-.053,z),range(.13,.33));
 }
 // Fallen copper leaves collect at the edges of the path, leaving its
 // centre free to reflect the lanterns and the tower windows.
 for(let i=0;i<740;i++){
  const x=i<215?(rand()<.5?-1:1)*(1.56-rand()**2*1.32):range(-9,9);
  const z=range(2,18.8),a=range(0,TAU),size=range(.054,.14);
  const onPath=paved(x,z);
  const delta=radial(a,size,range(0,.013)),c=pick(dry);
  if(onPath!==paved(x+delta.x,z+delta.z))continue;
  leaf(litter,v(x,onPath?.012:-.037,z),delta,radial(a+1.57,size*.42,.004),c);
 }
 for(const wall of LEVELS[0].walls){
  if(wall.kind!=='hedge')continue;
  const {x1,x2,z1,z2,height}=wall,long=x2-x1>z2-z1;
  const n=Math.ceil(Math.max(x2-x1,z2-z1)*7);
  for(let i=0;i<n;i++){
   const t=(i+rand())/n;
   const offset=rand()<.5?-.37:.37;
   const p=v(x1+(x2-x1)*t+(long?0:offset),height-.044,z1+(z2-z1)*t+(long?offset:0));
   const dir=radial(range(0,TAU),.144,range(.08,.22));
   blade(plants,p,dir,long?v(.129,0,.03):v(.025,0,.128),pick(green),.26);
  }
 }
 for(const sign of [-1,1]){
  for(const [x,z,h] of [[8.3,1.67,.82],[7.75,1.71,.56],[5.16,1.56,.62],[3.07,1.68,.54],[2.65,1.81,.42],[10.63,1.04,.81]]){
   bramble(sign*x,z,h*range(.85,1.13));
  }
 }

 const leaves=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const bark=kit.material('bark').clone();
 bark.vertexColors=true;
 boughs.finish(root,'Ekarnas grenar',bark,true);
 plants.finish(root,'Undervegetation',leaves);
 litter.finish(root,'Höstlöv',leaves);
 pines.finish(root,'Granskog',new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false,false);
}
