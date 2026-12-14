// Exact worksheet questions. Both modes share the same sequence.
const mathQuestions = [
[27,8,'+'],[46,7,'+'],[35,9,'+'],[58,6,'+'],[67,8,'+'],
[29,15,'+'],[47,16,'+'],[38,25,'+'],[56,17,'+'],[68,24,'+'],
[75,18,'+'],[86,17,'+'],[125,8,'+'],[147,6,'+'],[158,17,'+'],
[267,35,'+'],[384,29,'+'],[475,38,'+'],[586,27,'+'],[697,46,'+'],
[32,7,'−'],[41,6,'−'],[53,8,'−'],[62,7,'−'],[71,9,'−'],
[43,16,'−'],[52,18,'−'],[64,27,'−'],[75,38,'−'],[83,46,'−'],
[92,17,'−'],[104,28,'−'],[123,7,'−'],[142,16,'−'],[153,27,'−'],
[264,38,'−'],[375,49,'−'],[482,57,'−'],[593,68,'−'],[704,86,'−']
];
const mathEl = id => document.getElementById(id);
const mathSolution = q => q[2] === '+' ? q[0]+q[1] : q[0]-q[1];
const mathTime = ms => {const seconds=Math.floor(ms/1000);return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');};
let mathVisible=false, mathIndex=0, mathAnswers=[], mathStarted=null, mathInterval=null;
let mathHistoryKey='vilja-head-math-worksheet-v1';
function readMathHistory(){const h=Laxapp.read(mathHistoryKey,[]);return Array.isArray(h)?h.filter(r=>r&&Number.isFinite(r.ms)&&r.ms>=0&&Number.isInteger(r.score)&&r.score>=0&&r.score<=40):[];}
function stopMathTimer(){clearInterval(mathInterval);mathInterval=null;}
function prepareMath(visible){
  stopMathTimer();mathStarted=null;mathVisible=visible;
  document.querySelectorAll('[data-math]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.math==='visible')===visible)));
  const history=readMathHistory(), last=history[history.length-1], perfect=history.filter(r=>r.score===40);
  mathEl('mathPrevious').textContent=last?'Senast: '+mathTime(last.ms)+' · '+last.score+'/40 rätt'+(perfect.length?' · Bästa med alla rätt: '+mathTime(Math.min(...perfect.map(r=>r.ms))):''):'';
  showScreen('mathSetup');
}
function updateMathTimer(){if(mathStarted!==null && mathVisible)mathEl('mathTimer').textContent=mathTime(Date.now()-mathStarted);}
function renderMath(){
  const q=mathQuestions[mathIndex];
  mathEl('mathCounter').textContent=(mathIndex+1)+' av 40';
  mathEl('mathProgress').style.width=(mathIndex/40*100)+'%';
  mathEl('mathCategory').textContent=mathIndex<20?'Addition':'Subtraktion';
  mathEl('mathQuestion').textContent=q[0]+' '+q[2]+' '+q[1]+' = ?';
  mathEl('mathAnswer').value=mathAnswers[mathIndex]??'';
  mathEl('mathPrev').disabled=mathIndex===0;
  mathEl('mathNext').textContent=mathIndex===39?'Klar – visa resultat':'Nästa';
  mathEl('mathAnswer').focus();
}
function startMath(){
  mathIndex=0;mathAnswers=[];stopMathTimer();
  mathEl('mathTimer').hidden=!mathVisible;
  mathStarted=Date.now();showScreen('mathScreen');updateMathTimer();
  if(mathVisible)mathInterval=setInterval(updateMathTimer,250);
  renderMath();
}
function finishMath(){
  const elapsed=Date.now()-mathStarted;stopMathTimer();mathStarted=null;
  const right=mathQuestions.reduce((n,q,i)=>n+(Number(mathAnswers[i])===mathSolution(q)?1:0),0);
  const history=readMathHistory(), last=history[history.length-1];
  mathEl('mathScore').textContent=right+'/40 rätt';
  mathEl('mathFinalTime').textContent='Din tid: '+mathTime(elapsed);
  mathEl('mathSummary').textContent=right===40?(elapsed<300000?'Alla rätt på under fem minuter!':'Alla rätt! Fortsätt träna mot fem minuter.'):'Bra jobbat! Träna på de '+(40-right)+' talen som blev fel och försök igen.';
  const best=history.filter(r=>r.score===40);
  const comparison=[];
  if(last){const delta=elapsed-last.ms;comparison.push(Math.abs(delta)<1000?'Samma tid som senast.':mathTime(Math.abs(delta))+(delta<0?' snabbare':' långsammare')+' än senast ('+last.score+'/40 rätt).');}
  if(best.length)comparison.push('Tidigare bästa med alla rätt: '+mathTime(Math.min(...best.map(r=>r.ms)))+'.');
  mathEl('mathComparison').textContent=comparison.join(' ');
  mathEl('mathReview').replaceChildren();
  mathQuestions.forEach((q,i)=>{const solution=mathSolution(q),correct=Number(mathAnswers[i])===solution,row=document.createElement('div');row.className='mathReviewRow'+(correct?'':' wrong');row.textContent=(i+1)+'. '+q[0]+' '+q[2]+' '+q[1]+' = '+mathAnswers[i]+(correct?' ✓':' · Rätt svar: '+solution);mathEl('mathReview').appendChild(row);});
  history.push({ms:elapsed,score:right,date:new Date().toISOString()});Laxapp.save(mathHistoryKey,history);
  mathEl('mathAnswer').blur();showScreen('mathDone');
}
document.querySelectorAll('[data-math]').forEach(b=>b.addEventListener('click',()=>prepareMath(b.dataset.math==='visible')));
mathEl('mathStart').addEventListener('click',startMath);
mathEl('mathAgain').addEventListener('click',()=>prepareMath(mathVisible));
mathEl('mathForm').addEventListener('submit',e=>{e.preventDefault();const value=mathEl('mathAnswer').value.trim();if(!/^\d+$/.test(value)){mathEl('mathAnswer').focus();return;}mathAnswers[mathIndex]=value;if(mathIndex===39)finishMath();else{mathIndex++;renderMath();}});
mathEl('mathPrev').addEventListener('click',()=>{if(mathIndex>0){mathAnswers[mathIndex]=mathEl('mathAnswer').value.trim();mathIndex--;renderMath();}});
mathEl('mathExit').addEventListener('click',()=>{if(confirm('Avbryta försöket? Tiden sparas först när alla 40 tal är klara.')){stopMathTimer();mathStarted=null;showScreen('home');}});
document.addEventListener('visibilitychange',updateMathTimer);
let mathReturn = '#gemensamt';
document.addEventListener('click',event=>{
  if (event.target.closest('a[href="#huvudrakning"]')) mathReturn = location.hash || '#gemensamt';
});
function showScreen(id) {
  if(id==='home'){location.hash=mathReturn;return;}
  for (const section of mathEl('mental').children) section.hidden = section.id!==id;
  window.scrollTo(0,0);
}
function openMath(){
  // Capture the chosen learner for this attempt; retries keep the same history.
  mathHistoryKey=Laxapp.profileKey('vilja-head-math-worksheet-v1',Laxapp.getProfile());
  mathEl('home').hidden=true;
  document.querySelector('.masthead').hidden=true;
  mathEl('mental').hidden=false;
  document.querySelectorAll('[data-home]').forEach(a=>a.href=mathReturn);
  prepareMath(false);
}
function closeMath(){
  stopMathTimer();mathStarted=null;
  mathEl('mental').hidden=true;
  document.querySelector('.masthead').hidden=false;
  mathEl('home').hidden=false;
}
