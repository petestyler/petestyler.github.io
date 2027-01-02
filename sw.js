const name='matsesta-pages-v12';
const release=name.split('-v')[1];
const pages=['/','/?profile=coral','/?profile=lime'];
const files=['/lime.webmanifest','/coral.webmanifest','/coast.webp','/Regular.woff2','/DemiBold.woff2','/Light.woff2','/favicon.svg','/manifest.webmanifest','/apple.png','/icon-192.png','/icon-512.png',
  ...['style.css','main.mjs','plan.mjs','storage.mjs','sheet.mjs','gym.mjs','club.mjs'].map(x=>'/releases/v'+release+'/'+x)];
const pageKey=url=>{
  const profile=url.searchParams.get('profile');
  return profile==='coral'||profile==='lime'?'/?profile='+profile:'/';
};
async function validPage(response){
  return response.ok&&!response.redirected&&response.headers.get('Content-Type')?.includes('text/html')&&
    (await response.clone().text()).includes('id="active"');
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(name);
  await Promise.all([...pages,...files].map(async path=>{
    const r=await fetch(path,{cache:'reload'});
    if(!r.ok||r.redirected||(pages.includes(path)&&!(await validPage(r))))throw Error('Нет приложения');
    await cache.put(path,r);
  }));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const old=(await caches.keys()).filter(k=>/^matsesta-pages-v\d+$/.test(k)&&k!==name);
  await self.clients.claim();
  for(const k of old)await caches.delete(k);
})()));
self.addEventListener('message',e=>{
  if(e.data?.type==='app-version')e.source?.postMessage({type:'app-version',version:release});
});
async function openPage(request,url){
  const cache=await caches.open(name);
  const fallback=await cache.match(pageKey(url));
  const cancel=new AbortController();
  const timer=setTimeout(()=>cancel.abort(),2500);
  try{
    const response=await fetch(request,{cache:'no-store',signal:cancel.signal});
    if(await validPage(response))return response;
    return fallback||response;
  }catch(error){
    if(fallback)return fallback;
    throw error;
  }finally{clearTimeout(timer)}
}
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(url.origin!==location.origin)return;
  if(url.pathname==='/local-device/session.html'){
    e.respondWith(new Response('<!doctype html><title>Мацеста</title>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}));
    return;
  }
  if(e.request.method!=='GET')return;
  if(url.pathname==='/'||url.pathname==='/open/'){
    e.respondWith(openPage(e.request,url));return;
  }
  if(files.includes(url.pathname))e.respondWith(caches.open(name).then(async c=>await c.match(url.pathname)||fetch(e.request)));
});
