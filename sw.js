const CACHE="vilja-portal-v48-familjespel";
const SPOTMASTER_BILDER = [
  "borsta", "forvaring", "fyll-rentank", "lossa-rentank", "luta-maskinen",
  "maskin", "montera-borste", "montera-rentank", "satt-ihop", "skolj-delar",
  "slangkrok", "spreja", "spreja-ur", "starta", "sug-upp",
  "ta-isar", "tom-rentank"
];
const MOMO=[
 "", "index.html", "momo.css?v=mansken-1", "game.js?v=mansken-1", "layout.js?v=mansken-1", "scene.js?v=mansken-1",
 "night.js", "surfaces.js", "moonlight.js", "film.js", "manor.js", "garden.js", "gear.js",
 "manifest-vilja.json", "manifest-elma.json", "icon-192.png", "icon-512.png",
 "vendor/three.module.js", "vendor/three.core.js", "vendor/loaders/GLTFLoader.js",
 "vendor/utils/BufferGeometryUtils.js", "renderers/SVGRenderer.js", "renderers/Projector.js",
 "momo-character.glb", "momo-character-compat.glb", "momo-scare.webp",
 "ambience.m4a", "scream-lunge-v2.m4a", "momo-whisper.m4a",
 "voice-ester.m4a", "voice-merchant.m4a", "voice-noel.m4a", "voice-tam.m4a"
];
const PORTAL=[
 "./","./index.html","./familj.html","./manifest.json",
 "./laxapp/portal.css?v=familj-20270102",
 "./laxapp/minne.js?v=familj-20270102",
 "./laxapp/familj.css?v=familj-20270102",
 "./ideburken.html",
 "./laxapp/ideburken.svg",
 "./laxapp/ideburken.css?v=familj-20261214",
 "./laxapp/ideburken.js",
 "./laxapp/amnen.webp",
 "./laxapp/bas.css",
 "./laxapp/brand.svg",
 "./laxapp/hem.css",
 "./laxapp/hem.js?v=familj-20270102",
 "./laxapp/huvudrakning.js?v=familj-20261214",
 "./laxapp/mallorca.js",
 "./laxapp/mallorca.webp",
 "./laxapp/minne.js?v=familj-20261214",
 "./laxapp/nunito-400.woff",
 "./laxapp/nunito-700.woff",
 "./ponnyforsvaret/","./ponnyforsvaret/index.html","./ponnyforsvaret/game.css","./ponnyforsvaret/game.js?v=familj-20270102",
 "./mattespel.html","./mattespel.js?v=familj-20261214",
];
const ASSETS=[
 "./demokrati.html", "./democracy.js", "./democracy-data.js",
 "./laxapp/ova.css",
 "./laxapp/ovriga.css",
 "./begrepp.html?mode=flash", "./begrepp.html?mode=spell",
 "./spotmaster/","./spotmaster/index.html","./spotmaster/guide.js","./spotmaster/stil.css",
 ...SPOTMASTER_BILDER.map(namn => "./spotmaster/bilder/" + namn + ".webp"),
 "./viljas-appar.html","./mallorca-minne.html","./audio/mallorca-story.mp3","./engelska-skyltar.html","./begrepp.html",
 "./resa/","./resa/index.html","./resa/style.css?v=13","./resa/app.js?v=24","./resa/plan.json",
 "./klockan/","./klockan/index.html","./klockan/style.css","./klockan/time.js","./klockan/game.js?v=familj-20261214",
 "./matteprov.html","./matteprov.css","./matteprov.js",
 "./medeltiden/","./medeltiden/index.html","./medeltiden/stil.css","./medeltiden/app.js","./medeltiden/motor.js","./medeltiden/innehall.js","./medeltiden/hamn.webp",
 "./djur.html","./djur.css","./djur-data.js","./djur.js",
 "./icon-192.png","./icon-512.png"
];

self.addEventListener("install",e=>{
  e.waitUntil(caches.open(CACHE).then(async c=>{
    // Only switch workers once the portal and all three games are available together.
    const required=[...PORTAL,...MOMO.map(path=>"./momo/"+path)];
    await c.addAll(required.map(path=>new Request(path,{cache:"reload"})));
    await Promise.all(ASSETS.map(path=>c.add(new Request(path,{cache:"reload"})).catch(()=>{})));
    return self.skipWaiting();
  }));
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('vilja-portal-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

// iPhone may request only a few audio bytes when seeking to a sentence.
async function narration(request,range) {
  const full=await caches.match(new URL(request.url).href);
  const bytes=/^bytes=(\d+)-(\d*)$/.exec(range);
  if(!full||!bytes||full.status!==200)return fetch(request);
  const data=await full.blob(),start=Number(bytes[1]),end=bytes[2]?Math.min(Number(bytes[2]),data.size-1):data.size-1;
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${data.size}`}});
  return new Response(data.slice(start,end+1),{status:206,headers:{
    'Accept-Ranges':'bytes','Content-Type':new URL(request.url).pathname.endsWith('.m4a')?'audio/mp4':'audio/mpeg','Content-Length':String(end-start+1),
    'Content-Range':`bytes ${start}-${end}/${data.size}`
  }});
}
self.addEventListener("fetch",e=>{
 const r=e.request;if(r.method!=="GET")return;
 const url=new URL(r.url);if(url.origin!==self.location.origin)return;
 const range=r.headers.get('range');
 if(range && (url.pathname.endsWith('/audio/mallorca-story.mp3') || /\/momo\/[^/]+\.m4a$/.test(url.pathname))){e.respondWith(narration(r,range));return;}
 const travelAsset=/\/resa\/(plan\.json|app\.js|style\.css)$/.test(url.pathname);
 if(r.mode==="navigate"||travelAsset){
  e.respondWith(fetch(r).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(r,copy)).catch(()=>{});}return response;})
   .catch(async()=>{
     const cached=await caches.match(r);
     if(cached)return cached;
     // A learner changes saved results, not the HTML file needed offline.
     const withoutProfile=new URL(r.url);withoutProfile.searchParams.delete("profil");
     return await caches.match(withoutProfile.href) || await caches.match("./index.html");
   }));
  return;
 }
 e.respondWith(caches.match(r).then(cached=>cached||fetch(r)));
});
