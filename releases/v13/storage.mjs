import {exercises,durations} from './plan.mjs';

const encoder=new TextEncoder();
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const random=size=>crypto.getRandomValues(new Uint8Array(size));
// This namespace belongs to the journal format, never to the app release.
import {validateGym} from './club.mjs';
const prefix='matsesta.1.';
const isKey=k=>typeof k==='string'&&/^[a-f0-9]{64}$/.test(k);
function bytes64(bytes){
  let raw='';
  for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(raw);
}
function local(k){
  try{return localStorage.getItem(prefix+k)}catch{return null}
}
function write(k,v){
  try{localStorage.setItem(prefix+k,v);return true}catch{return false}
}
// The first chosen palette retains the pre-existing journal and shortcut.
const validProfile=v=>v==='lime'||v==='coral'?v:null;
const requested=validProfile(new URLSearchParams(location.search).get('profile'));
function rootPalette(){
 try{return validProfile(document.cookie.split('; ').find(c=>c.startsWith('matsesta_palette='))?.split('=')[1])}catch{return null}
}
const home=validProfile(local('home'))||rootPalette();
export const profile=requested||home||'coral';
const slot=home&&home!==profile?'.'+profile:'';
const sessionName='matsesta_session'+slot;
function cookie(doc=document){
  try{return doc.cookie.split('; ').find(c=>c.startsWith(sessionName+'='))?.split('=')[1]}catch{return null}
}
// A newly installed web app may get Safari's cookies without its local storage.
// Only the small same-origin document in this path can read the transfer cookie.
async function deviceSession(){
  const frame=document.createElement('iframe');
  frame.hidden=true;frame.title='Перенос дневника';frame.src="/local-device/session.html";
  try{
    return await new Promise(resolve=>{
      const timeout=setTimeout(()=>resolve(null),4500);
      frame.onload=()=>{
        // A network error can also fire load. It must never be mistaken for a new user.
        let value=null;
        try{
          const doc=frame.contentDocument;
          if(doc?.location.origin===location.origin&&doc.location.pathname==="/local-device/session.html"&&doc.title==='Мацеста'){
            value=cookie(doc)||'';
          }
        }catch{}
        clearTimeout(timeout);resolve(value);
      };
      frame.onerror=()=>{clearTimeout(timeout);resolve(null)};
      document.body.append(frame);
    });
  }finally{frame.remove()}
}
async function firstSession(){
  const notice=document.getElementById('notice'),active=document.getElementById('active');
  for(;;){
    const waiting=setTimeout(()=>{notice.textContent='Открываем дневник…'},350);
    const value=await deviceSession();
    clearTimeout(waiting);
    if(value!==null){notice.textContent='';return value}
    // Retain the original cookie until we can tell if this device has a journal.
    notice.textContent='Нет связи с дневником. Проверьте подключение.';
    const button=document.createElement('button');
    button.id='retry-device';button.className='primary';button.textContent='Повторить';
    active.replaceChildren(button);
    await new Promise(resolve=>{
      function resume(){window.removeEventListener('online',resume);button.remove();resolve()}
      window.addEventListener('online',resume);button.onclick=resume;
    });
  }
}
const oldCookie=cookie(),stored=local('active'+slot);
const remembered=stored||oldCookie||await firstSession();
let key=isKey(remembered)?remembered:hex(random(32));
let needsFirstCopy=isKey(remembered)&&!local(key)&&local('ready.'+key)!=='1';
if(!isKey(remembered))write('ready.'+key,'1');
function remember(){
  const ok=write('active'+slot,key);
  if(!slot&&(home||requested))write('home',profile);
  try{
    if(!slot&&(home||requested))document.cookie='matsesta_palette='+profile+'; Path=/; Max-Age=31536000; SameSite=Strict; Secure';
    document.cookie=sessionName+'='+key+'; Path=/local-device/; Max-Age=31536000; SameSite=Strict; Secure';
    if(ok&&oldCookie)document.cookie=sessionName+'=; Path=/; Max-Age=0; SameSite=Strict; Secure';
  }catch{}
}
remember();
export const launchPath=()=>requested||slot?"/?profile="+profile:"/";
export const restoreLink=()=>location.origin+launchPath()+'#journal='+key;
// Отдельная метка для связи с таблицей. Ключ восстановления остаётся в браузере.
export async function sourceId(){
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode('matsesta:sheet:v1:'+key))));
}
export function preference(name,value){
 const id='pref.'+key+'.'+name;
 if(value===null){
   try{localStorage.removeItem(prefix+id)}catch{}
 }else if(value!==undefined)write(id,String(value));
 return local(id);
}
export const pendingKey=()=>{const k=location.hash.slice(9);return location.hash.startsWith('#journal=')&&isKey(k)&&k!==key?k:null};
const empty=()=>({schema:1,days:{},choices:{},changed:0});
function checked(obj) {
  if(obj?.schema!==1||!obj.days||!obj.choices||!Number.isSafeInteger(obj.changed))throw Error('Неверная версия дневника');
  for(const [k,v] of Object.entries(obj.days)){
    if(!Array.isArray(v.steps)||!Array.isArray(v.sets)||!Number.isSafeInteger(v.updated)||
      (v.pause!=null&&!Number.isSafeInteger(v.pause))||
      (v.draft!=null&&(!Number.isInteger(v.draft)||v.draft<1||v.draft>99))||
      v.steps.some(x=>x.prev!=null&&(!Number.isInteger(x.prev)||x.prev<1||x.prev>99))||
      !/^\d{4}-\d{2}-\d{2}$/.test(k)||v.day!==k||!durations.includes(v.minutes)||v.steps.length!==v.minutes*3/5||
      v.sets.length>v.steps.length||[...v.steps,...v.sets].some(x=>['kg','prevKg'].some(k=>x[k]!=null&&(!Number.isInteger(x[k])||x[k]<10||x[k]>60||x[k]%5))||!Object.hasOwn(exercises,x.id)||!Number.isInteger(x.target)||
        x.target<1||x.target>99||('n'in x&&(!Number.isInteger(x.n)||x.n<0||x.n>99))))throw Error('Дневник повреждён');
  }
  if(obj.gym&&Object.entries(obj.gym).some(([k,v])=>!validateGym(k,v)))throw Error('Не удалось прочитать тренировку в зале');
  return obj;
}
const spare=k=>'copy.'+k;
function read(k) {
  const raw=local(k);
  if(raw!==null){
    try{return checked(JSON.parse(raw))}
    catch(error){
      // Never downgrade an unfamiliar schema or drop an unknown exercise.
      if(!(error instanceof SyntaxError)||!local(spare(k)))throw error;
    }
  }
  const copy=local(spare(k));
  return copy===null?empty():checked(JSON.parse(copy));
}
function persist(k,data){
  const json=JSON.stringify(data);
  if(!write(k,json)){
    // Only reclaim a redundant copy when the primary is still intact.
    const prior=local(k);
    if(!prior||prior!==local(spare(k)))return false;
    try{localStorage.removeItem(prefix+spare(k))}catch{return false}
    if(!write(k,json))return false;
  }
  write(spare(k),json);
  return true;
}
export let book=read(key);
// Cover records made by earlier versions before the first network request.
if(Object.keys(book.days).length||Object.keys(book.gym||{}).length){
  const verified=JSON.stringify(book);
  if(local(key)!==verified)write(key,verified);
  if(local(spare(key))!==verified)write(spare(key),verified);
  needsFirstCopy=false;
}
let status='local',running=null,rerun=false,scheduled;
function inform(v){status=v;window.dispatchEvent(new Event('journalstatus'))}
export function state(){return needsFirstCopy?'transfer':status}
export function save(d,choices){
  if(needsFirstCopy){
    sync();
    throw Error('Для переноса дневника нужно первое подключение к сети.');
  }
  // Read the latest device copy before editing to preserve other days.
  const current=read(key);
  const previous=current.days[d.day];
  if(previous?.updated>(book.days[d.day]?.updated||0)){
    book=current;window.dispatchEvent(new Event('journalchange'));throw Error('Дневник обновлён в другой вкладке. Повторите действие.');
  }
  const now=Math.max(Date.now(),(book.days[d.day]?.updated||0)+1,choices?Math.max(book.changed,current.changed)+1:0);
  d.updated=now;
  book=combine(book,current);
  book.days[d.day]=d;
  if(choices)book={...book,choices,changed:now};
  const ok=persist(key,book);
  inform(ok?'pending':'memory');
  clearTimeout(scheduled);scheduled=setTimeout(sync,450);
}
export function saveGym(id,d){
  if(needsFirstCopy){sync();throw Error('Сначала дождитесь загрузки дневника.')}
  const current=read(key),previous=book.gym?.[id]?.updated||0;
  if((current.gym?.[id]?.updated||0)>previous){
    book=combine(book,current);window.dispatchEvent(new Event('journalchange'));throw Error('Дневник обновлён. Повторите действие.');
  }
  d.updated=Math.max(Date.now(),previous+1);
  if(!validateGym(id,d))throw Error('Проверьте значения подхода');
  book=combine(book,current);book.gym={...book.gym,[id]:d};
  inform(persist(key,book)?'pending':'memory');
  clearTimeout(scheduled);scheduled=setTimeout(sync,450);
}
async function material(secret) {
  const sum=async label=>new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(label+secret)));
  const proof=hex(await sum('journal:read-write:'));
  const cipher=await crypto.subtle.importKey('raw',await sum('journal:encrypt:'),'AES-GCM',false,['encrypt','decrypt']);
  return {proof,cipher};
}
async function seal(data,keys) {
  const iv=random(12),json=encoder.encode(JSON.stringify(data));
  const zip=typeof CompressionStream!=='undefined' && typeof DecompressionStream!=='undefined';
  const body=zip?new Uint8Array(await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()):json;
  const payload=new Uint8Array(body.length+1);payload[0]=Number(zip);payload.set(body,1);
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},keys.cipher,payload);
  const bytes=new Uint8Array(12+encrypted.byteLength);bytes.set(iv);bytes.set(new Uint8Array(encrypted),12);
  return bytes64(bytes);
}
async function unseal(str,keys) {
  const all=Uint8Array.from(atob(str),s=>s.charCodeAt(0));
  const raw=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:all.slice(0,12)},keys.cipher,all.slice(12)));
  const blob=new Blob([raw.slice(1)]);
  const text=raw[0]?await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).text():await blob.text();
  return checked(JSON.parse(text));
}
async function exchange(keys,data) {
  const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),12000);
  try{

    const body=JSON.stringify({operation:data?'write':'read',proof:keys.proof,...data});
    const res=await fetch("https://script.google.com/macros/s/AKfycbxbqUIpb_l_BFfHgUR4RpUpzeKJiqRiaMboDf7JF_X4TibLncXGUOw8uvzMb36mMg/exec",{method:'POST',credentials:'omit',signal:abort.signal,
      referrerPolicy:'no-referrer',keepalive:body.length<49152,headers:{'Content-Type':'text/plain'},body});
    if(!res.ok)throw Error('Нет соединения с дневником');
    const result=await res.json();
    if(result.status===409)return null;
    if(result.status||!Number.isSafeInteger(result.version)||result.version<0)throw Error('Нет соединения с дневником');
    return result;
  } finally{clearTimeout(timeout)}
}
function combine(a,b) {
  const result={...(a.changed>=b.changed?a:b),days:{...a.days}};
  for(const [k,d] of Object.entries(b.days)) {
    const left=a.days[k];
    if(!left || d.updated>left.updated)result.days[k]=d;
  }
  if(a.gym||b.gym){
    result.gym={...a.gym};
    for(const [k,d] of Object.entries(b.gym||{})){
      if(!result.gym[k]||d.updated>result.gym[k].updated)result.gym[k]=d;
    }
  }
  return result;
}
export function sync() {
  if(running){rerun=true;return running}
  clearTimeout(scheduled);
  running=(async()=>{
    try{do{rerun=false;await syncOnce()}while(rerun)}
    finally{running=null}
  })();
  return running;
}
async function syncOnce() {
  const secret=key;
  try{
    const keys=await material(secret);
    for(let i=0;i<3;i++){
      const remote=await exchange(keys);
      const other=remote.version?await unseal(remote.ciphertext,keys):empty();
      if(secret!==key)return;
      needsFirstCopy=false;write('ready.'+key,'1');
      const merged=combine(combine(book,read(key)),other);
      if(JSON.stringify(merged)!==JSON.stringify(book)){
        book=merged;persist(key,book);window.dispatchEvent(new Event('journalchange'));
      }
      const needed=Object.entries(book.gym||{}).some(([k,d])=>!other.gym?.[k]||other.gym[k].updated<d.updated)||book.changed>other.changed||Object.entries(book.days).some(([date,d])=>!other.days[date]||other.days[date].updated<d.updated);
      if(needed){
        const snapshot=book;
        const ok=await exchange(keys,{version:remote.version,ciphertext:await seal(snapshot,keys)});
        if(!ok)continue;
        if(snapshot!==book)rerun=true;
      }
      if(secret===key && !rerun)inform('saved');
      return;
    }
    throw Error('Дневник открыт на другом устройстве');
  }catch{if(secret===key)inform(status==='memory'?'memory':'offline')}
}
export async function restore(secret) {
  if(!isKey(secret))throw Error('Проверьте ссылку');
  const otherKey=local(slot?'active':'active.'+(profile==='lime'?'coral':'lime'));
  if(secret===otherKey)throw Error('Этот дневник уже открыт во втором профиле на устройстве.');
  const keys=await material(secret),r=await exchange(keys);
  if(!r.version)throw Error('По этой ссылке пока нет сохранённых подходов');
  const remote=await unseal(r.ciphertext,keys);
  const data=combine(read(secret),remote);
  if(!persist(secret,data))throw Error('Нет места для сохранения');
  key=secret;needsFirstCopy=false;remember();book=data;
  const pending=JSON.stringify(data)!==JSON.stringify(remote);
  inform(pending?'pending':'saved');window.dispatchEvent(new Event('journalchange'));
  if(pending)await sync();
}
window.addEventListener('storage',e=>{
  if(e.key===prefix+key && e.newValue){book=combine(book,checked(JSON.parse(e.newValue)));window.dispatchEvent(new Event('journalchange'))}
});
window.addEventListener('online',sync);
document.addEventListener('visibilitychange',()=>{if(!document.hidden||status==='pending')sync()});
if(needsFirstCopy){
  const notice=document.getElementById('notice');
  if(notice)notice.textContent='Открываем Ваш дневник…';
  await sync();
}
