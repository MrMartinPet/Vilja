const CACHE="vilja-portal-v43";
const SPOTMASTER_BILDER = [
  "borsta", "forvaring", "fyll-rentank", "lossa-rentank", "luta-maskinen",
  "maskin", "montera-borste", "montera-rentank", "satt-ihop", "skolj-delar",
  "slangkrok", "spreja", "spreja-ur", "starta", "sug-upp",
  "ta-isar", "tom-rentank"
];
const ASSETS=[
 "./ideburken.html",
 "./laxapp/ideburken.svg",
 "./laxapp/ideburken.css",
 "./laxapp/ideburken.js",
 "./laxapp/amnen.webp",
 "./laxapp/bas.css",
 "./laxapp/brand.svg",
 "./laxapp/hem.css",
 "./laxapp/hem.js",
 "./laxapp/huvudrakning.js",
 "./laxapp/mallorca.js",
 "./laxapp/mallorca.webp",
 "./laxapp/minne.js",
 "./laxapp/nunito-400.woff",
 "./laxapp/nunito-700.woff",
 "./laxapp/ova.css",
 "./laxapp/ovriga.css",
 "./begrepp.html?mode=flash", "./begrepp.html?mode=spell", "./klockan/game.js?v=clock-20261211",
 "./spotmaster/","./spotmaster/index.html","./spotmaster/guide.js","./spotmaster/stil.css",
 ...SPOTMASTER_BILDER.map(namn => "./spotmaster/bilder/" + namn + ".webp"),
 "./","./index.html","./viljas-appar.html","./mallorca-minne.html","./audio/mallorca-story.mp3","./engelska-skyltar.html","./begrepp.html",
 "./resa/","./resa/index.html","./resa/style.css","./resa/app.js","./resa/plan.json",
 "./klockan/","./klockan/index.html","./klockan/style.css","./klockan/time.js","./klockan/game.js",
 "./ponnyforsvaret/","./ponnyforsvaret/index.html","./ponnyforsvaret/game.css","./ponnyforsvaret/game.js",
 "./matteprov.html","./matteprov.css","./matteprov.js","./manifest.json",
 "./medeltiden/","./medeltiden/index.html","./medeltiden/stil.css","./medeltiden/app.js","./medeltiden/motor.js","./medeltiden/innehall.js","./medeltiden/hamn.webp",
 "./djur.html","./djur.css","./djur-data.js","./djur.js",
 "./mattespel.html","./mattespel.js",
 "./icon-192.png","./icon-512.png"
];

self.addEventListener("install",e=>{
  e.waitUntil(caches.open(CACHE).then(async c=>{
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
    'Accept-Ranges':'bytes','Content-Type':'audio/mpeg','Content-Length':String(end-start+1),
    'Content-Range':`bytes ${start}-${end}/${data.size}`
  }});
}
self.addEventListener("fetch",e=>{
 const r=e.request;if(r.method!=="GET")return;
 const url=new URL(r.url);if(url.origin!==self.location.origin)return;
 const range=r.headers.get('range');
 if(range && url.pathname.endsWith('/audio/mallorca-story.mp3')){e.respondWith(narration(r,range));return;}
 const travelAsset=/\/resa\/(plan\.json|app\.js|style\.css)$/.test(url.pathname);
 if(r.mode==="navigate"||travelAsset){
  e.respondWith(fetch(r).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(r,copy)).catch(()=>{});}return response;})
   .catch(()=>caches.match(r).then(cached=>cached||caches.match("./index.html"))));
  return;
 }
 e.respondWith(caches.match(r).then(cached=>cached||fetch(r)));
});
