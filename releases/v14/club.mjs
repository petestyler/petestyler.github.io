import {LazGym as G,program} from './gym.mjs';
import {dayKey,bar} from './plan.mjs';
const days=Object.keys(program),plans=Object.values(program);
const homeMap=Object.fromEntries(plans.flat().map(G.describe).filter(x=>x.home).map(x=>[x.home,x]));
const amount=(n)=>G.kg(n)+' кг';
const text=i=>days[i].replace(/[🟠🟢🔵⚫\uFE0F]/gu,'').replace(/\s*\|\s*/g,' · ').trim();
const rows=book=>Object.values(book.gym||{});
const id=d=>d.day+'/'+d.index;
const summary=d=>d.sets.length===G.steps(d.items).length&&d.sets.every(s=>!s.skip);
const priorSets=d=>{
  const groups=[];
  for(const s of d.sets){
    if(s.skip)continue;
    const x=d.items[s.row];
    let last=groups.find(g=>g.row===s.row);
    if(!last){last={name:x.name,home:x.home,row:s.row,day:d.day,gym:true,partial:!summary(d),reps:[],hard:[]};groups.push(last)}
    if(last.kg!==s.kg){last.kg=s.kg;last.reps=[];last.hard=[]}
    last.at=s.at;last.reps.push(s.n);last.hard.push(s.hard);
  }
  return groups;
};
export function trainingDays(book,home){
  if(!book.gym)return home;
  const result={...home};
  for(const session of rows(book).sort((a,b)=>a.updated-b.updated)){
    if(!session.sets.some(s=>!s.skip&&!session.items[s.row].jaw))continue;
    const k=session.day,prev=result[k]||{day:k,steps:[],sets:[]};
    const d=result[k]={...prev,sheetStrength:true,steps:prev.steps.slice(),sets:prev.sets.slice()};
    for(const fact of priorSets(session)){
      const ref=homeMap[fact.home],name=fact.home;
      if(!ref||d.sets.some(s=>s.id===name&&s.at>=fact.at))continue;
      if(ref.t==='pair'&&fact.kg!==7||ref.t==='bar'&&(fact.kg<10||fact.kg>60||fact.kg%5)||ref.t==='extra'&&fact.kg!==0)continue;
      d.sets=d.sets.filter(s=>s.id!==name);d.steps=d.steps.filter(s=>s.id!==name);
      fact.reps.forEach((v,i)=>{
        const n=name==='loadedLunge'?v/2:v;
        d.sets.push({id:name,n,target:n,at:fact.at,hard:fact.hard[i],external:true,...(bar(name)?{kg:fact.kg}:{})});
        d.steps.push({id:name,target:n});
      });
    }
  }
  return result;
}
function facts(book,home){
  const out=rows(book).flatMap(priorSets);
  for(const d of Object.values(home)){
    for(const name of Object.keys(homeMap)){
      const x=homeMap[name],sets=d.sets.filter(s=>!s.skip&&s.id===name&&s.at);
      if(!sets.length)continue;
      const last=sets.at(-1),same=sets.filter(s=>s.kg===last.kg);
      out.push({name:x.name,at:last.at,day:d.day,partial:true,kg:bar(name)?last.kg:x.t==='pair'?7:0,
        reps:same.map(s=>s.n*(name==='loadedLunge'?2:1)),hard:same.map(s=>!!s.hard)});
    }
  }
  return out;
}
export function streak(book,today){
  const complete=new Set(rows(book).filter(summary).map(d=>d.day));
  for(const d of Object.values(book.days))if(d.sets.length&&d.sets.length===d.steps.length&&d.sets.every(s=>!s.skip&&s.n>0))complete.add(d.day);
  let t=Date.parse(today),n=0;
  if(!complete.has(today))t-=86400000;
  while(complete.has(new Date(t).toISOString().slice(0,10))){n++;t-=86400000}
  return n;
}
export function newDay(book,home,date,index,remote){
  if(!plans[index])throw Error('Выберите день');
  const items=G.plan(plans[index],facts(book,home).concat(remote?.facts||[]),date);
  const a=remote?.active;
  if(a?.index===index&&!rows(book).some(d=>d.index===index&&d.sets.some(s=>!s.skip))){
    a.items.forEach((v,i)=>{items[i].kg=v.kg;items[i].reps=v.reps.slice()});
  }
  return {day:date,index,sets:[],items,draft:null,rest:0,updated:0};
}
export function validateGym(k,d){
  if(!d||!/^20\d\d-\d\d-\d\d$/.test(d.day)||id(d)!==k||!Number.isInteger(d.index)||!plans[d.index]||!Number.isSafeInteger(d.updated)||!Array.isArray(d.items)||!Array.isArray(d.sets)||d.items.length!==plans[d.index].length)return false;
  if(!d.items.every((x,i)=>{
    const a=G.describe(plans[d.index][i]);
    return ['name','t','home','ss','timer','unit','jaw'].every(f=>a[f]===x[f])&&G.valid(x.t,x.kg)&&Array.isArray(x.reps)&&x.reps.length>=1&&x.reps.length<=8&&x.reps.every(n=>Number.isInteger(n)&&n>=1&&n<=99&&n%x.unit===0);
  }))return false;
  const seq=G.steps(d.items);
  return d.sets.length<=seq.length&&d.sets.every((s,i)=>s.row===seq[i].row&&s.set===seq[i].set&&Number.isInteger(s.n)&&s.n>0&&s.n<=99&&s.n%d.items[s.row].unit===0&&G.valid(d.items[s.row].t,s.kg)&&Number.isSafeInteger(s.at)&&dayKey(s.at)===d.day);
}
export function clubUI(env){
  const {$,getBook,saveGym,home,preference,refresh,open,fitPhone,icon,check,say,format,clock,dialog}=env;
  let session,seq,busy=0,mode='home';
  const active=$('active'),top=document.querySelector('.bar'),word=top.querySelector('.word');
  word.outerHTML='<div class="locations" role="group" aria-label="Место тренировки"><i></i><button data-act="place-home">Мацеста</button><button data-act="place-gym">Лазурная</button></div><div class="run" role="status"><span></span><i></i></div>';
  document.querySelector('.times').insertAdjacentHTML('afterend','<button class="gymday" data-act="gym-days"><strong></strong><span></span>'+icon('m6 9 6 6 6-6')+'</button>');
  const run=top.querySelector('.run');
  function choose(){
    const book=getBook(),now=dayKey(),pref=preference('place');
    mode=pref||((book.days[now]?.sets.length||book.days[now]?.draft!=null)?'home':'gym');
    document.documentElement.dataset.place=mode;
    for(const b of top.querySelectorAll('button[data-act]'))b.setAttribute('aria-pressed',String(b.dataset.act==='place-'+mode));
    const prior=rows(book).filter(s=>s.day<=now&&s.sets.length).sort((a,b)=>b.updated-a.updated)[0];
    const remote=env.remote?.();
    const choice=preference('day.'+now);
    const index=choice!=null&&plans[+choice]?+choice:prior?prior.day!==now&&summary(prior)?(prior.index+1)%days.length:prior.index:(remote?.active?.index??0);
    session=book.gym?.[now+'/'+index]||newDay(book,home(),now,index,remote);
    seq=G.steps(session.items);
    drawRun();
  }
  function drawRun(){
    const n=streak(getBook(),dayKey());
    const label=n+' '+(n%100>=11&&n%100<=14?'дней':n%10===1?'день':n%10>=2&&n%10<=4?'дня':'дней');
    run.querySelector('span').textContent=label;
    run.querySelector('i').innerHTML=Array.from({length:7},(_,i)=>'<b class="'+(i<Math.min(n,7)?'on':'')+'"></b>').join('');
    run.setAttribute('aria-label','Дней подряд в приложении, '+n);run.title='Завершённые дни подряд в приложении';
  }
  function commit(changes,redraw=true){
    if(session.day!==dayKey()){refresh();return}
    const next={...session,...changes};saveGym(id(next),next);session=next;
    if(redraw)draw();
  }
  function tick(){
    if(mode!=='gym')return false;
    const timer=$('gym-rest');
    if(timer){const s=Math.ceil((session.rest-Date.now())/1000);if(s<=0){timer.remove();fitPhone()}else timer.firstChild.textContent='Отдых '+clock(s)}
    return true;
  }
  function showPlan(){
    open('День '+(session.index+1),'<p>'+text(session.index)+'</p>'+session.items.map((x,i)=>'<div class="line"><div>'+x.name+'<small>'+x.reps.join(' · ')+(x.kg?' / '+amount(x.kg):'')+'</small></div><strong>'+session.sets.filter(s=>s.row===i&&!s.skip).length+'/'+x.reps.length+'</strong></div>').join(''));
  }
  function draw(){
    drawRun();if(mode!=='gym')return false;
    const d=session,pos=d.sets.length,s=seq[pos],next=seq[pos+1],x=s&&d.items[s.row],remaining=G.seconds(d.items,pos);
    $('date').textContent=format(d.day);$('minutes').textContent=Math.round(remaining/60);$('fog').textContent='';
    const day=document.querySelector('.gymday');
    day.querySelector('strong').textContent='День '+(d.index+1);day.querySelector('span').textContent=text(d.index);
    day.setAttribute('aria-label','Выбрать день. '+text(d.index));
    $('notice').textContent='';$('plan').innerHTML='';
    active.classList.remove('enter');void active.offsetWidth;active.classList.add('enter');
    if(!x){
      active.innerHTML='<div class="end"><div class="seal">'+check+'</div><h1>На сегодня всё</h1><p>Записано подходов · '+d.sets.filter(z=>!z.skip).length+'</p><button class="minor" data-act="gym-undo">Отменить последнюю отметку</button></div>';
      return true;
    }
    const progress=seq.map((v,i)=>'<b class="'+(i<pos?d.sets[i].skip?'skipped':'done':i===pos?'current':'')+'"></b>').join('');
    const weight=x.t==='body'?'Без веса':'<button class="barload" data-act="gym-load">'+(x.kg?amount(x.kg):x.t==='pair'||x.t==='single'?'Указать вес':'Без веса')+' <span>'+(x.t==='bar'?'Сборка':x.t==='pair'?'за гантель':x.t==='single'?'одна гантель':'Изменить')+'</span></button>';
    const prev=x.previous[s.set];
    active.innerHTML='<div class="topline"><button class="undo" data-act="gym-plan">План · '+(pos+1)+' из '+seq.length+'</button>'+(pos?'<button class="undo" data-act="gym-undo">Отменить</button>':'<span>Суперкомпенсация</span>')+'</div><div class="rail">'+progress+'</div>'+
    (d.rest>Date.now()?'<button class="ticker" data-act="gym-rest" id="gym-rest"><span></span><small>Убрать</small></button>':'')+
    '<div class="headline"><h1 class="'+(x.name.length>18?'long':'')+'">'+x.name+'</h1><button class="round" data-act="gym-more" aria-label="Действия с подходом">'+icon('M4 12h.1M12 12h.1M20 12h.1')+'</button></div>'+
    '<div class="load">'+weight+'<span>Подход '+(s.set+1)+' из '+x.reps.length+(x.ss?' · СС'+x.ss:'')+'</span></div>'+
    '<div class="stepper"><button class="round" data-act="gym-minus" aria-label="Уменьшить">'+icon('M5 12h14')+'</button><label><input id="amount" type="text" inputmode="numeric" maxlength="2" aria-label="Повторения" value="'+(d.draft??s.n)+'"><span id="unit">'+(x.unit===2?'за обе ноги':'повторов')+'</span></label><button class="round" data-act="gym-plus" aria-label="Увеличить">'+icon('M5 12h14M12 5v14')+'</button></div>'+
    '<div class="actions"><button class="primary" data-act="gym-done">'+check+' Готово</button></div><div class="after"><button data-act="gym-hard">На пределе</button>'+(prev?'<span>Было '+prev+'</span>':'')+'</div>'+
    (next?'<button class="next" data-act="gym-plan">Дальше<strong>'+d.items[next.row].name+'</strong>'+icon('M9 5l7 7-7 7')+'</button>':'');
    const field=$('amount');field.onfocus=()=>field.select();
    field.oninput=()=>{field.value=field.value.replace(/\D/g,'').slice(0,2);if(+field.value>0)commit({draft:+field.value},false)};
    field.onblur=()=>{if(!+field.value)field.value=session.draft??s.n};
    field.onkeydown=e=>{if(e.key==='Enter')field.blur()};
    tick();fitPhone();return true;
  }
  function load(x){
    const type=x.t;
    open('Рабочий вес','<p>'+(type==='pair'?'Вес одной гантели из пары':type==='single'?'Одна неразборная гантель':type==='bar'?'Общий вес с грифом 20 кг':type==='neck'?'Только знакомый вес. При дискомфорте пропустите упражнение.':'Дополнительный вес')+'</p>'+
      '<div class="weight-choice"><button data-act="gym-down" aria-label="Легче">−</button><input id="gym-kg" aria-label="Килограммы" inputmode="decimal" maxlength="5" value="'+G.kg(x.kg)+'"><button data-act="gym-up" aria-label="Тяжелее">+</button></div><p id="gym-build"></p><button class="primary" data-act="gym-apply">Сохранить вес</button>');
    const input=$('gym-kg');input.onfocus=()=>input.select();
    input.oninput=()=>{let w=G.num(input.value);const good=!!input.value.trim()&&G.valid(type,w)&&(!(type==='pair'||type==='single')||w>0||/болгарск/i.test(x.name));
      $('gym-build').textContent=good?G.assembly(type,w):type==='bar'?'От 20 кг с шагом 5 кг':type==='extra'?'Шаг 2,5 кг':'Введите вес с маркировки';
      dialog.querySelector('[data-act=gym-apply]').disabled=!good};
    input.oninput();
  }
  function handle(act,b){
    if(act.startsWith('place-')){
      const place=act.slice(6);if(place===mode)return true;
      preference('place',place);refresh();
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)active.animate([{opacity:.3,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:280});
      return true;
    }
    if(mode!=='gym')return false;
    if(act==='show-plan'||act==='gym-plan'){showPlan();return true}
    if(!act.startsWith('gym-'))return false;
    if(session.day!==dayKey()){dialog.close();refresh();return true}
    const pos=session.sets.length,s=seq[pos],x=s&&session.items[s.row];
    if(act==='gym-days'){
      open('Суперкомпенсация','<div class="gym-list">'+days.map((_,i)=>{
        const v=getBook().gym?.[session.day+'/'+i];
        return '<button data-act="gym-select" data-i="'+i+'" aria-pressed="'+(session.index===i)+'"><b>'+(i+1)+'</b><span>'+text(i)+(v?.sets.length?'<small>'+v.sets.length+' из '+G.steps(v.items).length+'</small>':'')+'</span></button>';
      }).join('')+'</div>');
    }else if(act==='gym-select'){preference('day.'+session.day,b.dataset.i);dialog.close();refresh()}
    else if(act==='gym-more')open('Подход','<button class="secondary wide" data-act="gym-plan">Вся тренировка</button><button class="minor wide" data-act="gym-skip">Пропустить подход</button>');
    else if(act==='gym-load')load(x);
    else if(act==='gym-up'||act==='gym-down'){
      const input=$('gym-kg'),step=x.t==='bar'?5:x.t==='extra'||x.t==='neck'?2.5:2;
      const options=x.t==='neck'?[0,2.5,5,10,15,20]:null;
      const sign=act==='gym-up'?1:-1,w=G.num(input.value)||0;
      input.value=G.kg(options?options[Math.max(0,Math.min(options.length-1,options.indexOf(w)+sign))]:Math.max(x.t==='bar'?20:0,w+sign*step));input.oninput();
    }else if(act==='gym-apply'){
      const w=G.num($('gym-kg').value);if(!G.valid(x.t,w))throw Error('Проверьте вес');
      commit({items:session.items.map((a,i)=>s.row===i?{...a,kg:w}:a)});dialog.close();
    }else if(act==='gym-minus'||act==='gym-plus'){
      const n=Math.max(x.unit,Math.min(99-99%x.unit,Math.floor(((session.draft??s.n)+(act==='gym-plus'?x.unit:-x.unit))/x.unit)*x.unit));
      $('amount').value=n;commit({draft:n},false);
    }else if(act==='gym-undo'&&pos){
      commit({sets:session.sets.slice(0,-1),draft:session.sets.at(-1).n,rest:0});
    }else if(act==='gym-rest'){commit({rest:0})}
    else if(['gym-done','gym-hard','gym-skip'].includes(act)&&x){
      if(Date.now()<busy)return true;
      const skip=act==='gym-skip',n=skip?s.n:session.draft??s.n;
      if(n%x.unit||n<1||n>99)throw Error('Укажите чётную сумму за обе ноги');
      if(!skip&&!x.kg&&['single','pair'].includes(x.t)&&!/болгарск/i.test(x.name)){load(x);return true}
      busy=Date.now()+520;
      commit({sets:session.sets.concat({row:s.row,set:s.set,at:Date.now(),kg:x.kg,n,hard:act==='gym-hard',skip}),draft:null,rest:skip?0:Date.now()+1000*s.rest});
      dialog.close();
    }
    return true;
  }
  function history(){
    return rows(getBook()).filter(d=>d.sets.length).sort((a,b)=>b.updated-a.updated).map(d=>{
      const volume=d.sets.reduce((a,s)=>a+(s.skip?0:s.n*s.kg*(d.items[s.row].t==='pair'?2:1)),0);
      return '<details><summary>Лазурная · '+format(d.day,{day:'numeric',month:'long'})+'<span>День '+(d.index+1)+'</span></summary><p>Снаряды · '+amount(volume)+'</p>'+d.sets.map(s=>'<div class="line"><div>'+d.items[s.row].name+'<small>'+(s.kg?amount(s.kg):'Без веса')+(s.hard?' · На пределе':'')+'</small></div><strong>'+(s.skip?'Пропуск':s.n)+'</strong></div>').join('')+'</details>';
    }).join('');
  }
  return {choose,draw,handle,tick,history,drawRun,isGym:()=>mode==='gym'};
}
