(() => {
  "use strict";
  const {topics, reflections} = window.MEDELTID;
  const {matches, optionOrder, correctText, examQuestions, labelAnswer} = window.MedeltidMotor;
  const byId = new Map(topics.map(t => [t.id, t]));
  const key = 'vilja-medeltiden-v1';
  let state = {};
  try { state = JSON.parse(localStorage.getItem(key)) || {}; } catch (_) {}
  state.mastered ||= {};
  state.reflections ||= {};
  let storageError = false;
  const app = document.getElementById('app');
  const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function save() {
    try { localStorage.setItem(key, JSON.stringify(state)); }
    catch (_) { storageError = true; }
  }
  const indexFor = (t, extra) => t.items.map((q,i) => (q.scope === 'stod') === extra ? i : -1).filter(i => i >= 0);
  const mastered = t => state.mastered[t.id] || [];
  const left = (t,extra=false) => indexFor(t,extra).filter(i => !mastered(t).includes(i));
  const reflection = t => reflections.slice(0,3).find(r => r.subject === t.id);
  const done = t => !left(t).length && (!reflection(t) || !!state.reflections[t.id]);
  const ready = () => topics.every(done);
  const nextTopic = () => byId.get(state.lastTopic) && !done(byId.get(state.lastTopic)) ? byId.get(state.lastTopic) : topics.find(t => !done(t));
  const hash = () => decodeURI(location.hash.slice(1)) || 'trana';
  const route = target => { if(hash() === target) render(true); else location.hash = target; };
  const link = (target,label,cls='btn') => '<a class="'+cls+'" href="#'+e(target)+'">'+e(label)+'</a>';
  const act = (action,label,cls='btn',attrs='') => '<button class="'+cls+'" type="button" data-act="'+action+'" '+attrs+'>'+e(label)+'</button>';
  const paragraphs = a => (a || []).map(p=>'<p>'+e(p)+'</p>').join('');
  const progress = (count,total) => '<div class="progress" role="progressbar" aria-label="Framsteg" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+count+'"><i style="width:'+Math.min(100,Math.round(count/Math.max(1,total)*100))+'%"></i></div>';
  const crumbs = (to,label) => '<nav class="crumbs" aria-label="Tillbaka">'+link(to,'‹ '+label,'back')+'</nav>';
  const views = (active) => '<nav class="tabs" aria-label="Del av kursen"><a href="#trana" '+(active==='trana'?'aria-current="page"':'')+'>Träna</a><a href="#prov" '+(active==='prov'?'aria-current="page"':'')+'>Prov</a></nav>';
  function hero() {
    return '<section class="hero"><div class="herocopy"><div class="kicker">Sverige · ca 1050–1523</div><h1>Medeltiden</h1><p>Hur levde människorna, vem bestämde och hur vet vi det i dag?</p></div><img src="hamn.webp" alt="Illustration av ett handelsskepp vid en medeltida Östersjöstad." width="560" height="330"></section>';
  }
  function chip(t) {
    if (done(t)) return '✓ Klart';
    if (mastered(t).length || state.lastTopic===t.id) return 'Påbörjat';
    return '';
  }
  function topicList() {
    return '<div class="chapters">'+topics.map((t,i)=>'<a class="chapter" href="#om/'+t.id+'"><span class="badge" aria-hidden="true">'+(i+1)+'</span><span class="mid"><b>'+e(t.title)+'</b><small>'+indexFor(t,false).length+' övningar'+(reflection(t)?' och ett resonemang':'')+'</small></span><span class="state">'+chip(t)+'</span><span class="chev" aria-hidden="true">›</span></a>').join('')+'</div>';
  }
  function home() {
    const n=topics.filter(done).length, next=nextTopic();
    return hero()+views('trana')+'<section class="panel introgrid"><div><div class="kicker">Träning</div><h2>'+(!next?'Alla områden klara':state.lastTopic?'Fortsätt träna':'Börja din träning')+'</h2><p class="sub">'+(next?'Läs ett område i taget, vänd på minneskorten och testa vad du minns.':'Nu kan du göra provet. Du kan också gå tillbaka till ett område.')+'</p></div><div><div class="progresshead"><b>Din träning</b><span>'+n+' av '+topics.length+' områden</span></div>'+progress(n,topics.length)+'<div class="actions">'+(next?link('om/'+next.id,state.lastTopic?'Fortsätt träna':'Börja träna'):link('prov','Till provet'))+'</div></div></section><h2 class="listtitle">Dina områden</h2>'+topicList();
  }
  let deckPos = 0, deckBack = false;
  function deck(t) {
    if (!t.cards.length) return '';
    const c = t.cards[deckPos];
    return '<div class="cardwrap"><p class="pager">Minneskort '+(deckPos+1)+' av '+t.cards.length+'</p><h3>'+e(c.q)+'</h3>'+(deckBack?'<p>'+e(c.a)+'</p>':'<p class="sub">Försök svara högt innan du vänder.</p>')+'<div class="actions">'+act('flip',deckBack?'Dölj svaret':'Visa svaret','btn alt')+act('cardprev','Förra kortet','quiet',deckPos===0?'disabled':'')+act('cardnext','Nästa kort','quiet',deckPos===t.cards.length-1?'disabled':'')+'</div></div>';
  }
  function reading(t) {
    const num=topics.indexOf(t)+1, extra=indexFor(t,true), need=left(t).length;
    const startLabel=done(t)?'Öva igen':!need&&reflection(t)?'Till resonemanget':mastered(t).length?'Fortsätt öva':'Starta övningarna';
    return '<div class="narrow">'+crumbs('trana','Alla områden')+'<div class="kicker">Område '+num+' av '+topics.length+'</div><h1 class="pageTitle">'+e(t.title)+'</h1><div class="sheet"><div class="readText text">'+paragraphs(t.intro)+'</div><div class="actions">'+act('start',startLabel)+'</div></div><div class="sheet"><h2 class="listtitle" style="margin:0 0 13px">Öva med minneskort</h2><div id="deck">'+deck(t)+'</div></div>'+
    (extra.length?'<details class="sheet"><summary>Mer från studiefrågorna och bildstödet</summary><div class="readText text">'+paragraphs(t.extraIntro)+'</div><p class="sub">'+extra.length+' extraövningar till det här området.</p><div class="actions">'+act('extra','Öva på studiefrågorna','btn alt')+'</div></details>':'')+'</div>';
  }
  function startPractice(t,extra) {
    const remaining=left(t,extra);
    if (!extra && !remaining.length && reflection(t) && !state.reflections[t.id]) return route('resonera/'+t.id);
    state.lastTopic=t.id;
    const active=state.practice;
    if (!active || active.topic!==t.id || active.extra!==extra || !active.queue?.length) {
      const queue=remaining.length ? remaining : indexFor(t,extra);
      state.practice={topic:t.id,extra,queue:[...queue],total:queue.length};
      initQuestion(state.practice,t.items[queue[0]]);
    }
    save(); route('ova/'+t.id);
  }
  function initQuestion(session,item) {
    session.response=item.kind==='typed'?'':[];
    session.order=item.kind==='typed'?[]:optionOrder(item);
    delete session.checked;
  }
  function prompt(item, s) {
    const locked=s.checked!==undefined;
    if(item.kind==='typed') return '<label class="rowhint" for="typed">Ditt svar</label><input id="typed" type="text" maxlength="180" autocomplete="off" spellcheck="false" value="'+e(s.response)+'" '+(locked?'readonly':'')+'>';
    const selected=s.response;
    const prompts={choice:'Välj ett svar.',multi:'Markera alla svar som stämmer.',order:'Tryck på händelserna i rätt ordning. Tryck igen för att ta bort ett val.'};
    const yesno=item.options.length===2 && item.options.includes('Sant') && item.options.includes('Falskt');
    return '<p class="sub">'+(yesno?'Välj sant eller falskt.':prompts[item.kind])+'</p><div class="opts '+item.kind+'">'+s.order.map(i=>{
      const pos=selected.indexOf(i);
      const mark=pos<0?'':item.kind==='order'?pos+1:'✓';
      return '<button type="button" class="option" data-pick="'+i+'" aria-pressed="'+(pos>=0)+'" '+(locked?'disabled':'')+'><span class="optMark" aria-hidden="true">'+mark+'</span><span>'+e(item.options[i])+'</span></button>';
    }).join('')+'</div>'+(item.kind==='order' && selected.length?'<p class="notice"><b>Din ordning</b><br>'+e(selected.map((i,n)=>(n+1)+'. '+item.options[i]).join(' · '))+'</p>':'');
  }
  function hasAnswer(item,s) {
    if(item.kind==='typed') return !!s.response.trim();
    if(item.kind==='order') return s.response.length===item.options.length;
    return !!s.response.length;
  }
  function feedback(item,s) {
    return '<div class="feedback '+(s.checked?'good':'retry')+'" role="status"><b>'+(s.checked?'Rätt!':'Inte riktigt. Frågan kommer igen.')+'</b>'+(!s.checked?'<p>Rätt svar: '+e(correctText(item))+'</p>':'')+'<p>'+e(item.why)+'</p></div>';
  }
  function practice(t) {
    const s=state.practice;
    if(!s || s.topic!==t.id || !s.queue.length) return reading(t);
    const item=t.items[s.queue[0]], complete=s.total-s.queue.length;
    return '<div class="narrow">'+crumbs('om/'+t.id,t.title)+'<div class="qtop"><div class="progresshead"><b>'+(s.extra?'Extraövningar':'Träning')+'</b><span>'+complete+' av '+s.total+' klara</span></div>'+progress(complete,s.total)+'</div><section class="sheet"><div class="kicker">'+e(t.title)+'</div><h1 class="qtitle">'+e(item.q)+'</h1>'+prompt(item,s)+(s.checked!==undefined?feedback(item,s):'')+'<div class="actions">'+(s.checked!==undefined?act('next','Fortsätt'):act('check','Rätta svaret','btn',hasAnswer(item,s)?'':'disabled'))+'</div></section></div>';
  }
  function reflectionPage(t) {
    const r=reflection(t); if(!r || left(t).length) return reading(t);
    if (!state.reason || state.reason.topic!==t.id) state.reason={topic:t.id,answer:'',revealed:false};
    const s=state.reason;
    return '<div class="narrow">'+crumbs('om/'+t.id,t.title)+'<div class="kicker">Resonera · '+e(t.title)+'</div><h1 class="qtitle">'+e(r.q)+'</h1><div class="sheet"><label for="reason"><b>Förklara med egna ord</b></label><p class="sub">Du kan skriva här eller berätta högt för någon.</p><textarea id="reason" maxlength="2400" placeholder="Jag tror att …">'+e(s.answer)+'</textarea>'+
    (s.revealed?'<div class="notice"><h3>Exempel på resonemang</h3><p>'+e(r.model)+'</p>'+r.check.map(i=>'<p>• '+e(i)+'</p>').join('')+'</div><p class="sub" style="margin-top:12px">Jämför med ditt svar. Du kan använda andra ord.</p><div class="actions">'+act('reasonok','Jag kan förklara')+act('reasonagain','Tänk en gång till','btn alt')+'</div>':'<div class="actions">'+act('reveal','Jämför med ett exempelsvar')+'</div>')+'</div></div>';
  }
  function completed(t,extra) {
    const next=topics.find((x,i)=>i>topics.indexOf(t)&&!done(x)) || topics.find(x=>!done(x));
    return '<div class="narrow">'+crumbs('trana','Alla områden')+'<div class="sheet"><div class="kicker">✓ '+(extra?'Extraövningar klara':'Område klart')+'</div><h1 class="pageTitle">'+e(t.title)+'</h1><p>'+(extra?'Du har klarat de här studiefrågorna.':'Du har svarat rätt på alla övningar i området.')+'</p><div class="actions">'+(next?link('om/'+next.id,'Fortsätt med '+next.title):link('prov','Till provet'))+link('om/'+t.id,'Tillbaka till området','btn alt')+'</div></div></div>';
  }
  function examHome() {
    const n=topics.filter(done).length;
    return hero()+views('prov')+'<section class="panel"><div class="kicker">Övningsprov</div><h2>Vad minns du om medeltiden?</h2><p>Du får två frågor från varje område och två resonemang. Facit kommer när du lämnar in. Du kan pausa och fortsätta senare.</p>'+
    (!ready()?'<div class="notice"><b>'+n+' av '+topics.length+' områden klara</b><p>Provet öppnas när du har klarat träningen i alla områden.</p></div><div class="actions">'+link('om/'+nextTopic().id,'Fortsätt träna')+'</div>':'<div class="actions">'+act('examstart',state.exam?'Fortsätt provet':state.last?'Gör ett nytt prov':'Starta provet')+'</div>')+
    (state.last?'<hr class="line"><h3>Senaste provet</h3><p>'+score(state.last)+' rätt av '+factCount(state.last)+'</p>'+link('prov/resultat','Visa resultat och facit','back'):'')+'</section>';
  }
  const isReflection = ref => Number.isInteger(ref.reflection);
  const factCount = x => x.refs.filter(r=>!isReflection(r)).length;
  const getItem = ref => byId.get(ref.topic).items[ref.index];
  const score = x => x.refs.reduce((n,ref,i)=>n+(!isReflection(ref) && matches(getItem(ref),x.answers[i]) ? 1 : 0),0);
  function startExam() {
    if(!ready()) return route('prov');
    if(!state.exam) {
      const refs=examQuestions(topics,reflections);
      state.exam={refs,pos:0,answers:refs.map(ref=>isReflection(ref)||getItem(ref).kind==='typed'?'':[]),orders:refs.map(ref=>isReflection(ref)||getItem(ref).kind==='typed'?[]:optionOrder(getItem(ref)))};
    }
    save();route('prov/fraga');
  }
  function examQuestion() {
    if(!ready() || !state.exam) return examHome();
    const s=state.exam, ref=s.refs[s.pos], answer=s.answers[s.pos], open=isReflection(ref);
    const item=open?reflections[ref.reflection]:getItem(ref);
    const valid=open?!!answer.trim():hasAnswer(item,{response:answer});
    return '<div class="narrow">'+crumbs('prov','Pausa provet')+'<div class="qtop"><div class="progresshead"><b>Prov</b><span>Fråga '+(s.pos+1)+' av '+s.refs.length+'</span></div>'+progress(s.pos,s.refs.length)+'</div><section class="sheet"><div class="kicker">'+(open?'Resonemang':'Historia')+'</div><h1 class="qtitle">'+e(item.q)+'</h1>'+
    (open?'<label for="reason">Skriv hur du tänker och ge gärna ett exempel.</label><textarea id="reason" maxlength="2400">'+e(answer)+'</textarea>':prompt(item,{order:s.orders[s.pos],response:answer}))+
    '<div class="actions">'+(s.pos?act('examprev','Förra frågan','btn alt'):'')+act('examnext',s.pos===s.refs.length-1?'Lämna in provet':'Nästa fråga','btn',valid?'':'disabled')+'</div></section></div>';
  }
  function examResult() {
    const last=state.last; if(!last) return examHome();
    const trouble=new Set();
    const review=last.refs.map((ref,i)=>{
      if(isReflection(ref)) return '';
      const item=getItem(ref), answer=last.answers[i], ok=matches(item,answer);
      if(!ok) trouble.add(ref.topic);
      return '<div class="review"><span class="mark">'+(ok?'✓ Rätt':'Träna mer')+'</span><strong>'+e(item.q)+'</strong><p>Ditt svar: '+e(labelAnswer(item,answer))+'</p>'+(!ok?'<p>Rätt svar: '+e(correctText(item))+'</p>':'')+'<small>'+e(item.why)+'</small></div>';
    }).join('');
    const reason=last.refs.map((ref,i)=>{
      if(!isReflection(ref)) return '';
      const r=reflections[ref.reflection];
      return '<div class="review"><strong>'+e(r.q)+'</strong><p><b>Ditt svar</b><br>'+e(last.answers[i])+'</p><p><b>Exempel på resonemang</b><br>'+e(r.model)+'</p>'+r.check.map(s=>'<small>• '+e(s)+'</small>').join('')+'</div>';
    }).join('');
    return '<div class="narrow">'+crumbs('prov','Provöversikt')+'<section class="sheet"><div class="kicker">Resultat · faktafrågor</div><h1 class="pageTitle">'+score(last)+' av '+factCount(last)+' rätt</h1>'+progress(score(last),factCount(last))+
    (trouble.size?'<h3 style="margin-top:19px">Öva lite mer på</h3><div class="actions">'+[...trouble].map(id=>link('om/'+id,byId.get(id).title,'btn alt')).join('')+'</div>':'<p class="notice">Du klarade alla faktafrågor!</p>')+
    '<details><summary>Facit till faktafrågorna</summary>'+review+'</details><details open><summary>Dina två resonemang</summary><p class="sub">Jämför med exemplen själv. De två resonemangen räknas separat från faktapoängen.</p>'+reason+'</details></section></div>';
  }
  function render(reset=false) {
    const [page,part]=hash().split('/');
    const t=byId.get(part);
    let html;
    if (page==='prov') html=part==='fraga'?examQuestion():part==='resultat'?examResult():examHome();
    else if(t && page==='om') html=reading(t);
    else if(t && page==='ova') html=practice(t);
    else if(t && page==='resonera') html=reflectionPage(t);
    else if(t && page==='klar' && (done(t)||state.finishedExtra===t.id)) html=completed(t,state.finishedExtra===t.id);
    else html=home();
    app.innerHTML=html+(storageError?'<p class="notice">Webbläsaren kunde inte spara dina framsteg. Håll fliken öppen medan du tränar.</p>':'');
    if(reset) {window.scrollTo(0,0);app.focus({preventScroll:true});}
  }
  function advancePractice(t,s) {
    const i=s.queue.shift();
    if(s.checked) {
      const list=state.mastered[t.id] ||= [];
      if(!list.includes(i)) list.push(i);
    } else { s.queue.push(i); }
    if(s.queue.length) {
      initQuestion(s,t.items[s.queue[0]]);save();render(true);return;
    }
    const wasExtra=s.extra;
    state.practice=null;
    state.finishedExtra=wasExtra?t.id:null;
    save();
    route(!wasExtra && reflection(t) && !state.reflections[t.id]?'resonera/'+t.id:'klar/'+t.id);
  }
  function select(item,previous,i) {
    if(item.kind==='choice') return [i];
    return previous.includes(i)?previous.filter(n=>n!==i):[...previous,i];
  }
  function currentQuestion() {
    const [page,part]=hash().split('/');
    if(page==='ova' && state.practice?.topic===part && state.practice.queue.length) {
      const s=state.practice;
      return {item:byId.get(part).items[s.queue[0]],answer:s.response,locked:s.checked!==undefined,update:a=>{s.response=a;}};
    }
    if(page==='prov' && part==='fraga' && state.exam && ready()) {
      const s=state.exam, ref=s.refs[s.pos];
      return {item:isReflection(ref)?null:getItem(ref),answer:s.answers[s.pos],locked:false,update:a=>{s.answers[s.pos]=a;}};
    }
    return null;
  }
  app.addEventListener('input',ev=>{
    const el=ev.target;
    if(el.id!=='reason' && el.id!=='typed') return;
    const current=currentQuestion();
    if(current && !current.locked){
      current.update(el.value);
      const b=app.querySelector('[data-act=check], [data-act=examnext]');
      if(b) b.disabled=!el.value.trim();
    } else if (el.id==='reason' && state.reason) state.reason.answer=el.value;
    save();
  });
  app.addEventListener('keydown',ev=>{
    if(ev.key==='Enter' && ev.target.id==='typed' && !ev.isComposing) {
      ev.preventDefault();app.querySelector('[data-act=check]:enabled,[data-act=examnext]:enabled,[data-act=next]:enabled')?.click();
    }
  });
  app.addEventListener('click',ev=>{
    const b=ev.target.closest('button');if(!b || b.disabled) return;
    const [page,part]=hash().split('/');
    const t=byId.get(part);
    if(b.hasAttribute('data-pick')) {
      const c=currentQuestion();if(!c?.item || c.locked) return;
      c.update(select(c.item,c.answer,Number(b.dataset.pick)));save();render();
      app.querySelector('[data-pick="'+b.dataset.pick+'"]')?.focus({preventScroll:true});
      return;
    }
    switch (b.dataset.act) {
      case 'cardprev': case 'cardnext': case 'flip':
        if(b.dataset.act==='flip') deckBack=!deckBack;
        else {deckPos+=b.dataset.act==='cardnext'?1:-1;deckBack=false;}
        document.getElementById('deck').innerHTML=deck(t);
        document.getElementById('deck').querySelector('[data-act="'+b.dataset.act+'"]:enabled')?.focus({preventScroll:true});break;
      case 'start': case 'extra': startPractice(t,b.dataset.act==='extra');break;
      case 'check': {
        const s=state.practice, item=t.items[s.queue[0]];
        if(s.checked!==undefined || !hasAnswer(item,s)) return;
        s.checked=matches(item,s.response);save();render();
        app.querySelector('[data-act=next]')?.focus({preventScroll:true});break;
      }
      case 'next':
        if(state.practice?.checked!==undefined) advancePractice(t,state.practice);
        break;
      case 'reveal': state.reason.revealed=true;save();render();break;
      case 'reasonagain': state.reason.revealed=false;save();render();document.getElementById('reason')?.focus();break;
      case 'reasonok':
        state.reflections[t.id]=true;state.reason=null;state.finishedExtra=null;save();route('klar/'+t.id);break;
      case 'examstart': startExam();break;
      case 'examprev': if(state.exam.pos>0) state.exam.pos--;save();render(true);break;
      case 'examnext': {
        const s=state.exam, c=currentQuestion();if(!c || (c.item?!hasAnswer(c.item,{response:c.answer}):!c.answer.trim())) return;
        if(s.pos<s.refs.length-1) {s.pos++;save();render(true);}
        else {state.last=s;state.exam=null;save();route('prov/resultat');}
        break;
      }
    }
  });
  window.addEventListener('hashchange',()=>{deckPos=0;deckBack=false;render(true);});
  render();
  if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('../sw.js').catch(()=>{});
})();
