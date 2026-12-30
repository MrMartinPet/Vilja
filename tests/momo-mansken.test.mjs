import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEVELS,OAKS,canWalk,selectLevel,traceShot,hurdleHeight} from '../momo/layout.js';
import * as T from '../momo/vendor/three.module.js';

// Use the browser's pinned Three.js here too. No npm dependencies or network.
async function moduleWithThree(file){
 const url=new URL('../momo/'+file,import.meta.url);
 const three=new URL('../momo/vendor/three.module.js',import.meta.url).href;
 const source=readFileSync(url,'utf8').replace("from 'three'","from '"+three+"'");
 return import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
}
test('Bana ett · stammar blockerar steg och skott, vägen och nycklarna finns kvar',()=>{
 selectLevel(0);
 for(const [x,z] of OAKS){
  assert.equal(canWalk(x,z,0),false);
  assert.equal(traceShot({x,z:z+1,y:0,yaw:0,pitch:0},2).hit,true);
 }
 assert.equal(hurdleHeight(0,7),.53);
 for(const k of LEVELS[0].keys)assert.ok(canWalk(k.x,k.z,k.y),k.label);
 for(let i=1;i<3;i++){
  selectLevel(i);
  for(const [x,z] of OAKS)assert.ok(!LEVELS[i].walls.some(w=>w.x1===x-.27&&w.z1===z-.27));
 }
 selectLevel(0);
});
test('Material · återanvändning, normaler, varierande råhet och ocklusion',async()=>{
 const {makeSurfaces}=await moduleWithThree('surfaces.js');
 const get=makeSurfaces();
 for(const key of ['brick','wood','roof','grass','hedge','timber','plaster','stone','path','bark']){
  const mat=get(key);
  assert.equal(mat,get(key));
  assert.equal(mat.map.colorSpace,T.SRGBColorSpace);
  assert.equal(mat.normalMap.colorSpace,T.NoColorSpace);
  assert.equal(mat.roughnessMap,mat.aoMap);
  const orm=mat.aoMap.image.data;
  const normal=mat.normalMap.image.data;
  let minAO=255,roughMin=255,roughMax=0,maxSlope=0;
  for(let i=0;i<orm.length;i+=4){
   minAO=Math.min(minAO,orm[i]);
   roughMin=Math.min(roughMin,orm[i+1]);
   roughMax=Math.max(roughMax,orm[i+1]);
   maxSlope=Math.max(maxSlope,Math.abs(normal[i]-128));
  }
  assert.ok(minAO<245&&roughMax>roughMin&&maxSlope>2,key);
 }
});
test('Himmel · linjärt HDR-ljus och solida bilddata',async()=>{
 const {makeSky}=await moduleWithThree('moonlight.js');
 const sky=makeSky();
 assert.equal(sky.mapping,T.EquirectangularReflectionMapping);
 assert.equal(sky.type,T.HalfFloatType);
 assert.equal(sky.image.width,sky.image.height*2);
 let peak=0;
 for(let i=0;i<sky.image.data.length;i+=4)peak=Math.max(peak,sky.image.data[i]);
 assert.ok(peak>T.DataUtils.toHalfFloat(1)&&peak<0x7c00);
});
test('Offline · alla nya grafikmoduler och lokala importer finns i cachen',()=>{
 const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
 const files=new Set();
 function visit(path){
  if(files.has(path))return;
  files.add(path);
  const url=new URL('../momo/'+path,import.meta.url);
  const src=readFileSync(url,'utf8');
  assert.ok(sw.includes('"'+path+'"')||sw.includes('"'+path+'?'),path);
  for(const [,dep] of src.matchAll(/\bfrom\s+['"](\.[^'"\n]+?\.js)['"]/g)){
   visit(new URL(dep,url).pathname.split('/momo/').at(-1));
  }
 }
 visit('game.js');
 for(const name of ['moonlight','surfaces','garden','gear','manor','night','film'])assert.ok(files.has(name+'.js'));
});
