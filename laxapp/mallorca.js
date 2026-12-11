'use strict';
const rows = [
  [
    "One of my favourite memories is from Mallorca in Spain.",
    "Mallorca · Spain",
    "🇪🇸"
  ],
  [
    "I went horse riding with my mum and my sister.",
    "horse riding · mum · sister",
    "🐴"
  ],
  [
    "There were other people in our group too.",
    "other people · group",
    "👥"
  ],
  [
    "We rode along the beach and next to the sea.",
    "beach · sea",
    "🌊"
  ],
  [
    "It was really beautiful and amazing.",
    "beautiful · amazing",
    "☀️"
  ],
  [
    "During the ride, our group had to stop.",
    "during the ride · stop",
    "✋"
  ],
  [
    "There was a turtle in the middle of the path!",
    "turtle · path",
    "🐢"
  ],
  [
    "I did not see it myself because I was too far back in the group.",
    "did not see · far back",
    "👀"
  ]
];
const cuts = [[.35,4.16],[4.79,7.81],[7.82,10.04],[10.17,12.92],[12.94,16.12],[16.14,18.67],[18.75,21.39],[21.48,25.12]];

const el = id => document.getElementById(id);
const storageKey = 'vilja-mallorca-v1';
const saved = Laxapp.read(storageKey,{});
const known = new Set((Array.isArray(saved.known)?saved.known:[]).filter(n=>Number.isInteger(n) && rows[n]));
let index = Number.isInteger(saved.index) && rows[saved.index] ? saved.index : 0;
let mode = [0,1,2,3].includes(saved.mode) ? saved.mode : 0;
let reveal = false, started = !!saved.started;
const view = el('view'), mainPlay=el('listen'), speed=el('speed');
const tabs = [...el('modes').children];
const audio = new Audio('audio/mallorca-story.mp3');
audio.preload = 'auto';
if (['.75','.88','1'].includes(saved.speed)) speed.value=saved.speed;
audio.playbackRate=Number(speed.value);

function save(){
  started=true;
  el('noStorage').hidden=Laxapp.save(storageKey,{mode,index,known:[...known],started,speed:speed.value});
  el('reset').hidden=false;
}
function make(parent,tag,text='',cls=''){
  const node=document.createElement(tag);
  node.textContent=text;
  if (cls) node.className=cls;
  parent.append(node);
  return node;
}
function button(parent,text,fn,cls='soft'){
  const b=make(parent,'button',text,cls);
  b.addEventListener('click',fn);
  return b;
}
function english(node){node.lang='en';return node;}

// One recording with the original sentence boundaries. Never play multiple clips at once.
let current=null, pending=false, run=0, stopTimer=0, pausedAt=null;
const icon=mainPlay.querySelector('path'),playPath=icon.getAttribute('d');
function updateControls(){
  const playing=current!==null;
  const active=playing && ((mode===1||mode===2) || current===-1);
  icon.setAttribute('d',active?'M5 4h5v16H5ZM14 4h5v16h-5Z':playPath);
  mainPlay.lastElementChild.textContent=active?'Pausa':(mode===1||mode===2)?'Lyssna':pausedAt?.clip===-1?'Fortsätt lyssna':'Lyssna på hela';
  view.querySelectorAll('.line').forEach((b,i)=>{
    const selected=current===i;
    b.setAttribute('aria-pressed',String(selected));
    b.classList.toggle('speaking',selected);
  });
}
function stop(clear=true){
  ++run;
  pending=false;
  clearTimeout(stopTimer);
  if(clear) pausedAt=null;
  audio.pause();
  audio.onloadedmetadata=audio.onplaying=audio.onwaiting=audio.onended=audio.ontimeupdate=audio.onerror=null;
  current=null;
  updateControls();
}
function play(i) {
  if (current===i) {
    pausedAt={clip:i,time:audio.currentTime};
    stop(false);return;
  }
  const position=pausedAt?.clip===i ? pausedAt.time : (i<0?0:cuts[i][0]);
  stop();
  current=i;
  pending=true;
  const ticket=run;
  const end=i<0?Infinity:cuts[i][1];
  el('status').textContent='';
  updateControls();save();
  const fail=()=>{
    if(ticket!==run) return;
    stop();
    el('status').textContent='Ljudet kunde inte spelas upp. Kontrollera anslutningen och försök igen.';
  };
  function seek(){
    if(ticket!==run) return;
    audio.currentTime=position;
    pending=false;
  }
  function schedule(){
    clearTimeout(stopTimer);
    if(ticket!==run || pending || audio.paused || i<0 || audio.seeking) return;
    const left=(end-audio.currentTime)/audio.playbackRate;
    if(left<=.015){stop();return;}
    stopTimer=setTimeout(schedule,Math.max(15,left*1000));
  }
  audio.playbackRate=Number(speed.value);
  audio.onerror=fail;
  if(audio.error) audio.load();
  if(audio.readyState>=1) seek();else audio.onloadedmetadata=seek;
  audio.onended=()=>stop();
  audio.onplaying=schedule;
  audio.onwaiting=()=>clearTimeout(stopTimer);
  audio.ontimeupdate=()=>{
    if(pending||ticket!==run) return;
    if(i>=0){schedule();return;}
    const word=cuts.findIndex(([s,e])=>audio.currentTime>=s && audio.currentTime<=e);
    view.querySelectorAll('.line').forEach((b,n)=>b.classList.toggle('speaking',word===n));
  };
  const playPromise=audio.play();
  if(playPromise) playPromise.catch(fail);
}
mainPlay.onclick=()=>play(mode===0||mode===3?-1:index);
speed.onchange=()=>{audio.playbackRate=Number(speed.value);save();if(audio.ontimeupdate)audio.ontimeupdate()};
window.addEventListener('pagehide',()=>stop());
function change(next,step=index){
  mode=next;index=step;reveal=false;save();render();
}
function fullStory(){
  [[0,3,'Mallorca'],[3,5,'Havet'],[5,8,'Sköldpaddan']].forEach(([from,to,title])=>{
    const passage=make(view,'section','','passage');
    make(passage,'h2',title);
    for(let i=from;i<to;i++){
      const b=button(passage,'',()=>play(i),'line');
      b.setAttribute('aria-pressed','false');
      b.setAttribute('aria-label','Lyssna på mening '+(i+1)+'. '+rows[i][0]);
      make(b,'span',String(i+1),'lineNum');
      english(make(b,'span',rows[i][0]));
    }
  });
  button(view,'Öva mening för mening',()=>{change(1);window.scrollTo(0,0)},'primary wide');
}
function retell() {
  const box=make(view,'div','','retell');
  make(box,'h2',known.size===8?'Du kan alla åtta meningar!':'Berätta hela minnet högt');
  make(box,'p','Försök själv med hjälp av de tre ledtrådarna. Visa sedan texten och jämför.');
  const reminders=make(box,'div','','clues');
  for(const [sym,label] of [['🐴','Ridningen'],['🌊','Havet'],['🐢','Sköldpaddan']]){
    const clue=make(reminders,'div');
    make(clue,'span',sym);make(clue,'b',label);
  }
  button(box,reveal?'Dölj texten':'Visa hela texten',()=>{reveal=!reveal;render()},'primary');
  if(reveal) fullStory();
}
function practice(){
  const row=rows[index];
  const top=make(view,'div','','stepTop');
  make(top,'b',`Mening ${index+1} av 8`);
  make(top,'span',known.has(index)?'✓ Den kan jag':'');
  const box=make(view,'div','','reading');
  const cue=make(box,'span',row[2],'cue');
  cue.setAttribute('aria-hidden','true');
  english(make(box,'p',mode===1||reveal ? row[0] : row[1],'sentence')).setAttribute('aria-live','polite');
  make(box,'p',mode===1?'Lyssna och säg meningen högt.':'Säg hela meningen med hjälp av stödorden.','hint');
  button(box,mode===1?'Öva med stödord':reveal?'Dölj meningen':'Visa meningen',()=>{
    if(mode===1) change(2);
    else {reveal=!reveal;render();}
  },'quiet');
  const rate=make(view,'div','','pair');
  button(rate,known.has(index)?'Öva igen':'En gång till',()=>{
    known.delete(index);change(mode);play(index);
  });
  button(rate,'Den kan jag',()=>{
    known.add(index);
    const next=rows.findIndex((_,n)=>n>index&&!known.has(n));
    const remaining=rows.findIndex((_,n)=>!known.has(n));
    if(remaining<0){change(3,0);return;}
    change(mode,next>=0?next:remaining);
  },'primary');
  const sequence=make(view,'div','','spread');
  button(sequence,'Föregående',()=>change(mode,index-1),'quiet').disabled=index===0;
  button(sequence,'Nästa',()=>change(mode,index+1),'quiet').disabled=index===rows.length-1;
}
function render(){
  stop();
  el('status').textContent='';
  view.replaceChildren();
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));
  el('count').textContent=known.size+' av 8 meningar klara';
  mainPlay.parentElement.hidden=mode===3&&!reveal;
  el('reset').hidden=!started;
  if(mode===0) fullStory();
  else if(mode===3) retell();
  else practice();
  updateControls();
}
tabs.forEach((b,i)=>b.onclick=()=>change(i));
el('reset').onclick=()=>{
  if(known.size && !confirm('Nollställa dina markeringar för Mallorca?'))return;
  known.clear();mode=0;index=0;reveal=false;started=false;
  el('noStorage').hidden=Laxapp.save(storageKey,{});
  render();window.scrollTo(0,0);
};
render();
