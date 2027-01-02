import {LazGym as G,program} from './gym.mjs';
import {bar,dayKey,exercises} from './plan.mjs';

// Только точные соответствия. Вес гантели относится к одной штуке.
const mass={splitSquat:0,loadedLunge:7,deadlift:null,singleCalf:0,heelTouch:0,
  wheel:0,inclinePress:7,push:0,arnoldPress:7,closePress:7,pull:0,barrow:null,barCurl:null,hammerCurl:7};
export const sharedIds=Object.freeze(Object.keys(mass));
const validDate=day=>typeof day==='string'&&/^20\d\d-\d\d-\d\d$/.test(day)&&
  Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day;
const validTime=(at,date)=>Number.isSafeInteger(at)&&at>0&&at<4102444800000&&dayKey(at)===date;
const validWeight=(id,w)=>bar(id)?Number.isInteger(w)&&w>=10&&w<=60&&w%5===0:w===mass[id];
const validCount=(id,n)=>Number.isInteger(n)&&n>0&&n<=(id==='loadedLunge'?49:99);
const protocol='matsesta-phone-1';

export function toSheet(d){
  if(!validDate(d?.day)||!Number.isSafeInteger(d.updated)||d.updated<=0||
     !Array.isArray(d.sets)||!Array.isArray(d.steps)||d.sets.length>d.steps.length)return null;
  const sets=[];
  for(const [i,s] of d.sets.entries()){
    if(s.skip||!Object.hasOwn(mass,s.id))continue;
    const kg=bar(s.id)?s.kg:mass[s.id];
    // Старым подходам без времени или веса не подставляем сегодняшние данные.
    if(!validTime(s.at,d.day)||s.at>d.updated||s.id!==d.steps[i]?.id||(s.kg!=null&&s.kg!==kg)||
       !validWeight(s.id,kg)||!validCount(s.id,s.n))return null;
    sets.push({id:s.id,n:s.n,kg,at:s.at,hard:s.hard===true});
  }
  const done=sets.length&&d.sets.length===d.steps.length&&
    d.sets.every(s=>!s.skip&&s.n>0&&validTime(s.at,d.day)&&s.at<=d.updated);
  return {day:d.day,updated:d.updated,finished:done?d.sets.at(-1).at:null,sets};
}

// В архиве храним и движения без точного аналога. В расчёт чужих упражнений они не попадают.
export function fullDay(d){
  const day=toSheet(d);
  if(!day)return null;
  const extra=[];
  for(const [i,s] of d.sets.entries()){
    if(s.skip||Object.hasOwn(mass,s.id))continue;
    if(!Object.hasOwn(exercises,s.id)||!validTime(s.at,d.day)||s.at>d.updated||s.id!==d.steps[i]?.id||
      !validCount(s.id,s.n))throw Error('invalid');
    extra.push({id:s.id,n:s.n,at:s.at,hard:s.hard===true});
  }
  return {...day,extra};
}
const gymDays=Object.values(program);
const gymKey=d=>d.index==null?'H2:'+d.day:'G:'+d.day+'/'+d.index;
export function gymToSheet(d){
  const sets=d.sets.filter(s=>!s.skip).map(({row,set,n,kg,at,hard})=>({row,set,n,kg,at,hard}));
  const finished=sets.length&&sets.length===G.steps(d.items).length?sets.at(-1).at:null;
  return {day:d.day,index:d.index,updated:d.updated,finished,sets};
}
function checkedGym(gym){
  if(!Array.isArray(gym.facts)||gym.facts.length>60)throw Error('response');
  const facts=gym.facts.filter(x=>x&&validDate(x.day)&&validTime(x.at,x.day)&&typeof x.name==='string'&&
    Number.isFinite(x.kg)&&x.kg>=0&&Array.isArray(x.reps)&&x.reps.length&&x.reps.length<=8&&
    x.reps.every(n=>Number.isInteger(n)&&n>=1&&n<=99));
  const a=gym.active;
  if(!a)return {facts,active:null};
  const rows=gymDays[a.index];
  if(!Number.isInteger(a.index)||!rows||!Array.isArray(a.items)||a.items.length!==rows.length||
    !a.items.every((v,i)=>{
      const x=G.describe(rows[i]);
      return v&&G.valid(x.t,v.kg)&&Array.isArray(v.reps)&&v.reps.length&&v.reps.length<=8&&
        v.reps.every(n=>Number.isInteger(n)&&n>=1&&n<=99&&n%x.unit===0);
    }))throw Error('response');
  return {facts,active:{index:a.index,items:a.items.map(({kg,reps})=>({kg,reps}))}};
}
export function factsFromSheet({facts,lastStrength,gym}){
  if(!Array.isArray(facts)||facts.length>sharedIds.length*3||
     !(lastStrength===null||validDate(lastStrength)))throw Error('response');
  const checked=[],seen=new Set();
  for(const x of facts){
    if(!x||!Object.hasOwn(mass,x.id)||!validDate(x.day)||!validTime(x.at,x.day)||
      !validWeight(x.id,x.kg)||typeof x.partial!=='boolean'||!Array.isArray(x.reps)||
      !x.reps.length||x.reps.length>8||!x.reps.every(n=>validCount(x.id,n))||
      seen.has(x.day+x.id))throw Error('response');
    seen.add(x.day+x.id);
    checked.push({id:x.id,day:x.day,at:x.at,kg:x.kg,reps:x.reps.slice(),partial:x.partial});
  }
  return {facts:checked,lastStrength,...(gym?{gym:checkedGym(gym)}:{})};
}

// Эти строки попадают только в расчёт. Они не становятся записями приложения.
export function planningDays(days,feed){
  if(!feed)return days;
  const result={...days};
  const cloneDay=date=>{
    if(result[date]&&result[date]!==days[date])return result[date];
    const old=days[date]||{day:date,sets:[],steps:[]};
    return result[date]={...old,sets:old.sets.slice(),steps:old.steps.slice()};
  };
  if(feed.lastStrength)cloneDay(feed.lastStrength).sheetStrength=true;
  for(const row of feed.facts){
    const d=cloneDay(row.day);
    const previous=d.sets.filter(s=>s.id===row.id&&!s.skip);
    if(previous.some(s=>!Number.isSafeInteger(s.at)||s.at>=row.at))continue;
    d.sets=d.sets.filter(s=>s.id!==row.id);
    d.steps=d.steps.filter(s=>s.id!==row.id);
    for(const n of row.reps){
      const s={id:row.id,n,target:n,at:row.at,external:true,partial:row.partial};
      if(bar(row.id))s.kg=row.kg;
      d.sets.push(s);d.steps.push({id:row.id,target:n});
    }
  }
  return result;
}

const randomToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
const secret=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const prefName='sheet.1';
export function createSheetLink({endpoint,profile,preference,sourceId,identity,journal,notify,onFacts}){
  const enabled=profile==='lime'&&!!endpoint;
  let current='',cfg=null,running=null,again=false,phase='off';
  function tell(value){phase=value;notify?.(value)}
  function read(){
    if(!enabled)return;
    if(current===identity())return;
    current=identity();cfg=null;
    try{
      const c=JSON.parse(preference(prefName));
      if(secret(c?.token)&&secret(c.source)&&c.paired===true){
        cfg={token:c.token,source:c.source,paired:true,acked:c.acked||{},feed:null};
        if(c.feed)cfg.feed=factsFromSheet(c.feed);
      }
    }catch{}
    phase=cfg?'waiting':'off';
  }
  function persist(data){
    const raw=data?JSON.stringify(data):null;
    if(preference(prefName,raw)!==raw)throw Error('storage');
  }
  function assertCurrent(id){if(id!==identity())throw Error('changed')}
  async function send(action,c,extra={}){
    const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),20000);
    try{
      const body=JSON.stringify({protocol,profile,action,token:c.token,source:c.source,...extra});
      const r=await fetch(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',
        cache:'no-store',headers:{'Content-Type':'text/plain'},body,signal:ctrl.signal});
      if(!r.ok)throw Error('offline');
      const data=await r.json();
      if(!data||!['ok','paired','revoked'].includes(data.status)){
        throw Error(['denied','conflict','source','invalid','schema'].includes(data?.status)?data.status:'offline');
      }
      return data;
    }finally{clearTimeout(timer)}
  }
  async function pair(code){
    read();
    if(!enabled||running||cfg||!/^([A-F0-9]{12})$/.test(code))throw Error('code');
    const id=current;
    const source=await sourceId();assertCurrent(id);
    // Если сервер принял код до обрыва сети, повторяем тот же запрос с того же устройства.
    let pending;
    try{pending=JSON.parse(preference(prefName))}catch{}
    const same=pending?.paired===false&&pending.source===source&&secret(pending.token);
    const c={source,token:same?pending.token:randomToken(),paired:false,feed:null,acked:{}};
    persist(c);
    const result=await send('pair',c,{code});
    assertCurrent(id);if(result.status!=='paired')throw Error('response');
    c.paired=true;persist(c);cfg=c;tell('waiting');
    await sync();
  }
  async function revoke(){
    read();if(!cfg||running)throw Error('busy');
    const id=current,old=cfg;
    const result=await send('revoke',old);
    assertCurrent(id);if(result.status!=='revoked'||old!==cfg)throw Error('response');
    persist(null);cfg=null;tell('off');onFacts?.();
  }
  async function transfer(){
    read();if(!cfg)return;
    const id=current,c=cfg;
    const changed=Object.values(journal().days).filter(d=>d.updated!==c.acked[gymKey(d)])
      .map(fullDay).filter(Boolean)
      .concat(Object.values(journal().gym||{}).filter(d=>d.updated!==c.acked[gymKey(d)]).map(gymToSheet))
      .sort((a,b)=>b.day.localeCompare(a.day));
    tell('syncing');
    do{
      const days=[];
      while(changed.length&&days.length<12&&JSON.stringify([...days,changed[0]]).length<45000)days.push(changed.shift());
      if(!days.length&&changed.length)throw Error('invalid');
      const result=await send('sync',c,{days,gym:true});
      assertCurrent(id);if(c!==cfg||result.status!=='ok')throw Error('response');
      if(days.some(d=>d.extra?.length)&&result.archive!==true)throw Error('schema');
      const feed=factsFromSheet(result);
      const different=JSON.stringify(feed)!==JSON.stringify(c.feed);
      const acked={...c.acked};
      for(const d of days)acked[gymKey(d)]=d.updated;
      persist({...c,acked,feed});c.acked=acked;c.feed=feed;
      if(different)onFacts?.();
    }while(changed.length);
    tell('saved');
  }
  function sync(){
    read();if(!cfg)return Promise.resolve();
    if(running){again=true;return running}
    running=(async()=>{
      try{
        do{
          again=false;
          const id=current;
          try{await transfer()}
          catch(e){
            if(id!==identity()){read();continue}
            if(e.message==='denied'){cfg=null;try{persist(null)}catch{}tell('denied');onFacts?.()}
            else tell(['conflict','invalid','schema','storage','source'].includes(e.message)?e.message:'offline');
          }
        }while(again&&cfg);
      }finally{running=null}
    })();
    return running;
  }
  read();
  return {enabled,pair,revoke,sync,
    status(){read();return phase},
    paired(){read();return !!cfg},
    gym(){read();return cfg?.feed?.gym},
    days(){read();return planningDays(journal().days,cfg?.feed)}
  };
}
