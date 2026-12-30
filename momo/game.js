import {createWorld} from './scene.js';
import {HEIGHT, SPAWN, STAIR, LADDER, SHOP, LEVELS, selectLevel, hurdleHeight, VILLAGERS, canWalk, groundHeight, onStairs, clearSight, navigate, traceShot} from './layout.js';

const $=id=>document.getElementById(id);
const ui=Object.fromEntries(['game','world','hud','stage','life','keys','coins','aim','notice','interaction','use','kit','lamp','swap','equipped','ammo','reload','touch','stick','thumb','run','jump','gate','start','controls','pause','dialog','dialogTitle','dialogBody','sound','hitmark','fullscreen','rotate','scare'].map(id=>[id,$(id)]));
const world=createWorld(ui.world);
const coarseInput=matchMedia('(pointer:coarse)');
let touchMode=coarseInput.matches,portrait=false;
const loadout={
 foam:{name:'Skumblaster',detail:'Snabb, kort räckvidd',capacity:8,damage:20,range:16,delay:.35,cost:0},
 pulse:{name:'Pulsblaster',detail:'Automatiska energipulser',capacity:15,damage:15,range:22,delay:.18,cost:12},
 long:{name:'Prickblaster',detail:'Lång räckvidd, låg eldtakt',capacity:4,damage:49,range:40,delay:.75,cost:15,view:'pulse'},
 flare:{name:'Raketskum',detail:'En kraftig träff får Momo att stanna längre',capacity:3,damage:62,range:19,delay:1,cost:19},
 bell:{name:'Spökbomb',detail:'Ett magiskt ljus som får Momo att stanna',capacity:1,damage:0,range:7,delay:1,cost:7}
};
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angleWrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const closeLevel=(a,b,limit=.8)=>Math.abs(a.y-b.y)<limit;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const contactDistance=.44+.26;
const itemNodes=[...world.collectibles];
const villagers=VILLAGERS.map(def=>({...def,id:def.name.toLowerCase(),x:def.path[0][0],z:def.path[0][1],y:0,next:1,model:world.person(def.color,def.name.toLowerCase())}));
const merchant={id:'merchant',name:'Butiksvärden',line:'Välkommen till Nattbutiken. Behöver du skott eller någonting som håller Momo borta?',x:SHOP.x,z:SHOP.z-.82,y:0,turn:0,model:world.person('#987555','merchant')};
const momo={x:0,z:0,y:0,model:world.momo(),active:false};
const player={...SPAWN,pitch:0,lift:0};
const checkpointKey=Laxapp.profileKey('vilja-momo-klara-v1');
let level=0, verticalSpeed=0, grounded=true, jumpUntil=-1;
// The checkpoint counts completed stages. LEVELS.length is a win, never an index.
function readCleared(){
 const value=Laxapp.read(checkpointKey,0);
 return Number.isInteger(value)?clamp(value,0,LEVELS.length):0;
}
function showMenu(){
 const cleared=readCleared(), won=cleared===LEVELS.length;
 $('playerName').textContent='Momo · '+(Laxapp.getProfile()==='elma'?'Elma':'Vilja');
 $('menuStatus').textContent=won ? 'Alla '+LEVELS.length+' banor klara! Du tog dig ut.' :
  'Tre nycklar öppnar varje grind. Ett liv per försök.';
 ui.start.textContent=won?'Spela från början':cleared?'Fortsätt · Bana '+(cleared+1):'Gå in';
 ui.start.disabled=false;
 $('levels').replaceChildren(...LEVELS.map(({name},index)=>{
  const button=document.createElement('button');
  button.type='button';
  button.disabled=index>cleared;
  const title=document.createElement('span'), status=document.createElement('small');
  title.textContent='Bana '+(index+1)+' · '+name;
  status.textContent=button.disabled?'Låst':index<cleared?'✓ Klar':'Spela';
  button.append(title,status);
  button.addEventListener('click',()=>start(index));
  return button;
 }));
}
const stage=()=>LEVELS[level];
const keys=new Set(), joystick={x:0,y:0};
const momoVoiceUrl='./momo-whisper.m4a';
const momoAudio=new Audio(momoVoiceUrl);
const npcClips=new Map([...villagers,merchant].map(actor=>{
 const clip=new Audio('./voice-'+actor.id+'.m4a');
 clip.preload='auto';clip.volume=.88;
 return [actor,clip];
}));
const ambience=$('ambience');
ambience.volume=.73;
const scream=$('scream');
const screamData=fetch('./scream-lunge-v2.m4a').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
let screamBuffer=null,scareTimer=null,npcVoice=null,speakingNpc=null,speakingUntil=0;
let soundOn=true, audioMaster=null, shotNoise=null, hitmarkUntil=0, lastHeartbeat=0;
momoAudio.preload='auto';
const voiceData=fetch(momoVoiceUrl).then(response=>response.ok?response.arrayBuffer():null).catch(()=>null);
let state='gate', time=0, last=performance.now(), animated=0, coins=0, found=0, lampOn=true;
let equipment='foam', pockets={}, lastFire=-5, recoil=0;
let noticeUntil=0, nextSpawn=0, nextVoice=0, voiceStarted=-Infinity, help=null, climb=null, runLocked=false, autoRun=false;
let lastDrink=-200,lampBoostUntil=0,audio=null,voiceBuffer=null,voiceSource=null,lastStep=0;
let aimPointer=null, movePointer=null;

const canPlay=()=>state==='play'&&!portrait;
function resetStick(){
 movePointer=null;
 joystick.x=joystick.y=0;
 autoRun=false;
 ui.stick.classList.remove('active');
 ui.thumb.style.transform='';
 updateRun();
}
function clearControls(){
 keys.clear();aimPointer=null;resetStick();
}
function updateRun(){
 ui.run.textContent=runLocked||autoRun?'Springer':'Spring';
 ui.run.setAttribute('aria-pressed',String(runLocked));
}
function syncLayout(){
 const needsRotation=touchMode&&ui.game.clientHeight>ui.game.clientWidth;
 if(portrait!==needsRotation)clearControls();
 portrait=needsRotation;
 ui.game.classList.toggle('touch-mode',touchMode);
 ui.rotate.hidden=!portrait||state==='scare';
 ui.touch.hidden=!touchMode||!canPlay();
 ui.fullscreen.hidden=state==='gate'||!document.fullscreenEnabled||!touchMode||portrait;
 ui.controls.textContent=touchMode?'Gå med vänster tumme. Svep med höger för att sikta och tryck för att skjuta. Hoppa med pilen.':
  'Gå med WASD eller piltangenterna. Sikta med musen och klicka för att skjuta. Hoppa med mellanslag, använd E för att interagera och Shift för att springa.';
}
function tone(frequency,seconds,gain=.12,kind='sine',end=frequency){
 if(!soundOn||!audio||audio.state!=='running')return;
 const at=audio.currentTime,osc=audio.createOscillator(),vol=audio.createGain();
 osc.type=kind;osc.frequency.setValueAtTime(frequency,at);osc.frequency.exponentialRampToValueAtTime(end,at+seconds);
 vol.gain.setValueAtTime(gain,at);vol.gain.exponentialRampToValueAtTime(.001,at+seconds);
 osc.connect(vol);vol.connect(audioMaster);osc.start(at);osc.stop(at+seconds);
}
function unlockAudio(){
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)();
   audioMaster=audio.createGain();audioMaster.connect(audio.destination);
   shotNoise=audio.createBuffer(1,Math.round(audio.sampleRate*.18),audio.sampleRate);
   const wave=shotNoise.getChannelData(0);
   for(let i=0;i<wave.length;i++)wave[i]=(Math.random()*2-1)*(1-i/wave.length)**3;
   void voiceData.then(data=>data&&audio.decodeAudioData(data)).then(decoded=>{voiceBuffer=decoded;}).catch(()=>{});
   void screamData.then(data=>data&&audio.decodeAudioData(data)).then(decoded=>{screamBuffer=decoded;}).catch(()=>{});
  }
  audioMaster.gain.value=soundOn?1:0;
  void audio.resume().catch(()=>{});
 }catch{}
 if(soundOn&&ambience.paused)void ambience.play().catch(()=>{});
 momoAudio.muted=true;
 void momoAudio.play().then(()=>{if(momoAudio.muted){momoAudio.pause();momoAudio.currentTime=0;}}).catch(()=>{});
}
function setSound(){
 soundOn=!soundOn;
 ui.sound.textContent=soundOn?'Ljud på':'Tyst';
 ui.sound.setAttribute('aria-pressed',String(soundOn));
 if(audioMaster)audioMaster.gain.value=soundOn?1:0;
 if(soundOn){
  unlockAudio();
 }else{
  ambience.pause();momoAudio.pause();scream.pause();stopNpcVoice();
 }
}
function stopNpcVoice(){
 npcVoice?.pause();
 npcVoice=null;speakingNpc=null;speakingUntil=0;
 window.speechSynthesis?.cancel();
}
function talk(actor){
 stopNpcVoice();
 const until=actor===merchant?6:5.5;
 notify(actor.name+' · '+actor.line,until);
 speakingNpc=actor;speakingUntil=time+until;
 actor.turn=Math.atan2(player.x-actor.x,player.z-actor.z);
 if(!soundOn)return;
 const clip=npcClips.get(actor);
 npcVoice=clip;clip.currentTime=0;
 void clip.play().catch(()=>{
  if(npcVoice!==clip||!soundOn||!('speechSynthesis' in window))return;
  const line=new SpeechSynthesisUtterance(actor.line);
  line.lang='sv-SE';
  line.pitch={ester:1.08,noel:1,tam:.83,merchant:.92}[actor.id];
  line.rate={ester:.95,noel:1,tam:.88,merchant:.97}[actor.id];
  window.speechSynthesis.speak(line);
 });
}
function shotSound(kind,struck){
 if(!soundOn||audio?.state!=='running')return;
 const shot=audio.createBufferSource(),filter=audio.createBiquadFilter(),vol=audio.createGain();
 shot.buffer=shotNoise;
 filter.type='bandpass';filter.frequency.value=kind==='flare'?440:kind==='foam'?860:1420;filter.Q.value=.65;
 vol.gain.value=kind==='flare'?.23:.16;
 shot.connect(filter);filter.connect(vol);vol.connect(audioMaster);
 shot.addEventListener('ended',()=>{shot.disconnect();filter.disconnect();vol.disconnect();});
 shot.start();
 tone(kind==='flare'?104:kind==='foam'?296:462,.16,.105,'triangle',kind==='flare'?44:82);
 if(struck)tone(106,.22,.12,'triangle',49);
}
function sayMomo(){
 if(!soundOn)return;
 voiceStarted=time;
 const volume=clamp(1-near(momo,player)/29,.19,.90);
 if(voiceBuffer&&audio?.state==='running'){
  const source=audio.createBufferSource(),gain=audio.createGain();
  const pan=audio.createStereoPanner?.();
  source.buffer=voiceBuffer;gain.gain.value=volume;source.connect(gain);
  if(pan){
   const dx=momo.x-player.x,dz=momo.z-player.z;
   pan.pan.value=clamp((dx*Math.cos(player.yaw)-dz*Math.sin(player.yaw))/Math.max(3,near(momo,player)),-.7,.7);
   gain.connect(pan);pan.connect(audioMaster);
  }else gain.connect(audioMaster);
  voiceSource=source;
  source.addEventListener('ended',()=>{if(voiceSource===source)voiceSource=null;source.disconnect();gain.disconnect();pan?.disconnect();});
  source.start();return;
 }
 momoAudio.muted=false;momoAudio.volume=volume;
 momoAudio.currentTime=0;
 void momoAudio.play().catch(()=>{});
}
function notify(text,seconds=2.3){
 ui.notice.textContent=text;
 noticeUntil=time+seconds;
}
function updateHud(){
 ui.stage.textContent=(level+1)+' / '+LEVELS.length;
 ui.keys.textContent=found+' / '+stage().keys.length;
 ui.coins.textContent=coins;
 ui.equipped.textContent=loadout[equipment].name;
 const ammo=pockets[equipment];
 ui.ammo.textContent=equipment==='bell'?ammo.rounds:ammo.rounds+' / '+ammo.reserve;
 ui.lamp.setAttribute('aria-pressed',String(lampOn));
}
function start(index=level){
 if(!Number.isInteger(index)||index<0||index>=LEVELS.length||index>readCleared())return;
 level=index;
 selectLevel(level);
 world.showLevel(level);
 for(const actor of [...villagers,merchant])actor.active=level===0;
 for(const v of villagers)Object.assign(v,{x:v.path[0][0],z:v.path[0][1],next:1,moving:false});
 unlockAudio();
 stopNpcVoice();
 clearTimeout(scareTimer);ui.scare.hidden=true;
 scream.pause();scream.currentTime=0;
 if(document.pointerLockElement)document.exitPointerLock?.();
 Object.assign(player,stage().spawn,{pitch:index===0?.194:0,lift:0});time=0;verticalSpeed=0;grounded=true;jumpUntil=-1;coins=8;found=0;lampOn=true;ui.life.textContent='1';
 pockets={foam:{rounds:8,reserve:24}};equipment='foam';lastFire=-5;recoil=0;
 noticeUntil=0;lastDrink=-200;lampBoostUntil=0;nextSpawn=stage().delay;nextVoice=Infinity;voiceStarted=-Infinity;
 lastStep=0;hitmarkUntil=0;lastHeartbeat=0;ui.hitmark.hidden=true;world.resetShots();help=null;climb=null;runLocked=false;clearControls();
 Object.assign(momo,{active:false,x:0,y:0,z:0,stunned:0,lastSeen:0,teleportAfter:0,lunging:false,target:null});
 for(const item of itemNodes)item.node.visible=item.stage===level;
 ui.notice.textContent='';ui.dialog.hidden=true;ui.gate.hidden=true;
 for(const control of [ui.hud,ui.aim,ui.kit,ui.pause,ui.sound])control.hidden=false;
 state='play';syncLayout();updateHud();notify(stage().clue,4.5);
}
function closeDialog(){
 ui.dialog.hidden=true;
 state='play';clearControls();syncLayout();
}
function dialog(mode,title,content,buttons){
 state=mode;clearControls();syncLayout();
 if(mode!=='shop')stopNpcVoice();
 momoAudio.pause();
 if(voiceSource){voiceSource.stop();voiceSource=null;}
 if(document.pointerLockElement)document.exitPointerLock?.();
 ui.dialogTitle.textContent=title;
 ui.dialogBody.replaceChildren();
 if(content){const p=document.createElement('p');p.textContent=content;ui.dialogBody.append(p);}
 const row=document.createElement('div');row.className='row';
 for(const [label,action,primary] of buttons){
  const b=document.createElement('button');b.textContent=label;if(primary)b.className='primary';
  b.addEventListener('click',action);row.append(b);
 }
 ui.dialogBody.append(row);ui.dialog.hidden=false;row.querySelector('button')?.focus();
}
function pause(){
 if(state==='play')dialog('paused','Pausat','Spelet fortsätter där du är.',[['Fortsätt',closeDialog,true],['Börja om banan',()=>start()],['Till huvudmenyn',()=>location.reload()]]);
}
function openGate(){
 const next=level+1;
 // Another tab may already have completed more stages.
 if(next>readCleared())Laxapp.save(checkpointKey,next);
 if(next===LEVELS.length){
  dialog('won','Du tog dig ut','Du klarade alla tre banorna.',
   [['Spela från början',()=>start(0),true],['Till huvudmenyn',()=>location.reload()]]);
  return;
 }
 dialog('advance','Grinden är öppen',LEVELS[next].name+' väntar. Momo är snabbare där.',
  [['Till bana '+(next+1),()=>start(next),true]]);
}
function end(){
 dialog('dead','Momo hann ikapp','Håll avstånd och håll koll på var hon senast syntes.',
  [['Försök igen',()=>start(),true],['Till huvudmenyn',()=>location.reload()]]);
}
function caught(){
 if(state!=='play')return;
 state='scare';clearControls();stopNpcVoice();syncLayout();
 ui.life.textContent='0';
 ui.scare.hidden=false;
 ambience.pause();
 scareTimer=setTimeout(()=>{ui.scare.hidden=true;end();},1080);
 momoAudio.pause();
 if(voiceSource){voiceSource.stop();voiceSource=null;}
 if(document.pointerLockElement)document.exitPointerLock?.();
 if(soundOn&&screamBuffer&&audio?.state==='running'){
  const source=audio.createBufferSource();
  source.buffer=screamBuffer;source.connect(audioMaster);
  source.addEventListener('ended',()=>source.disconnect());
  source.start();
 }else if(soundOn){
  scream.currentTime=0;void scream.play().catch(()=>{});
 }
}
function award(n){coins+=n;updateHud();}
function equip(id){
 equipment=id;lastFire=-5;updateHud();
}
function cycleTools(){
 if(state!=='play')return;
 const all=Object.keys(pockets);
 equip(all[(all.indexOf(equipment)+1)%all.length]);
}
function reload(){
 if(state!=='play'||equipment==='bell')return;
 const ammo=pockets[equipment],n=Math.min(loadout[equipment].capacity-ammo.rounds,ammo.reserve);
 if(n>0){
  ammo.rounds+=n;ammo.reserve-=n;lastFire=time;updateHud();tone(122,.1,.075,'triangle',194);
 }else if(!ammo.rounds)notify('Slut på skott. Fyll på i Nattbutiken.');
}
function shop(){
 dialog('shop','Nattbutiken',merchant.line+' Du har '+coins+' mynt.',[['Stäng butiken',closeDialog]]);
 const list=document.createElement('div');list.className='shop';
 const add=(name,desc,price,action,disabled=false)=>{
  const b=document.createElement('button'), text=document.createElement('span'), small=document.createElement('small'), cost=document.createElement('b');
  text.textContent=name;small.textContent=desc;text.append(small);cost.textContent=price+' mynt';b.append(text,cost);
  b.disabled=disabled||price>coins;
  b.addEventListener('click',()=>{coins-=price;action();updateHud();tone(390,.16,.08,'sine',570);shop();});
  list.append(b);
 };
 for(const [id,tool] of Object.entries(loadout))if(id!=='foam'){
  add(tool.name,tool.detail,tool.cost,()=>{
   if(id==='bell'&&pockets.bell)pockets.bell.rounds++;
   else pockets[id]={rounds:tool.capacity,reserve:id==='bell'?0:tool.capacity*2};
   equip(id);
  },id!=='bell'&&Boolean(pockets[id]));
 }
 add('Skott',equipment==='bell'?'12 skott till skumblastern':'12 skott till '+loadout[equipment].name,5,()=>{
  pockets[equipment==='bell'?'foam':equipment].reserve+=12;
 });
 add('Lampolja','Stärker ficklampan tillfälligt',4,()=>{lampOn=true;lampBoostUntil=time+80;});
 add('Bränsledunk','Driver gårdens reservbelysning tillfälligt',6,()=>{lampOn=true;lampBoostUntil=time+120;lastDrink=time;});
 ui.dialogBody.insertBefore(list,ui.dialogBody.lastElementChild);
}
function getHelp(){
 if(climb)return null;
 const {exit,keys}=stage();
 const ready=found===keys.length;
 const list=[
  {distance:closeLevel(player,exit)?near(player,exit):Infinity,max:1.65,
   label:ready?'Öppna grinden':'Undersök grinden',
   action:()=>ready?openGate():notify('Grinden behöver '+(keys.length-found)+' nycklar till.')},
 ];
 if(level===0)list.push(
  {distance:closeLevel(player,SHOP)&&clearSight(player,{x:SHOP.x,y:0,z:SHOP.z+.58})?near(player,SHOP):Infinity,
   max:3.65,label:'Öppna Nattbutiken',action:()=>{shop();talk(merchant);}},
  {distance:near(player,LADDER),max:1.02,label:player.y>HEIGHT/2?'Klättra ner':'Klättra upp',action:startClimb},
  ...villagers.map(v=>({distance:closeLevel(v,player)?near(player,v):Infinity,max:1.7,label:'Prata med '+v.name,action:()=>talk(v)}))
 );
 return list.filter(p=>p.distance<p.max).sort((a,b)=>a.distance-b.distance)[0]??null;
}
function act(){
 if(state==='play')help?.action();
}
function startClimb(){
 if(climb||!grounded)return;
 const up=player.y<HEIGHT*.5;
 climb={start:time,y:player.y,up,x:player.x,z:player.z};
 notify(up?'Klättrar upp':'Klättrar ner',1.4);
}
function updateClimb(){
 const u=clamp((time-climb.start)/1.35,0,1), ease=u*u*(3-2*u);
 player.x=climb.x+(LADDER.x-climb.x)*Math.min(1,u*5);
 player.z=LADDER.z+(climb.z-LADDER.z)*(1-Math.min(1,u*5))-Math.max(0,(u-.8)*4)*(climb.up?1:-1);
 player.y=climb.y+((climb.up?HEIGHT:0)-climb.y)*ease;
 if(u===1)climb=null;
}
function jump(){
 if(canPlay()&&!climb)jumpUntil=time+.13;
}
function updateJump(dt){
 if(grounded&&jumpUntil>=time){
  verticalSpeed=5.5;
  grounded=false;
  jumpUntil=-1;
 }
 verticalSpeed-=14.8*dt;
 const floor=hurdleHeight(player.x,player.z);
 const next=player.lift+verticalSpeed*dt;
 if(next<=floor){
  player.lift=floor;
  verticalSpeed=0;
  grounded=true;
 }else{
  player.lift=next;
  grounded=false;
 }
}
function advancePlayer(dt){
 if(climb){updateClimb();return true;}
 let x=joystick.x+Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
 let z=-joystick.y+Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'));
 const n=Math.hypot(x,z);
 if(n<.05){updateJump(dt);return false;}
 const speed=runLocked||autoRun||keys.has('shift')?4.85:2.95;
 const factor=dt*speed/Math.max(1,n);
 x*=factor;z*=factor;
 const sin=Math.sin(player.yaw),cos=Math.cos(player.yaw);
 const dx=x*cos-z*sin,dz=-x*sin-z*cos;
 const tryMove=(nx,nz)=>{
  if(onStairs(player.x,player.z)&&player.y>.28&&player.y<HEIGHT-.28&&(nx<=STAIR.x1+.12||nx>=STAIR.x2-.12))return;
  const y=groundHeight(nx,nz,player.y);
  if(onStairs(nx,nz)&&!onStairs(player.x,player.z)&&Math.abs(y-player.y)>.37)return;
  if(!canWalk(nx,nz,y,.26,y+player.lift))return;
  const changed=nx!==player.x||nz!==player.z;
  Object.assign(player,{x:nx,z:nz,y});
  return changed;
 };
 const steppedX=tryMove(player.x+dx,player.z);
 const steppedZ=tryMove(player.x,player.z+dz);
 const moving=steppedX||steppedZ;
 updateJump(dt);
 if(moving&&grounded&&time-lastStep>(speed>4?.28:.43)){
  lastStep=time;tone(62+Math.random()*19,.053,.035,'triangle',34);
 }
 return moving;
}
function moveActor(actor,goal,speed,dt,radius){
 const distance=near(actor,goal);
 actor.moving=false;
 if(distance<.07)return;
 const dx=(goal.x-actor.x)/distance,dz=(goal.z-actor.z)/distance,step=Math.min(distance,speed*dt);
 const x=actor.x+dx*step,z=actor.z+dz*step;
 if(canWalk(x,actor.z,actor.y,radius)){actor.moving||=x!==actor.x;actor.x=x;}
 if(canWalk(actor.x,z,actor.y,radius)){actor.moving||=z!==actor.z;actor.z=z;}
 actor.turn=Math.atan2(dx,dz);
}
function inView(point){
 const dx=point.x-player.x,dz=point.z-player.z;
 const forward=-Math.sin(player.yaw)*dx-Math.cos(player.yaw)*dz;
 const side=Math.cos(player.yaw)*dx-Math.sin(player.yaw)*dz;
 const aspect=ui.world.clientWidth/Math.max(1,ui.world.clientHeight);
 return forward>0&&Math.abs(side)<forward*Math.max(.85,aspect*.77)&&clearSight(point,player);
}
function spawnMomo(nearby=false){
 const y=player.y>HEIGHT*.61?HEIGHT:0;
 const candidates=[...stage().hides];
 for(let i=0;i<20;i++){
  const angle=player.yaw+Math.PI*2*i/20;
  const radius=(nearby?stage().reach+1.25:6.2)+(i%3)*1.4;
  candidates.push({x:player.x+Math.sin(angle)*radius,z:player.z+Math.cos(angle)*radius,y});
 }
 const possible=candidates.filter(p=>{
  const d=near(p,player);
  return (!nearby||near(p,momo)>3)&&closeLevel(p,player,1.2)&&d>(nearby?stage().reach+1:4.5)&&d<(nearby?9:15)&&canWalk(p.x,p.z,p.y,.45)&&!inView(p);
 });
 const target=possible[Math.floor(Math.random()*possible.length)];
 if(!target){nextSpawn=time+1.15;return false;}
 const hp=momo.active?momo.hp:410;
 Object.assign(momo,target,{active:true,hp,stunned:0,lastSeen:time,teleportAfter:time+4.5,
  lunging:false,target:null,replan:0,moving:false,turn:Math.atan2(player.x-target.x,player.z-target.z)});
 nextVoice=Math.min(nextVoice,time+.35);
 return true;
}
function touchesPlayer(){
 return Math.abs(momo.y-player.y-player.lift)<1.1&&near(momo,player)<=contactDistance&&clearSight(momo,player,.04);
}
function updateActors(dt){
 if(level===0)for(const v of villagers){
  if(v===speakingNpc&&time<speakingUntil){
   v.moving=false;v.turn=Math.atan2(player.x-v.x,player.z-v.z);continue;
  }
  const goal={x:v.path[v.next][0],z:v.path[v.next][1],y:0};
  if(near(v,goal)<.35)v.next=(v.next+1)%v.path.length;
  else moveActor(v,goal,.74,dt,.23);
 }
 if(!momo.active&&time>=nextSpawn)spawnMomo();
 if(!momo.active)return;
 if(touchesPlayer()){caught();return;}
 const d=near(momo,player), same=closeLevel(momo,player,1.28);
 const visible=same&&d<22&&inView(momo);
 if(visible)momo.lastSeen=time;
 const ready=time>=momo.stunned;
 if(ready&&!momo.lunging&&time>=momo.teleportAfter&&time-momo.lastSeen>[3.0,2.0,1.2][level]&&(!same||d>stage().reach+1.5)){
  if(!spawnMomo(true))momo.teleportAfter=time+.75;
  return;
 }
 if(time>=nextVoice){
  if(d<17&&same)sayMomo();
  nextVoice=time+(6-level)+Math.random()*3;
 }
 if(d<10&&same&&time-lastHeartbeat>.68+d*.065){
  lastHeartbeat=time;tone(61,.23,.14*(1-d/12),'sine',38);
 }
 momo.moving=false;
 if(!ready||!same){momo.lunging=false;return;}
 const attackLane=clearSight(momo,player,.36)&&hurdleHeight(player.x,player.z,.44)===0;
 momo.lunging=attackLane&&d<(momo.lunging?stage().reach+1:stage().reach);
 if(momo.lunging){
  moveActor(momo,player,11.5+level*1.8,dt,.40);
 }else{
  if(!momo.target||time>=momo.replan){
   momo.target=navigate(momo,{...player,y:momo.y},.44);
   momo.replan=time+.35;
  }
  if(momo.target)moveActor(momo,momo.target,stage().speed,dt,.44);
 }
 if(touchesPlayer())caught();
}
function aimedAt(actor,range,characterHeight){
 const dx=actor.x-player.x,dz=actor.z-player.z,rangeXZ=Math.hypot(dx,dz);
 if(rangeXZ>=range||!closeLevel(actor,player,1.25)||!clearSight(player,actor))return false;
 const bearing=Math.atan2(-dx,-dz),pitch=Math.atan2(actor.y+characterHeight-player.y-player.lift-1.67,rangeXZ);
 return Math.abs(angleWrap(bearing-player.yaw))<Math.atan2(.53,rangeXZ)&&
  Math.abs(pitch-player.pitch)<Math.atan2(characterHeight>.9?.95:.48,rangeXZ);
}
function fire(){
 if(!canPlay())return;
 const tool=loadout[equipment],ammo=pockets[equipment];
 if(time-lastFire<tool.delay)return;
 lastFire=time;
 if(!ammo.rounds){notify(ammo.reserve?'Ladda om':'Tomt. Handla i Nattbutiken.');tone(118,.047,.035,'square',76);return;}
 ammo.rounds--;recoil=1;updateHud();
 if(equipment==='bell'){
  tone(733,.57,.09,'sine',390);
  world.shot(player,traceShot(player,Math.min(4,tool.range)),'bell',false,time);
  if(momo.active&&closeLevel(momo,player,1.25)&&near(momo,player)<tool.range&&clearSight(player,momo))momo.stunned=time+5;
  notify('Spökljuset klingar ut.');
  if(!ammo.rounds)equip('foam');
  return;
 }
 const path=traceShot(player,tool.range);
 const struck=momo.active&&near(momo,player)<path.distance+.35&&aimedAt(momo,tool.range,1.67);
 const impact=struck?{x:momo.x,y:momo.y+1.68,z:momo.z,hit:true}:path;
 world.shot(player,impact,equipment,struck,time);
 shotSound(equipment,struck);
 if(!struck)return;
 hitmarkUntil=time+.17;ui.hitmark.hidden=false;
 momo.hp-=tool.damage;
 if(momo.hp<=0){
  momo.active=false;nextSpawn=time+42;award(10);
  notify('Momo har försvunnit för stunden.',3);
  return;
 }
 momo.stunned=Math.max(momo.stunned,time+(equipment==='flare'?1.5:.55));
 notify('Momo stannar till.');
}
function collect(){
 for(const item of itemNodes)if(item.node.visible&&Math.abs(player.y+player.lift-item.y)<(item.y%HEIGHT>.1?.35:.8)&&near(item,player)<.83){
  item.node.visible=false;
  if(item.key){found++;award(3);notify(item.label+(found===stage().keys.length?' · ta dig till grinden':' · '+found+'/3'),3.3);tone(480,.31,.12,'sine',780);}
  else{award(1);tone(760,.095,.043,'sine',1060);}
 }
}
function update(dt){
 time+=dt;
 const moving=advancePlayer(dt);
 help=getHelp();ui.interaction.hidden=!help;
 if(help&&ui.use.textContent!==help.label)ui.use.textContent=help.label;
 updateActors(dt);
 if(state==='play')collect();
 if(time>=noticeUntil)ui.notice.textContent='';
 if(time>=hitmarkUntil)ui.hitmark.hidden=true;
 recoil=Math.max(0,recoil-dt*5);
 return moving;
}
function loop(now){
 const elapsed=Math.min(.2,(now-last)/1000);last=now;animated+=elapsed;
 let moving=false, remaining=elapsed;
 while(canPlay()&&remaining>0){
  const dt=Math.min(.032,remaining);
  moving=update(dt)||moving;
  remaining-=dt;
 }
 for(const a of [...villagers,merchant]){
  const talking=a===speakingNpc&&time<speakingUntil&&soundOn&&npcVoice&&!npcVoice.paused&&!npcVoice.ended;
  world.actorPose(a,time,0,talking?npcVoice.currentTime:0);
 }
 const whisperAge=time-voiceStarted;
 const momoSpeaking=state==='play'&&soundOn&&whisperAge>0&&whisperAge<(voiceBuffer?.duration||momoAudio.duration||3);
 world.actorPose(momo,time,momo.stunned>time?1:0,momoSpeaking?whisperAge:0);
 const preview=state==='gate';
 const point=preview?{x:2.9,z:17.2,y:.12,yaw:.53,pitch:.185}:player;
 world.draw({player:point,time:animated,moving,lampOn,lampBoost:lampBoostUntil>time,backup:time-lastDrink<120,
  equipment:loadout[equipment].view??equipment,recoil,keys:found,preview,shotTime:time});
 requestAnimationFrame(loop);
}
function look(dx,dy,isTouch=false){
 const speed=isTouch?Math.min(.009,2.55/Math.max(270,ui.world.clientHeight)):.0044;
 player.yaw=angleWrap(player.yaw-dx*speed);
 player.pitch=clamp(player.pitch-dy*speed*.85,-1.22,1.2);
}
const arrowKeys=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift']);
window.addEventListener('keydown',ev=>{
 const key=ev.key.toLowerCase();
 if(key==='escape'&&state==='play'){ev.preventDefault();pause();return;}
 if(!canPlay())return;
 if(arrowKeys.has(key)){
  ev.preventDefault();keys.add(key);
 }
 if(ev.repeat)return;
 if(key==='e'){ev.preventDefault();act();}
 if(key==='r')reload();
 if(key==='q')cycleTools();
 if(key==='f'){lampOn=!lampOn;updateHud();}
 if(key===' '){ev.preventDefault();jump();}
 if(key==='x')fire();
});
window.addEventListener('keyup',ev=>keys.delete(ev.key.toLowerCase()));
window.addEventListener('blur',clearControls);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
document.addEventListener('mousemove',ev=>{
 if(canPlay()&&document.pointerLockElement===ui.world)look(ev.movementX,ev.movementY);
});
const tapSlop=9;
function startMove(ev,rect){
 const radius=Math.min(49,Math.max(34,rect.height*.11));
 movePointer={id:ev.pointerId,x:ev.clientX,y:ev.clientY,radius,started:ev.timeStamp,dragged:false};
 ui.stick.style.setProperty('--stick-x',ev.clientX-rect.left+'px');
 ui.stick.style.setProperty('--stick-y',ev.clientY-rect.top+'px');
 ui.stick.classList.add('active');
}
function moveStick(ev){
 const {x,y,radius}=movePointer;
 const dx=ev.clientX-x,dy=ev.clientY-y,distance=Math.hypot(dx,dy);
 movePointer.dragged||=distance>=tapSlop;
 const amount=clamp((distance-7)/(radius-7),0,1),gain=amount/Math.max(1,distance);
 joystick.x=dx*gain;joystick.y=dy*gain;
 const forward=-joystick.y;
 const sprint=forward>(autoRun?.72:.89)&&Math.abs(joystick.x)<.55;
 if(sprint!==autoRun){autoRun=sprint;updateRun();}
 ui.thumb.style.transform='translate('+joystick.x*(radius*.78)+'px,'+joystick.y*(radius*.78)+'px)';
}
ui.world.addEventListener('pointerdown',ev=>{
 const isTouch=ev.pointerType==='touch'||ev.pointerType==='pen';
 if(isTouch&&!touchMode){touchMode=true;syncLayout();}
 if(!canPlay()||ev.button>0)return;
 if(!isTouch){
  if(document.pointerLockElement===ui.world){fire();return;}
  try{const request=ui.world.requestPointerLock?.();request?.catch(()=>{});}catch{}
 }
 const rect=ui.world.getBoundingClientRect();
 if(isTouch&&ev.clientX-rect.left<rect.width*.48){
  if(movePointer)return;
  startMove(ev,rect);
 }else if(!aimPointer){
  aimPointer={id:ev.pointerId,x:ev.clientX,y:ev.clientY,startX:ev.clientX,startY:ev.clientY,
   started:ev.timeStamp,dragged:false,isTouch};
 }else return;
 ui.world.setPointerCapture?.(ev.pointerId);
});
ui.world.addEventListener('pointermove',ev=>{
 if(!canPlay())return;
 if(movePointer?.id===ev.pointerId){moveStick(ev);return;}
 if(aimPointer?.id!==ev.pointerId||document.pointerLockElement===ui.world)return;
 const pointer=aimPointer;
 const dx=ev.clientX-pointer.x,dy=ev.clientY-pointer.y;
 const distance=Math.hypot(dx,dy);
 if(!pointer.dragged&&distance<tapSlop)return;
 const scale=pointer.dragged?1:1-tapSlop/distance;
 look(dx*scale,dy*scale,pointer.isTouch);
 pointer.dragged=true;
 pointer.x=ev.clientX;pointer.y=ev.clientY;
});
function finishPointer(ev){
 const movement=movePointer?.id===ev.pointerId;
 const pointer=movement?movePointer:aimPointer?.id===ev.pointerId?aimPointer:null;
 if(!pointer)return;
 if(movement){resetStick();return;}
 aimPointer=null;
 if(ev.type!=='pointerup'||!canPlay())return;
 const distance=Math.hypot(ev.clientX-(pointer.startX??pointer.x),ev.clientY-(pointer.startY??pointer.y));
 if(!pointer.dragged&&distance<tapSlop&&ev.timeStamp-pointer.started<340)fire();
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.world.addEventListener(name,finishPointer);
for(const name of ['gesturestart','gesturechange','gestureend']){
 ui.game.addEventListener(name,ev=>ev.preventDefault(),{passive:false});
}
ui.world.addEventListener('contextmenu',ev=>ev.preventDefault());
ui.jump.addEventListener('pointerdown',ev=>{ev.preventDefault();jump();});
ui.jump.addEventListener('click',ev=>{if(ev.detail===0)jump();});
ui.run.addEventListener('click',()=>{runLocked=!runLocked;updateRun();});
ui.fullscreen.addEventListener('click',async()=>{
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else{
   await ui.game.requestFullscreen();
   try{await screen.orientation?.lock?.('landscape');}catch{}
  }
 }catch{}
});
window.addEventListener('resize',syncLayout);
window.visualViewport?.addEventListener('resize',syncLayout);
coarseInput.addEventListener?.('change',ev=>{touchMode=ev.matches;syncLayout();});
document.addEventListener('fullscreenchange',syncLayout);
ui.pause.addEventListener('click',pause);
ui.sound.addEventListener('click',setSound);
ui.use.addEventListener('click',act);
ui.swap.addEventListener('click',cycleTools);
ui.reload.addEventListener('click',reload);
ui.lamp.addEventListener('click',()=>{lampOn=!lampOn;updateHud();});
ui.start.addEventListener('click',()=>{
 const cleared=readCleared();
 start(cleared===LEVELS.length?0:cleared);
});
window.addEventListener('storage',event=>{
 if(state==='gate' && (event.key===checkpointKey || event.key===null))showMenu();
});
window.addEventListener('pageshow',event=>{if(event.persisted && state==='gate')showMenu();});
showMenu();
syncLayout();
requestAnimationFrame(loop);
