(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const {read,save} = Laxapp;
  const favoriteKey = 'vilja-favoriter-v1';
  const exercises = [
    ['story','sprak','Engelska','My memory – Mallorca','8 meningar','mallorca-minne.html'],
    ['history','so','Historia','Medeltiden','10 områden och prov','medeltiden/'],
    ['animals','so','Biologi','Djurens värld','9 kapitel och quiz','djur.html'],
    ['signs','sprak','Engelska','Traffic signs','17 trafikskyltar','engelska-skyltar.html'],
    ['words','sprak','Svenska','Veckans begrepp','12 ord och stavning','begrepp.html'],
    ['mental','matte','Matte','Huvudräkning','40 tal med timer','#huvudrakning'],
    ['clock','matte','Matte','Klockmästaren','Analog och digital tid','klockan/'],
    ['test','matte','Matte','Matteprov','11 frågor','matteprov.html'],
    ['pony','spel','Strategispel','Vilja & Vildponnyerna','10 banor','ponnyforsvaret/'],
    ['stars','spel','Mattespel','Stjärnjakten','Addition i tre nivåer','mattespel.html']
  ].map(([id,group,subject,title,description,href])=>({id,group,subject,title,description,href}));
  const asArray = x => Array.isArray(x) ? x : [];
  const count = x => new Set(asArray(x)).size;
  const num = (x,limit) => Number.isSafeInteger(x) && x>0 ? Math.min(x,limit) : 0;
  let favorites = new Set();
  let tab = 'hem';
  let filter = 'alla';

  // Read legacy results without changing the saved answers or the grading in the exercises.
  function progress() {
    const data = {};
    function add(id, value, total, text) {
      data[id] = {value:num(value,total),total,text};
    }
    const story = read('vilja-mallorca-v1',{});
    const sentences = Math.min(8,count(story.known));
    if (sentences || (story.started && story.mode!==0)) add('story', sentences, 8, `${sentences} av 8 meningar klara`);
    const signs = read('vilja-skyltar-v1',{});
    const known = Math.min(17,count(signs.known));
    if (known || count(signs.missed)) add('signs',known,17,`${known} av 17 skyltar klara`);
    const words = read('vilja-begrepp-v47-v1',{});
    const flipped = Math.min(12,count(words.seen));
    if (Number.isInteger(words.last)) add('words',words.last,12,`Stavning · ${num(words.last,12)} av 12 rätt`);
    else if (flipped) add('words',flipped,12,`${flipped} av 12 kort vända`);
    const biology = Math.min(9,count(read('vilja-biologi-djur-v1',{}).studied));
    if (biology) add('animals',biology,9,`${biology} av 9 kapitel klara`);
    const mastered = read('vilja-medeltiden-v1',{}).mastered || {};
    const history = Object.values(mastered).reduce((n,list)=>n+count(list),0);
    if (history) add('history',0,0,`${history} ${history===1?'fråga avklarad':'frågor avklarade'}`);
    const last = asArray(read('vilja-head-math-worksheet-v1',[])).filter(r=>r && Number.isInteger(r.score)).at(-1);
    if (last) add('mental',last.score,40,`Senast · ${num(last.score,40)} av 40 rätt`);
    const clock = read('vilja-klockresultat-v1',{});
    if (num(clock.total,100)) add('clock',clock.solved,clock.total,`Senast · ${num(clock.solved,clock.total)} av ${num(clock.total,100)} rätt`);
    const test = read('vilja-matteprov-avsnitt-1-2-v1',{});
    if (test.submitted) add('test',0,0,'Provet är inlämnat');
    else if (Object.keys(test.values||{}).length) add('test',0,0,'Påbörjat · Fortsätt provet');
    const stars = asArray(read('vilja-pony-defense-v1',{}).stars).reduce((n,x)=>n+num(x,3),0);
    if (stars) add('pony',stars,30,`${stars} av 30 stjärnor`);
    const rounds = num(read('vilja-star-math-v1',0),9999999);
    if (rounds) add('stars',0,0,`${rounds} ${rounds===1?'runda klar':'rundor klara'}`);
    return data;
  }

  const picture = id => `<span class="picture" aria-hidden="true"><span class="art" data-img="${id}"></span></span>`;
  const meter = record => record?.total ? `<span class="meter" aria-hidden="true"><span style="width:${100*record.value/record.total}%"></span></span>` : '';
  const heart = ex => `<button class="heart" data-fav="${ex.id}" aria-pressed="${favorites.has(ex.id)}" aria-label="Favorit, ${ex.title}"><svg class="icon" aria-hidden="true"><use href="#i-heart"/></svg></button>`;
  const tile = (ex,record) => `<article class="tile" data-id="${ex.id}">
    <a class="lesson" href="${ex.href}">${picture(ex.id)}
      <div class="caption"><span class="subject">${ex.subject}</span><h3>${ex.title}</h3>
        <span class="legend">${record?.text || ex.description}</span>${meter(record)}
      </div>
    </a>${heart(ex)}
  </article>`;
  const row = (ex,record) => `<a class="record" data-id="${ex.id}" href="${ex.href}">${picture(ex.id)}
    <div class="caption"><h3>${ex.title}</h3><span class="legend">${record.text}</span>${meter(record)}</div></a>`;
  function paint() {
    const data = progress();
    favorites = new Set(asArray(read(favoriteKey,[])));
    const home = tab==='hem', records = tab==='framsteg', featured = home && filter==='alla';
    const date = new Date();
    byId('today').textContent = date.toLocaleDateString('sv-SE',{weekday:'long',day:'numeric',month:'long'});
    byId('heading').textContent = home ? 'Hej Vilja!' : records ? 'Mina framsteg' : 'Mina favoriter';
    byId('spark').toggleAttribute('hidden',!home);
    byId('feature').hidden = !featured;
    byId('chooser').hidden = !home;
    byId('library').hidden = records;
    byId('progressPage').hidden = !records;
    document.querySelectorAll('.tabs a').forEach(a => {
      if (a.hash==='#'+tab) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
    if (records) {
      const started = exercises.filter(ex=>data[ex.id]);
      byId('records').innerHTML = started.length ? started.map(ex=>row(ex,data[ex.id])).join('') :
        '<div class="empty"><svg class="icon" aria-hidden="true"><use href="#i-graph"/></svg><h2>Redo för första övningen?</h2><p>När du till exempel markerar en mening som du kan, ser du den här.</p><a href="#hem" class="primary">Välj övning</a></div>';
      return;
    }
    byId('sentences').textContent = data.story?.text || '8 meningar';
    byId('startStory').querySelector('span').textContent = !data.story ? 'Börja öva' : data.story.value===8 ? 'Öva igen' : 'Fortsätt öva';
    byId('feature').querySelector('.heart').setAttribute('aria-pressed',String(favorites.has('story')));
    const visible = exercises.filter(ex=>home ? (featured ? ex.id!=='story' : ex.group===filter) : favorites.has(ex.id));
    byId('collection').innerHTML = visible.map(ex=>tile(ex,data[ex.id])).join('');
    byId('empty').hidden = visible.length!==0;
  }
  function route() {
    const hash = location.hash.slice(1);
    if (['spellScreen','flashScreen'].includes(hash)) {
      location.replace('begrepp.html?mode='+ (hash==='spellScreen'?'spell':'flash'));
      return;
    }
    if (hash==='huvudrakning') {
      if (byId('mental').hidden) window.openMath();
      return;
    }
    if (!byId('mental').hidden) window.closeMath();
    tab = ['framsteg','favoriter'].includes(hash) ? hash : 'hem';
    filter = ['sprak','matte','spel','so'].includes(hash) ? hash : 'alla';
    paint();
    if (['dashWeek','dashPractice','dashGames'].includes(hash)) {
      if(hash!=='dashWeek') {filter=hash==='dashPractice'?'matte':'spel';paint();}
      byId('library').scrollIntoView();
    }
  }
  byId('filters').addEventListener('click',e=>{
    const button = e.target.closest('[data-filter]');
    if (!button || filter===button.dataset.filter) return;
    filter=button.dataset.filter;
    const top=byId('chooser').getBoundingClientRect().top;
    history.replaceState(null,'',filter==='alla'?'#hem':'#'+filter);
    paint();
    // Keep filters reachable on phones when the large story banner appears or disappears.
    if(top<90 || byId('chooser').getBoundingClientRect().top > innerHeight*.67) {
      window.scrollBy(0,byId('chooser').getBoundingClientRect().top-18);
    }
    byId('announcement').textContent=button.textContent+' valt';
  });
  document.addEventListener('click',e=>{
    const button=e.target.closest('button[data-fav]');
    if (!button) return;
    const id=button.dataset.fav;
    const liked=!favorites.has(id);
    if (liked) favorites.add(id); else favorites.delete(id);
    byId('saveWarning').hidden=save(favoriteKey,[...favorites]);
    byId('announcement').textContent=exercises.find(x=>x.id===id).title+(liked?' sparad i favoriter':' borttagen från favoriter');
    if (tab==='favoriter') {
      const idx=Array.from(byId('collection').querySelectorAll('button')).indexOf(button);
      paint();
      const others=byId('collection').querySelectorAll('button');
      (others[Math.min(idx,others.length-1)] || byId('empty').querySelector('a')).focus({preventScroll:true});
    } else button.setAttribute('aria-pressed',String(liked));
  });
  document.querySelectorAll('.tabs a').forEach(a=>a.addEventListener('click',()=>{
    if(a.hash===location.hash) window.scrollTo(0,0);
  }));
  window.addEventListener('DOMContentLoaded',route);
  window.addEventListener('hashchange',()=>{route();window.scrollTo(0,0);});
  window.addEventListener('pageshow',e=>{if(e.persisted) route();});
  window.addEventListener('storage',()=>{if(byId('mental').hidden) paint();});
})();
