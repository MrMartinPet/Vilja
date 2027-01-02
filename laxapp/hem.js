(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const {read,save,profileKey,getProfile,setProfile} = Laxapp;
  const exercises = [
    ['story','vilja','sprak','Engelska','My memory – Mallorca','8 meningar','mallorca-minne.html'],
    ['history','vilja','so','Historia','Medeltiden','10 områden och prov','medeltiden/'],
    ['animals','vilja','so','Biologi','Djurens värld','9 kapitel och quiz','djur.html'],
    ['signs','vilja','sprak','Engelska','Traffic signs','17 trafikskyltar','engelska-skyltar.html'],
    ['words','vilja','sprak','Svenska','Veckans begrepp','12 ord och stavning','begrepp.html'],
    ['test','vilja','matte','Matte','Matteprov','11 frågor','matteprov.html'],
    ['democracy','vilja','so','Samhällskunskap','Demokrati','Begrepp och provträning','demokrati.html'],
    ['momo','gemensamt','spel','Skräckspel','Momo · Spökhuset','3 banor i 3D','momo/'],
    ['pony','gemensamt','spel','Strategispel','Ponnyförsvaret','10 banor','ponnyforsvaret/'],
    ['stars','gemensamt','spel','Mattespel','Stjärnjakten','Addition i tre nivåer','mattespel.html'],
    ['mental','gemensamt','matte','Matte','Huvudräkning','40 tal med timer','#huvudrakning'],
    ['clock','gemensamt','matte','Matte','Klockmästaren','Analog och digital tid','klockan/']
  ].map(([id,area,group,subject,title,description,href])=>({id,area,group,subject,title,description,href}));
  const asArray = x => Array.isArray(x) ? x : [];
  const count = x => new Set(asArray(x)).size;
  const num = (x,limit) => Number.isSafeInteger(x) && x>0 ? Math.min(x,limit) : 0;
  const profileName = () => getProfile()==='elma' ? 'Elma' : 'Vilja';
  const favoriteKey = () => profileKey('vilja-favoriter-v1');
  let favorites=new Set(), area='gemensamt', tab='hem', filter='alla', games=false;

  // Original keys preserve Vilja's history; shared exercises use the selected child's keys.
  function progress() {
    const data={};
    const add=(id,value,total,text)=>{data[id]={value:num(value,total),total,text};};
    if(getProfile()==='vilja'){
      const story=read('vilja-mallorca-v1',{}), sentences=Math.min(8,count(story.known));
      if(sentences || (story.started && story.mode!==0)) add('story',sentences,8,`${sentences} av 8 meningar klara`);
      const signs=read('vilja-skyltar-v1',{}), known=Math.min(17,count(signs.known));
      if(known || count(signs.missed)) add('signs',known,17,`${known} av 17 skyltar klara`);
      const words=read('vilja-begrepp-v47-v1',{}), flipped=Math.min(12,count(words.seen));
      if(Number.isInteger(words.last)) add('words',words.last,12,`Stavning · ${num(words.last,12)} av 12 rätt`);
      else if(flipped) add('words',flipped,12,`${flipped} av 12 kort vända`);
      const biology=Math.min(9,count(read('vilja-biologi-djur-v1',{}).studied));
      if(biology) add('animals',biology,9,`${biology} av 9 kapitel klara`);
      const mastered=read('vilja-medeltiden-v1',{}).mastered || {};
      const history=Object.values(mastered).reduce((n,list)=>n+count(list),0);
      if(history) add('history',0,0,`${history} ${history===1?'fråga avklarad':'frågor avklarade'}`);
      const test=read('vilja-matteprov-avsnitt-1-2-v1',{});
      if(test.submitted) add('test',0,0,'Provet är inlämnat');
      else if(Object.keys(test.values||{}).length) add('test',0,0,'Påbörjat · Fortsätt provet');
      const democracy=read('vilja-democracy-v1',{});
      if(democracy.last || count(democracy.weak)) add('democracy',0,0,'Påbörjad provträning');
    }
    const stars=asArray(read(profileKey('vilja-pony-defense-v1'),{}).stars).reduce((n,x)=>n+num(x,3),0);
    if(stars) add('pony',stars,30,`${stars} av 30 stjärnor`);
    const cleared=num(read(profileKey('vilja-momo-klara-v1'),0),3);
    if(cleared) add('momo',cleared,3,cleared===3 ? 'Alla 3 banor klara' : 'Fortsätt på bana '+(cleared+1));
    const last=asArray(read(profileKey('vilja-head-math-worksheet-v1'),[])).filter(r=>r && Number.isInteger(r.score)).at(-1);
    if(last) add('mental',last.score,40,`Senast · ${num(last.score,40)} av 40 rätt`);
    const clock=read(profileKey('vilja-klockresultat-v1'),{}), total=num(clock.total,100);
    if(total) add('clock',clock.solved,total,`Senast · ${num(clock.solved,total)} av ${total} rätt`);
    const rounds=num(read(profileKey('vilja-star-math-v1'),0),9999999);
    if(rounds) add('stars',0,0,`${rounds} ${rounds===1?'runda klar':'rundor klara'}`);
    return data;
  }
  const link=ex=>ex.area==='gemensamt' && !ex.href.startsWith('#') ? `${ex.href}?profil=${getProfile()}` : ex.href;
  const picture=id=>id==='democracy' ? '<span class="picture" aria-hidden="true"><svg class="civic icon" viewBox="0 0 64 64"><path d="M8 24 32 10l24 14H8Zm5 7v17m13-17v17m12-17v17m13-17v17M9 49h46M6 56h52"/></svg></span>' : `<span class="picture" aria-hidden="true"><span class="art" data-img="${id}"></span></span>`;
  const meter=record=>record?.total ? `<span class="meter" aria-hidden="true"><span style="width:${100*record.value/record.total}%"></span></span>` : '';
  const heart=ex=>`<button class="heart" data-fav="${ex.id}" aria-pressed="${favorites.has(ex.id)}" aria-label="Favorit, ${ex.title}"><svg class="icon" aria-hidden="true"><use href="#i-heart"/></svg></button>`;
  const tile=(ex,record)=>`<article class="tile" data-id="${ex.id}"><a class="lesson" href="${link(ex)}">${picture(ex.id)}<div class="caption"><span class="subject">${ex.subject}</span><h3>${ex.title}</h3><span class="legend">${record?.text || ex.description}</span>${meter(record)}</div></a>${heart(ex)}</article>`;
  const row=(ex,record)=>`<a class="record" data-id="${ex.id}" href="${link(ex)}">${picture(ex.id)}<div class="caption"><h3>${ex.title}</h3><span class="legend">${record.text}</span>${meter(record)}</div></a>`;
  function routeHash(view='hem',group='alla'){
    const base=games ? '#gemensamt/spel' : '#'+area;
    if(view!=='hem')return base+'/'+view;
    return group==='alla' ? base : base+'/'+group;
  }
  // Both school pages include the same math exercises, scoped to the current child.
  const belongsHere=ex=>games ? ex.group==='spel' :
    ex.group!=='spel' && (ex.area===area || ex.area==='gemensamt');
  function paint(){
    const data=progress();
    favorites=new Set(asArray(read(favoriteKey(),[])));
    const home=tab==='hem', records=tab==='framsteg';
    const inArea=exercises.filter(belongsHere);
    const featured=area==='vilja' && home && filter==='alla', name=profileName();
    const title=games ? 'Familjens spel' : name+'s läxor';
    document.title=title+' · Familjens sida';
    document.body.dataset.area=area;
    document.body.classList.toggle('games',games);
    byId('areaLabel').textContent=games ? 'Gemensamt' : name;
    byId('tabLabel').textContent=games ? 'Spel' : 'Läxor';
    byId('today').textContent=new Date().toLocaleDateString('sv-SE',{weekday:'long',day:'numeric',month:'long'});
    byId('heading').textContent=home ? title : records ? `${name}s framsteg` : `${name}s favoriter`;
    byId('intro').hidden=home;
    byId('intro').textContent=games ? 'Familjens spel' : 'Läxor och övningar';
    byId('spark').toggleAttribute('hidden',!home);
    byId('learner').hidden=!games;
    byId('learnerHint').textContent=`Sparar för ${name} på den här enheten.`;
    byId('feature').hidden=!featured;
    byId('chooser').hidden=!home || games;
    byId('filters').hidden=new Set(inArea.map(ex=>ex.group)).size<2;
    byId('library').hidden=records;
    byId('progressPage').hidden=!records;
    byId('progressIntro').textContent='Resultat på den här enheten';
    byId('lessonsTitle').textContent=games ? 'Välj spel' : area==='elma' ? 'Matteövningar' : 'Läxor, prov och övningar';
    document.querySelectorAll('[data-view]').forEach(a=>{a.href=routeHash(a.dataset.view);if(a.dataset.view===tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    document.querySelectorAll('[data-profile]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.profile===getProfile())));
    document.querySelectorAll('[data-filter]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.filter===filter));b.hidden=b.dataset.filter!=='alla' && !inArea.some(ex=>ex.group===b.dataset.filter);});
    if(records){
      const started=inArea.filter(ex=>data[ex.id]);
      const action=games ? 'Välj spel' : 'Välj en övning';
      const emptyTitle=games ? 'Inga spelresultat ännu' : 'Inga resultat ännu';
      byId('records').innerHTML=started.length ? started.map(ex=>row(ex,data[ex.id])).join('') :
        `<div class="empty"><h2>${emptyTitle}</h2><a href="${routeHash()}" class="primary">${action}</a></div>`;
      byId('collection').replaceChildren();
      return;
    }
    byId('records').replaceChildren();
    byId('sentences').textContent=data.story?.text || '8 meningar';
    byId('startStory').querySelector('span').textContent=!data.story ? 'Börja öva' : data.story.value===8 ? 'Öva igen' : 'Fortsätt öva';
    byId('feature').querySelector('.heart').setAttribute('aria-pressed',String(favorites.has('story')));
    const visible=home ? inArea.filter(ex=>(filter==='alla' || ex.group===filter) && !(featured && ex.id==='story')) : inArea.filter(ex=>favorites.has(ex.id));
    byId('collection').innerHTML=visible.map(ex=>tile(ex,data[ex.id])).join('');
    byId('empty').hidden=visible.length!==0;
    byId('emptyTitle').textContent=games ? 'Vilka spel gillar du mest?' : home ? 'Inga övningar i den här kategorin' : 'Inga favoriter ännu';
    byId('emptyText').textContent=home ? 'Välj Alla för att se apparna i den här fliken.' : 'Tryck på ett hjärta för att spara en favorit.';
    byId('emptyAction').href=routeHash();
    byId('emptyAction').textContent=games ? 'Välj spel' : home ? 'Visa alla' : 'Välj övningar';
  }
  function route(){
    const hash=location.hash.slice(1);
    if(['spellScreen','flashScreen'].includes(hash)){location.replace('begrepp.html?mode='+(hash==='spellScreen'?'spell':'flash'));return;}
    if(hash==='huvudrakning'){if(byId('mental').hidden)window.openMath();return;}
    if(!byId('mental').hidden)window.closeMath();
    const legacy={hem:'gemensamt',favoriter:'vilja/favoriter',framsteg:'vilja/framsteg',sprak:'vilja/sprak',so:'vilja/so',matte:'gemensamt/matte',spel:'gemensamt/spel',dashWeek:'vilja',dashPractice:'gemensamt/matte',dashGames:'gemensamt/spel'};
    const target=(Object.hasOwn(legacy,hash) ? legacy[hash] : hash).split('/');
    area=['gemensamt','vilja','elma'].includes(target[0]) ? target[0] : 'gemensamt';
    // Old #vilja/spel and #elma/spel bookmarks select the player before redirecting.
    if(area!=='gemensamt' && getProfile()!==area)byId('saveWarning').hidden=setProfile(area);
    games=target[1]==='spel';
    if(games)area='gemensamt';
    else if(area==='gemensamt')area=getProfile(); // Old practice bookmarks and clock return links.
    const view=target[games ? 2 : 1];
    tab=['favoriter','framsteg'].includes(view) ? view : 'hem';
    filter=!games && ['sprak','matte','so'].includes(view) ? view : 'alla';
    if(!exercises.some(ex=>belongsHere(ex) && ex.group===filter))filter='alla';
    const canonical=new URL(location.href);canonical.hash=routeHash(tab,filter);
    if(games || canonical.searchParams.has('profil'))canonical.searchParams.set('profil',getProfile());
    if(canonical.href!==location.href)history.replaceState(null,'',canonical);
    paint();
  }
  byId('filters').addEventListener('click',e=>{
    const button=e.target.closest('[data-filter]');if(!button || filter===button.dataset.filter)return;
    filter=button.dataset.filter;const top=byId('chooser').getBoundingClientRect().top;
    history.replaceState(null,'',routeHash('hem',filter));paint();
    if(top<90 || byId('chooser').getBoundingClientRect().top>innerHeight*.67)window.scrollBy(0,byId('chooser').getBoundingClientRect().top-18);
    byId('announcement').textContent=button.textContent+' valt';
  });
  byId('learner').addEventListener('click',e=>{
    const button=e.target.closest('[data-profile]');if(!button || getProfile()===button.dataset.profile)return;
    byId('saveWarning').hidden=setProfile(button.dataset.profile);
    const url=new URL(location.href);url.searchParams.set('profil',getProfile());history.replaceState(null,'',url);paint();
    byId('announcement').textContent=`Nu spelar ${profileName()}.`;
  });
  document.addEventListener('click',e=>{
    const button=e.target.closest('button[data-fav]');if(!button)return;
    const id=button.dataset.fav,liked=!favorites.has(id);
    if(liked)favorites.add(id);else favorites.delete(id);
    byId('saveWarning').hidden=save(favoriteKey(),[...favorites]);
    byId('announcement').textContent=exercises.find(ex=>ex.id===id).title+(liked?' sparad i favoriter':' borttagen från favoriter');
    if(tab==='favoriter'){
      const idx=Array.from(byId('collection').querySelectorAll('button')).indexOf(button);paint();
      const others=byId('collection').querySelectorAll('button');(others[Math.min(idx,others.length-1)] || byId('emptyAction')).focus({preventScroll:true});
    }else button.setAttribute('aria-pressed',String(liked));
  });
  window.addEventListener('DOMContentLoaded',route);
  window.addEventListener('hashchange',()=>{route();window.scrollTo(0,0);});
  window.addEventListener('pageshow',e=>{if(e.persisted)route();});
  window.addEventListener('storage',()=>{if(byId('mental').hidden)paint();});
})();
