export const HEIGHT = 3.3;

export const SPAWN = {x:0,z:13,y:0,yaw:0};
export const STAIR = {x1:-8.4,x2:-5.7,z1:-11.2,z2:-3.5};
export const LADDER = {x:8.75,z:-5.4};
export const SHOP = {x:-21,z:11,y:0};
export const EXIT = {x:0,z:22.6,y:0};
export const KEYS = [
 {id:'cottage',x:22.7,z:11.3,y:0,label:'Nyckeln i stugan'},
 {id:'garden',x:25.7,z:-12.5,y:0,label:'Nyckeln i häcklabyrinten'},
 {id:'attic',x:5.9,z:-14.2,y:HEIGHT,label:'Nyckeln på övervåningen'}
];
export const COINS = [
 [-4,15,0],[4,14,0],[9,10,0],[-12,6,0],[-19,15,0],[15,12,0],[23,17,0],[26,8,0],
 [16,1,0],[24,-3,0],[29,-8,0],[28,-13,0],[-5,-.8,0],[6,-2.8,0],[-.8,-7,0],
 [5.5,-12.5,0],[-7,-12.5,HEIGHT],[-2,-14,HEIGHT],[3,-4.8,HEIGHT],[8,-12.2,HEIGHT],[-12,-16,0],[10,-20,0]
];
export const HIDES = [
 {x:-5,z:-6,y:0},{x:5,z:-9,y:0},{x:8,z:-15,y:0},{x:-8,z:-14,y:0},
 {x:-4,z:-14,y:HEIGHT},{x:7,z:-5,y:HEIGHT},{x:-7,z:-15,y:HEIGHT},
 {x:27,z:-3,y:0},{x:18,z:-12,y:0},{x:28,z:-11.7,y:0},
 {x:-14,z:3,y:0},{x:12,z:7,y:0},{x:-13,z:-18,y:0},{x:11,z:-16,y:0},
 {x:-25,z:-5,y:0},{x:23,z:14,y:0},
 {x:4.6,z:26.2,y:0},{x:-6.2,z:27,y:0},{x:8.3,z:23.3,y:0}
];
export const VILLAGERS = [
 {name:'Ester',color:'#7e4441',path:[[-12,15],[-9,13],[-12,9],[-16,10]],line:'Jag såg någon vid trappan. Ta ficklampan med dig.'},
 {name:'Noel',color:'#385b69',path:[[9,15],[13,10],[16,13],[13,20]],line:'En nyckel finns i stugan. Jag vågade bara gå fram till dörren.'},
 {name:'Tam',color:'#756442',path:[[-26,3],[-26,7],[-24,15],[-19,18]],line:'Hon går långsamt. Se till att du har en annan väg ut.'}
];
export const WALLS=[];
export const ROOMS=[
 {x:0,z:-8,w:20,d:18,kind:'manor'},
 {x:-21,z:10,w:9,d:8,kind:'shop'},
 {x:22,z:12,w:8,d:8,kind:'cottage'}
];
const fixtures=[
 [-21,11,0],[21,10,0],[-5,-13,0],[-7,-15,HEIGHT],[7,-12,HEIGHT],[-7,-1,0]
];

function horiz(x1,x2,z,level=0,kind='plaster',height=HEIGHT){
 WALLS.push({x1,x2,z1:z-.13,z2:z+.13,level,kind,height});
}
function vert(x,z1,z2,level=0,kind='plaster',height=HEIGHT){
 WALLS.push({x1:x-.13,x2:x+.13,z1,z2,level,kind,height});
}
function shell(room,level){
 const {x,z,w,d,kind}=room, left=x-w/2,right=x+w/2,front=z+d/2,back=z-d/2;
 const type=kind==='manor'?'brick':'timber';
 if(!level&&kind==='manor'){
  horiz(left,-1.1,back,level,type);
  horiz(1.1,right,back,level,type);
 }else horiz(left,right,back,level,type);
 vert(left,back,front,level,type);
 vert(right,back,front,level,type);
 if(level)horiz(left,right,front,level,type);
 else {
  const opening=kind==='manor'?1.6:1.05;
  horiz(left,x-opening,front,level,type);
  horiz(x+opening,right,front,level,type);
 }
}
for(const room of ROOMS)shell(room,0);
shell(ROOMS[0],1);
for(const [x,z,y] of fixtures)WALLS.push({x1:x-1.27,x2:x+1.27,z1:z-.43,z2:z+.43,level:Number(y>0),kind:'fixture'});
horiz(-10,-4.9,-2.7);
horiz(-3.4,-1.4,-8);
horiz(1.5,6.2,-8);
horiz(7.8,10,-8);
vert(-4.85,-16.8,-13.5);
vert(-4.85,-10.9,-6.3);
vert(3.7,-16.8,-12.9);
vert(3.7,-11.3,-8);
horiz(-4.85,1,-12);
horiz(2.6,3.7,-12);
vert(5.35,-7.9,-5.8);
vert(5.35,-3.9,.85);
horiz(-9.9,-6.5,-12.8,1);
horiz(-5.1,-3.2,-12.8,1);
vert(-3.1,-12.8,-8.1,1);
vert(2.6,-16.9,-14.6,1);
vert(2.6,-12.5,-8.5,1);
horiz(2.6,4.2,-8.5,1);
horiz(6.6,9.9,-8.5,1);
horiz(-3.1,-.8,-3.2,1);
horiz(.9,5.6,-3.2,1);

const hedge='hedge';
horiz(-27,-2.05,24,0,hedge,2.7);
horiz(2.05,27,24,0,hedge,2.7);
horiz(-27,27,-23,0,hedge,2.7);
vert(-27,-23,24,0,hedge,2.7);
vert(27,-23,24,0,hedge,2.7);
vert(14,-15.7,-3.5,0,hedge,2.2);
vert(14,-1.5,4.7,0,hedge,2.2);
horiz(14,26.6,-15.7,0,hedge,2.2);
vert(26.6,-15.7,4.7,0,hedge,2.2);
horiz(14,22.9,4.7,0,hedge,2.2);
horiz(25.1,26.6,4.7,0,hedge,2.2);
horiz(17,23.5,1.6,0,hedge,2.2);
horiz(14,22,-5.6,0,hedge,2.2);
horiz(24.4,26.6,-5.6,0,hedge,2.2);
vert(19,-14.1,-8.3,0,hedge,2.2);
vert(24,-12.2,-5.6,0,hedge,2.2);
horiz(24,25.1,-9.1,0,hedge,2.2);
vert(16.7,-3.3,1.6,0,hedge,2.2);

// The trunks are solid at eye level. Use the same bounds for navigation,
// line of sight, movement and shots. The original view gets matching trunks.
export const OAKS=[[-5.45,7.65],[6.2,7.35]];
for(const [x,z] of OAKS)WALLS.push({x1:x-.27,x2:x+.27,z1:z-.27,z2:z+.27,level:0,kind:'fixture',height:4});
const baseWalls=[...WALLS];
const wall=(x1,x2,z1,z2,height=3.1)=>({x1,x2,z1,z2,height,level:0,kind:'brick'});
const key=(id,x,z,label,y=0)=>({id,x,y,z,label});
const barrier=(x,z,w,d,height,kind)=>({x,z,w,d,height,kind});
function enclosed(sections){
 return [
  wall(-12,-11.6,-12,12),wall(11.6,12,-12,12),wall(-12,12,11.6,12),
  wall(-12,-1.7,-12,-11.65),wall(1.7,12,-12,-11.65),...sections
 ];
}
const exitNorth={x:0,z:-10.9,y:0,gateZ:-11.78};
const spawnSouth={x:0,z:9.5,y:0,yaw:0};
export const LEVELS=[
 {name:'Spökhuset', bounds:[-26.5,26.5,-22.5,23.5],spawn:SPAWN,exit:{...EXIT,gateZ:23.84},walls:baseWalls,
  keys:KEYS,coins:COINS.filter(([x,z])=>Math.abs(x)<26&&z<23),hides:HIDES.filter(p=>Math.abs(p.x)<26&&p.z<23).concat([{x:5,z:18,y:0},{x:-6,z:19,y:0}]),
  obstacles:[barrier(0,7.0,2.25,.52,.53,'timber'),barrier(11.6,12,1.4,.82,.54,'crate')],delay:15,speed:1.42,reach:2.35,
  clue:'Hitta tre nycklar. Hoppa över stocken på vägen mot huset.'},
 {name:'Den gamla kyrkogården',bounds:[-11.55,11.55,-11.55,11.55],spawn:spawnSouth,exit:exitNorth,
  walls:enclosed([wall(-12,-2.8,3.2,3.7,1.65),wall(3.2,12,3.2,3.7,1.65),wall(-3.3,-2.85,-7,1.8,2.45),wall(3.1,3.55,-3,3.4,2.45),wall(-12,-6,-4.5,-4.1,1.65),wall(5,12,-6.3,-5.9,1.65)]),
  keys:[key('grave-west',-8.5,6.4,'Nyckeln vid gravstenarna'),key('grave-east',8,-.8,'Nyckeln vid muren'),key('grave-north',-7,-8,'Nyckeln bakom mausoleet')],
  coins:[[-2,6,0],[1,-1,0],[7,6,0],[-5,-2,0],[7,-9,0]],hides:[{x:-7,z:6,y:0},{x:7,z:6,y:0},{x:7,z:-2,y:0},{x:-7,z:-2,y:0},{x:1,z:-8,y:0}],
  obstacles:[barrier(0,3.47,2.8,.56,.60,'stone'),barrier(-6,-6.1,1.3,.56,.55,'stone'),barrier(6.8,5.7,1.45,.72,.55,'stone')],delay:9,speed:2.45,reach:2.7,
  clue:'Hitta nycklarna bland gravarna. Den låga muren går att hoppa över.'},
 {name:'Källarlabyrinten',bounds:[-11.55,11.55,-11.55,11.55],spawn:spawnSouth,exit:exitNorth,
  walls:enclosed([wall(-12,-1.6,5.2,5.65),wall(1.6,7.3,5.2,5.65),wall(-7,-6.55,-1,5.2),wall(-7,3.85,-1.45,-1),wall(3.4,3.85,-1.45,2.7),wall(7.3,7.75,-6.7,5.65),wall(-12,-2.4,-6.7,-6.25),wall(1.6,7.75,-6.7,-6.25),wall(-2.4,-1.95,-9,-6.25)]),
  keys:[key('cellar-west',-9.4,1.5,'Nyckeln i västra gången'),key('cellar-raised',5.45,.35,'Nyckeln på lådan',.67),key('cellar-east',9.5,-8.3,'Nyckeln i norra gången')],
  coins:[[-5,7,0],[-4,2,0],[1,-3,0],[-.2,-8.5,0],[9,-2,0]],hides:[{x:-8.8,z:2,y:0},{x:8.8,z:6,y:0},{x:5,z:2,y:0},{x:-3.5,z:-3,y:0},{x:1,z:-8,y:0}],
  obstacles:[barrier(0,5.42,1.8,.64,.60,'crate'),barrier(5.45,.35,1.28,.88,.67,'crate'),barrier(9.55,-4.4,1.7,.58,.62,'timber')],delay:6,speed:3.65,reach:3.05,
  clue:'Korta, trånga gångar. Hoppa upp på lådan för att nå en av nycklarna.'}
];
let activeLevel=0;
export function selectLevel(index){
 activeLevel=index;
 WALLS.splice(0,WALLS.length,...LEVELS[index].walls);
 maps.clear();
}
export function hurdleHeight(x,z,radius=.26){
 let height=0;
 for(const b of LEVELS[activeLevel].obstacles){
  if(Math.abs(x-b.x)<b.w/2+radius&&Math.abs(z-b.z)<b.d/2+radius)height=Math.max(height,b.height);
 }
 return height;
}

export function insideManor(x,z,pad=0){
 return Math.abs(x)<10-pad && z>-17+pad && z<1-pad;
}
export function onStairs(x,z){
 return activeLevel===0&&x>STAIR.x1&&x<STAIR.x2&&z>STAIR.z1&&z<STAIR.z2;
}
export function wallAt(x,z,y,radius){
 const upper=y>HEIGHT*.61;
 return WALLS.some(w=>{
  if(w.level!==Number(upper)&&!(w.level===0&&onStairs(x,z)))return false;
  const pad=radius+(w.kind==='hedge'?.285:0);
  return x+pad>w.x1&&x-pad<w.x2&&z+pad>w.z1&&z-pad<w.z2;
 });
}
export function canWalk(x,z,y,radius=.26,feet=y){
 const [left,right,back,front]=LEVELS[activeLevel].bounds;
 if(x<left||x>right||z<back||z>front)return false;
 const hurdle=hurdleHeight(x,z,radius);
 if(hurdle>0&&feet<hurdle-.015)return false;
 if(y>HEIGHT*.61&&!insideManor(x,z,.18))return false;
 return !wallAt(x,z,y,radius);
}
export function groundHeight(x,z,current){
 if(activeLevel!==0)return 0;
 if(onStairs(x,z))return HEIGHT*(STAIR.z2-z)/(STAIR.z2-STAIR.z1);
 if(x>=STAIR.x1&&x<=STAIR.x2&&z<=STAIR.z1&&z>STAIR.z1-.68&&current>=HEIGHT-.7)return HEIGHT;
 return current>HEIGHT*.53?HEIGHT:0;
}
export function clearSight(from,to,radius=0){
 const n=Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)/.25);
 for(let i=1;i<n;i++){
  const t=i/n;
  if(wallAt(from.x+(to.x-from.x)*t,from.z+(to.z-from.z)*t,from.y+(to.y-from.y)*t,radius))return false;
 }
 return true;
}
export function traceShot(player,range){
 const horizontal=Math.cos(player.pitch),dx=-Math.sin(player.yaw)*horizontal,dz=-Math.cos(player.yaw)*horizontal;
 const dy=Math.sin(player.pitch),eye=player.y+(player.lift??0)+1.67;
 for(let distance=.15;distance<=range+.15;distance+=.15){
  const length=Math.min(distance,range);
  const point={x:player.x+dx*length,y:eye+dy*length,z:player.z+dz*length};
  const hit=WALLS.some(w=>{
   const pad=w.kind==='hedge'?.285:0;
   const lower=w.level*HEIGHT;
   return point.x>w.x1-pad&&point.x<w.x2+pad&&point.z>w.z1-pad&&point.z<w.z2+pad&&
    point.y>=lower&&point.y<lower+(w.height??1.17);
  })||point.y<Math.max(.04,hurdleHeight(point.x,point.z,0));
  if(hit||length===range)return {...point,distance:length,hit};
 }
}
const gridMin=-31,gridSize=63;
const nodeId=(x,z)=>(Math.round(z)-gridMin)*gridSize+Math.round(x)-gridMin;
const nodePoint=id=>({x:id%gridSize+gridMin,z:Math.floor(id/gridSize)+gridMin});
const pointDistances=[-1,1,-gridSize,gridSize];
const maps=new Map();

export function navigate(from,to,radius=.4){
 const routeClear=(a,b)=>{
  if(!clearSight(a,b,radius))return false;
  if(a.y>.8)return true;
  const steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.24);
  for(let i=0;i<=steps;i++){
   const t=i/Math.max(steps,1);
   if(hurdleHeight(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,radius)>0)return false;
  }
  return true;
 };
 if(routeClear(from,to))return to;
 const level=Number(from.y>HEIGHT*.61), y=level*HEIGHT;
 const target=nodeId(to.x,to.z);
 const cacheKey=[target,level,radius].join('/');
 let field=maps.get(cacheKey);
 if(!field){
  field=new Int16Array(gridSize*gridSize);
  field.fill(-1);
  const queue=[];
  for(let nz=-1;nz<=1;nz++)for(let nx=-1;nx<=1;nx++){
   const p={x:Math.round(to.x)+nx,z:Math.round(to.z)+nz,y};
   if(canWalk(p.x,p.z,y,radius)&&routeClear(p,to)){
    const id=nodeId(p.x,p.z);
    field[id]=0;
    queue.push(id);
   }
  }
  for(let i=0;i<queue.length;i++){
   const at=queue[i],fromPoint=nodePoint(at);
   for(const d of pointDistances){
    const k=at+d;
    if(k<0||k>=field.length||field[k]!==-1)continue;
    const p=nodePoint(k);
    if(Math.abs(p.x-fromPoint.x)+Math.abs(p.z-fromPoint.z)!==1||
       !canWalk(p.x,p.z,y,radius)||!routeClear({...fromPoint,y},{...p,y}))continue;
    field[k]=field[at]+1;
    queue.push(k);
   }
  }
  if(maps.size>32)maps.clear();
  maps.set(cacheKey,field);
 }
 let best=null,cost=Infinity;
 for(let nz=-1;nz<=1;nz++)for(let nx=-1;nx<=1;nx++){
  const p={x:Math.round(from.x)+nx,z:Math.round(from.z)+nz,y};
  const score=field[nodeId(p.x,p.z)];
  if(score>=0&&score+.14*Math.hypot(p.x-from.x,p.z-from.z)<cost&&routeClear(from,p)){
   cost=score+.14*Math.hypot(p.x-from.x,p.z-from.z);
   best=p;
  }
 }
 return best;
}
