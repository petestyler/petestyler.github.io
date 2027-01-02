import {dayKey,exercises,makeDay,adjust,record,undo,alternatives,swap,completed,durations,warmMoves,warmPhase,bar,plates,setWeight,volume} from './plan.mjs';
import {createSheetLink} from './sheet.mjs';
import {clubUI,trainingDays} from './club.mjs';
import {book,saveGym,save,sync,state,restoreLink,pendingKey,restore,profile,launchPath,preference,sourceId} from './storage.mjs';
document.querySelector('link[rel="manifest"]').href="/"+profile+'.webmanifest';
const $=id=>document.getElementById(id);
const dlg=$('sheet'),active=$('active'),times=document.querySelector('.times');
let d,day,theme,toastId,curtainId,focused,locked=0;
const sheetEndpoint="https://script.google.com/macros/s/AKfycbzJSUVHXFUUa2wR8cm6Nqi7ZBZuWo7-Z1KT5hks_f7nagxViqLK0rf0Kxfk655zJAIr/exec?matsesta=1";
const table=createSheetLink({
 endpoint:sheetEndpoint,profile,preference,sourceId,identity:restoreLink,journal:()=>book,
 notify:sheetStatus,
 onFacts(){
   const saved=book.days[day];
   if(d&&(club?.isGym()||(!saved||saved.durationOnly)&&!d.timer&&d.draft==null)&&
      document.activeElement!==$('amount'))refresh();
 }
});
let syncTimer;
function queueTable(delay=700){
 clearTimeout(syncTimer);
 if(table.paired())syncTimer=setTimeout(()=>table.sync(),delay);
}
const two=n=>String(n).padStart(2,'0');
const clock=n=>Math.floor(n/60)+':'+two(n%60);
const format=(k,opts={weekday:'long',day:'numeric',month:'long'})=>new Date(k+'T12:00:00Z').toLocaleDateString('ru-RU',{...opts,timeZone:'Europe/Moscow'});
const left=until=>Math.max(0,Math.ceil(((until||0)-Date.now())/1000));
const noun=(n,a,b,c)=>n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c;
const reps=(n,x)=>x.timed?n+' с':n+(x.side?' на сторону':' '+noun(n,'повтор','повтора','повторов'));
const check='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7"/></svg>';
const icon=(path)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
function say(text){
  $('snack').textContent=text;$('snack').hidden=false;clearTimeout(toastId);
  toastId=setTimeout(()=>$('snack').hidden=true,3400);
}
function changeTheme(t){
  theme=t;document.documentElement.dataset.theme=t;document.documentElement.dataset.variant=t==='dark'?'3':profile==='lime'?'2':'4';
  $('theme')?.setAttribute('aria-pressed',String(t==='dark'));
  document.querySelector('meta[name=theme-color]').content=t==='dark'?'#111416':'#FAFAF9';
}
let choice;
try{choice=preference('theme')||localStorage.getItem('matsesta.theme')}catch{}
changeTheme(choice||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
function switchTheme(){
  const next=theme==='dark'?'light':'dark',shade=$('curtain');
  shade.style.background=next==='dark'?'#111416':'#FAFAF9';
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(!reduce)shade.classList.add('drop');
  clearTimeout(curtainId);curtainId=setTimeout(()=>{
    changeTheme(next);shade.classList.remove('drop');
    try{preference('theme',next)}catch{}
  },reduce?0:380);
};
function open(title,body) {
  if(!dlg.open)focused=document.activeElement;
  dlg.innerHTML='<div class="sheetbar"><h2>'+title+'</h2><button aria-label="Закрыть" class="round" data-act="close">'+icon('m6 6 12 12M6 18 18 6')+'</button></div>'+body;
  if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
}
dlg.addEventListener('close',()=>focused?.isConnected&&focused.focus({preventScroll:true}));
dlg.onclick=e=>{if(e.target===dlg && (e.clientY<dlg.getBoundingClientRect().top||e.clientX<dlg.getBoundingClientRect().left||e.clientX>dlg.getBoundingClientRect().right))dlg.close()};
const club=profile==='lime'?clubUI({$,getBook:()=>book,remote:()=>table.gym(),saveGym:(id,v)=>{saveGym(id,v);queueTable()},home:()=>table.days(),preference,refresh,open,fitPhone,icon,check,say,format,clock,dialog:dlg}):null;
const allDays=()=>club?trainingDays(book,table.days()):table.days();
function refresh(){
  club?.choose();
  reminders=preference('hints')!=='off';
  day=dayKey();
  const saved=book.days[day];
  d=saved||makeDay(allDays(),day,15,book.choices);
  if(saved && (!saved.revision||saved.durationOnly) && !saved.sets.length && saved.draft==null && !saved.timer&&!saved.warmed){
    d={...makeDay(allDays(),day,saved.minutes,book.choices),durationOnly:true};
  }
  draw();
}
function rollover(){
  if(day===dayKey())return false;
  dlg.close();refresh();say('Начался новый день. Прошлые подходы в дневнике.');return true;
}
function commit(next,choices,rerender=true,durationOnly=false) {
  if(rollover())return;
  const changed=next.sets.length!==d.sets.length||(next.minutes!==d.minutes&&d.sets.length);
  if(durationOnly)next={...next,durationOnly:true};
  else if(next.durationOnly){next={...next};delete next.durationOnly}
  save(next,choices);d=next;if(rerender)draw();
  if(changed)queueTable();
}
function intro(){
  if(d.recovery)return 'Сегодня восстановление. Двигайтесь в лёгком темпе.';
  if(d.pause>=7)return 'Перерыв '+d.pause+' '+noun(d.pause,'день','дня','дней')+'. Сегодня нагрузка немного легче.';
  return '';
}
const warmList=()=>warmMoves.map(m=>m[0].toLowerCase()).join(', ');
function warmPanel(){
  return '<button class="warm" data-act="warm" aria-label="Начать разминку на '+clock(d.warmup)+'">'+
    '<span><strong>Разминка · '+clock(d.warmup)+'</strong><small>По '+(d.warmup/4)+' с · шаг, круги плечами, наклоны и приседания</small></span>'+
    '<span class="play">'+icon('M8 5v14l11-7z')+'</span></button>';
}
function warmScreen(){
  active.innerHTML='<section class="warming"><div class="topline"><span id="warm-progress"></span><span id="countdown"></span></div>'+
    '<div class="rail">'+warmMoves.map(()=>'<b></b>').join('')+'</div>'+
    '<h1 id="warm-name"></h1><p id="warm-tip" class="tip"></p><div id="warm-clock"></div>'+
    '<div class="next">Дальше<strong id="warm-next"></strong></div><button class="minor" data-act="dismiss">Перейти к основной части</button></section>';
  timing();
}
function timing() {
  if(club?.tick())return;
  const timer=$('countdown');if(!timer)return;
  const remaining=left(d.timer?.until||d.restUntil);
  if(d.timer?.kind==='warm'){
    if(!remaining){draw();return}
    const {index,seconds}=warmPhase(d.warmup,remaining);
    $('countdown').textContent='Осталось '+clock(remaining);
    $('warm-clock').textContent=clock(seconds);
    if($('warm-name').textContent!==warmMoves[index][0]){
      $('warm-progress').textContent='Разминка · '+(index+1)+' из 4';
      $('warm-name').textContent=warmMoves[index][0];$('warm-tip').textContent=warmMoves[index][1];
      $('warm-next').textContent=warmMoves[index+1]?.[0]||exercises[d.steps[0].id].name;
      active.querySelectorAll('.rail b').forEach((b,i)=>b.className=i<index?'done':i===index?'current':'');
    }
    return;
  }
  if(!remaining){
    if(d.timer?.kind==='work')timer.textContent='Время вышло';
    else {timer.closest('.ticker')?.remove();fitPhone();return}
    return;
  }
  timer.textContent=(d.timer?.kind==='work'?'Осталось ':'Отдых ')+clock(remaining);
}
let viewKey='';
function draw(){
  const key=[d.day,d.sets.length,d.steps[d.sets.length]?.id,d.timer?.kind].join('/');
  active.classList.toggle('enter',key!==viewKey);
  viewKey=key;
  if(state()==='transfer'){
    $('date').textContent=format(day);
    $('notice').textContent='Для переноса дневника подключитесь к интернету.';
    active.innerHTML='<button class="primary" data-act="retry">Повторить</button>';
    $('plan').innerHTML='';
    return;
  }
  if(club?.draw())return;
  const pos=d.sets.length,step=d.steps[pos],finished=!step;
  const old=Number($('minutes').textContent);
  $('date').textContent=format(day);
  $('minutes').textContent=d.minutes;
  if(old!==d.minutes){
    $('fog').textContent=old;
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches)$('fog').animate([{opacity:.58},{opacity:0}],{duration:380});
  }
  $('slider').classList.toggle('back',old>d.minutes);
  $('slider').style.setProperty('--pos',durations.indexOf(d.minutes));
  for(const btn of times.querySelectorAll('button')){
    btn.setAttribute('aria-pressed',String(+btn.value===d.minutes));btn.disabled=+btn.value*3/5<pos;
  }
  $('notice').textContent=finished?'':intro();
  if(d.timer?.kind==='warm'&&!left(d.timer.until)){commit({...d,timer:null,warmed:true});explainOnce();return}
  if(d.timer?.kind==='warm'){warmScreen()}else if(finished){
    const count=completed(d).length;
    active.innerHTML='<div class="end"><div class="seal">'+check+'</div><h1>'+(count?(count===pos?'На сегодня всё':'Подходы сохранены'):'Занятие пропущено')+'</h1><p>'+(count?count+' '+noun(count,'подход','подхода','подходов')+' в дневнике. Можно отдохнуть.':'Сегодня без нагрузки. Пропуски не влияют на прогресс.')+'</p><button class="minor" data-act="undo">Отменить последнюю отметку</button></div>';
  }else{
    const x=exercises[step.id],n=d.draft??step.target;
    const next=d.steps[pos+1];
    let prior='';
    if(step.prev){
      prior=step.fromSheet&&step.id==='loadedLunge'
        ?'<span class="both-legs">В таблице '+2*step.prev+' за обе ноги</span>'
        :'<span>'+(step.fromSheet?'· В таблице ':'· В прошлый раз ')+reps(step.prev,x)+'</span>';
    }
    const progress=d.steps.map((s,i)=>'<b class="'+(d.sets[i]?.skip?'skipped':i<pos?'done':i===pos?'current':'')+'"></b>').join('');
    active.innerHTML=`
      ${!pos&&!d.warmed?warmPanel():''}
      <div class="topline"><span>${d.recovery?'Восстановление':x.timed?'Лёгкая часть':pos?'Подход':'Основная часть'} ${pos?'':'· '}${pos+1} из ${d.steps.length}</span>
      ${pos?'<button data-act="undo" class="undo">'+icon('M9 5 3 11l6 6M4 11h10a6 6 0 0 1 6 6v1')+'Отменить</button>':'<button data-act="tips" class="undo">Техника</button>'}</div>
      <div class="rail">${progress}</div>
      ${left(d.restUntil)||d.timer?'<button class="ticker" data-act="dismiss"><span id="countdown"></span> <small>Убрать</small></button>':''}
      <div class="headline"><h1>${x.name}</h1><button class="round" data-act="more" aria-label="Варианты и пропуск">${icon('M4 12h.1M12 12h.1M20 12h.1')}</button></div>
      <div class="load">${x.load} ${prior}</div>

      <div class="stepper"><button class="round" data-act="minus" aria-label="Уменьшить">${icon('M5 12h14')}</button>
      <label><input id="amount" aria-label="${x.timed?'Секунды':'Повторения'}" type="text" inputmode="numeric" maxlength="2" pattern="[0-9]*" value="${n}"><span id="unit">${x.timed?noun(n,'секунда','секунды','секунд'):x.side?'на сторону':noun(n,'повтор','повтора','повторов')}</span></label>
      <button class="round" data-act="plus" aria-label="Увеличить">${icon('M5 12h14M12 5v14')}</button></div>

      <div class="actions">${x.timed?'<button class="secondary" data-act="time">Таймер</button>':''}<button class="primary" data-act="done">${check} Готово</button></div>
      <div class="after">${!x.timed?'<button data-act="hard">На пределе</button>':''}${pos?'<button data-act="tips">Техника</button>':''}</div>
      ${next?'<button class="next" data-act="show-plan">Дальше <strong>'+exercises[next.id].name+'</strong>'+icon('M9 5l7 7-7 7')+'</button>':''}`;
    $('amount').onfocus=e=>e.target.select();
    $('amount').oninput=e=>{
      const f=e.target;f.value=f.value.replace(/\D/g,'').slice(0,2);
      if(+f.value>0)number(+f.value);
    };
    $('amount').onblur=e=>{if(!+e.target.value)e.target.value=d.draft??step.target};
    $('amount').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
    timing();
  }
  $('plan').innerHTML='<details'+(finished?' open':'')+'><summary>Вся тренировка <span>'+completed(d).length+' из '+d.steps.length+'</span></summary>'+
    '<p>Разминка '+clock(d.warmup)+' · '+warmList()+'.</p>'+
    d.steps.map((s,i)=>{const a=d.sets[i],x=exercises[s.id];return '<div class="line '+(pos===i?'on':'')+'"><span>'+(a?(a.skip?'Пропуск':check):String(i+1))+'</span><div>'+x.name+'<small>'+weightLabel(a?.kg?a:s)+'</small></div><strong>'+(a?.skip?'':reps(a?.n??s.target,x))+'</strong></div>'}).join('')+
    '</details><button data-act="journal" class="historylink">Дневник тренировок</button>';
  tuneScreen();status();
}
function number(n) {
  if(rollover())return;
  n=Math.min(d.steps[d.sets.length]?.id==='loadedLunge'?49:99,Math.max(1,n));
  const x=exercises[d.steps[d.sets.length].id];
  $('amount').value=n;$('unit').textContent=x.timed? noun(n,'секунда','секунды','секунд'):x.side?'на сторону':noun(n,'повтор','повтора','повторов');
  commit({...d,draft:n},null,false);
}
function status(){
  if(state()!=='transfer'&&active.querySelector('[data-act="retry"]')){refresh();return}
  const labels={local:'Этот дневник открыт на Вашем устройстве',pending:'Сохранено на устройстве',saved:'Копия синхронизирована',offline:'Сохранено на устройстве. Синхронизируем при подключении.',memory:'Нет места для записи. Оставьте окно открытым до синхронизации.'};
  labels.transfer='Ждём подключения для переноса дневника.';
  if($('sync'))$('sync').textContent=labels[state()];
  if(state()==='memory')$('notice').textContent=labels.memory;else if($('notice').textContent===labels.memory)$('notice').textContent=d.steps[d.sets.length]?intro():'';
}
function journal(){
  const gymHistory=club?.history()||'';
  const rows=Object.values(book.days).filter(v=>v.sets.length).sort((a,b)=>b.day.localeCompare(a.day));
  open('Дневник','<div class="theme-row">Тема оформления'+$('theme-control').innerHTML+'</div><div class="theme-row">Подсказки<button id="toggleHints"></button></div><button data-act="show-plan" class="secondary wide">Вся тренировка</button><p id="sync"></p>'+gymHistory+(rows.length?rows.map(v=>'<details><summary>'+format(v.day,{day:'numeric',month:'long',year:'numeric'})+'<span>'+completed(v).length+' из '+v.steps.length+'</span></summary>'+
    totalLabel(v)+v.sets.map(s=>'<div class="line history"><div>'+exercises[s.id].name+'<small>'+weightLabel(s)+(s.hard?' · Тяжёлый подход':'')+'</small></div><strong>'+(s.skip?'Пропуск':reps(s.n,exercises[s.id]))+'</strong></div>').join('')+'</details>').join(''):gymHistory?'':'<p>Первый подход появится здесь сразу после отметки.</p>')+
    '<div class="menuitems">'+(table.enabled?'<button data-act="sheet-link">Google Таблицы<small id="sheet-summary"></small></button>':'')+'<button data-act="backup">Сохранить ссылку на дневник</button><button data-act="help">О программе и установке</button></div><p class="release">Тренировка · Версия '+document.documentElement.dataset.release+'</p>');
  switchReminders();$('theme').onclick=switchTheme;sheetStatus();
  $('theme').setAttribute('aria-pressed',String(theme==='dark'));status();
}
const sheetLabels={
 off:'Подключить личный дневник',waiting:'Ждём подключения',syncing:'Сверяем подходы…',saved:'Подходы синхронизированы',
 offline:'Пока нет связи. Повторим автоматически.',denied:'Связь отключена. Запросите новый код.',
 source:'В таблице уже есть другой дневник. Откройте прежний по личной ссылке.',
 schema:'Проверьте служебный лист в таблице. Данные сохранены.',
 invalid:'Не удалось проверить один из подходов. Записи на месте.',
 storage:'Недостаточно места на устройстве. Записи не переданы.',
 conflict:'В таблице другая версия дня. Обе записи сохранены.'
};
function sheetStatus(){
 for(const id of ['sheet-summary','sheet-status']){
   const node=$(id);
   if(node)node.textContent=sheetLabels[table.status()]||'Ожидаем ответа';
 }
 if($('sheet-retry'))$('sheet-retry').disabled=table.status()==='syncing';
 if($('sheet-remove'))$('sheet-remove').disabled=table.status()==='syncing';
}
function linking(){
  if(!table.enabled)return;
  if(table.paired()){
    open('Google Таблицы','<p id="sheet-status" role="status"></p><p>Подтверждённые подходы учитываются в следующем плане. Начатые тренировки и отметки серии не меняются.</p>'+
      '<button class="primary wide" id="sheet-retry" data-act="sheet-retry">Сверить сейчас</button><button class="minor wide" id="sheet-remove" data-act="sheet-remove">Отключить</button>');
    sheetStatus();return;
  }
  open('Google Таблицы','<p>В своей таблице выберите «Мацеста», затем «Подключить телефон».</p>'+
    '<label class="pairlabel" for="pair-code">Одноразовый код</label><input id="pair-code" inputmode="text" autocomplete="off" spellcheck="false" autocapitalize="characters" placeholder="0000 0000 0000" maxlength="14">'+
    '<p class="pairinfo">В таблицу попадут подходы из этого дневника только по совпадающим упражнениям.</p>'+
    '<button class="primary wide" id="pair-submit" data-act="sheet-pair" disabled>Подключить</button><p id="pair-error" role="status"></p>');
  const input=$('pair-code'),submit=$('pair-submit');
  input.oninput=()=>{
    const code=input.value.toUpperCase().replace(/[^0-9A-F]/g,'').slice(0,12);
    input.value=code.match(/.{1,4}/g)?.join(' ')||'';
    submit.disabled=code.length!==12;
    $('pair-error').textContent='';
  };
  input.onkeydown=e=>{if(e.key==='Enter'&&!submit.disabled)submit.click()};
}
async function sheetAction(act,b){
  if(!table.enabled)return;
  if(act==='sheet-link'){linking();return}
  if(act==='sheet-retry'){await table.sync();if(dlg.open&&$('sheet-status')&&!table.paired())linking();return}
  if(act==='sheet-remove'){
    open('Отключить связь?','<p>Подходы сохранятся в обоих дневниках. Новые результаты перестанут передаваться.</p><button data-act="sheet-unpair" class="primary wide">Отключить</button><button data-act="sheet-link" class="minor wide">Отмена</button><p id="pair-error" role="status"></p>');
    return;
  }
  if(!['sheet-pair','sheet-unpair'].includes(act))return;
  const field=$('pair-code'),caption=b.textContent;
  b.disabled=true;b.textContent=act==='sheet-pair'?'Подключаем…':'Отключаем…';
  if(field)field.disabled=true;
  try{
    if(act==='sheet-pair')await table.pair(field.value.replaceAll(' ',''));
    else await table.revoke();
    if(dlg.open&&b.isConnected){if(act==='sheet-pair')linking();else journal()}
  }catch(e){
    if(!b.isConnected)return;
    const labels={code:'Проверьте код.',denied:'Код не подошёл или истёк. Получите новый в таблице.',busy:'Дождитесь окончания обмена.',source:sheetLabels.source,storage:sheetLabels.storage};
    $('pair-error').textContent=labels[e.message]||'Нет ответа. Проверьте подключение и повторите.';
    b.disabled=false;b.textContent=caption;
    if(field){field.disabled=false;if(e.message==='denied'){field.value='';b.disabled=true;}}
  }
}
function transfer(){
  open('Личная ссылка','<p>Сохраните её в защищённом месте. Откройте на другом устройстве, чтобы восстановить свой дневник. У кого есть ссылка, тот может читать и менять Ваши записи.</p><p>Для другого человека используйте обычный адрес сайта без личной ссылки.</p><button class="primary" data-act="copy">Скопировать ссылку</button><p id="sync"></p>');status();
}
function more(){
  const x=exercises[d.steps[d.sets.length].id];
  open('Заменить','<p>Выбирайте вариант, который уже умеете выполнять. Для каждого варианта ведём отдельный счёт.</p><div class="menuitems">'+
    alternatives(x.id,profile==='lime').map(m=>'<button data-id="'+m.id+'" data-act="swap">'+m.name+'<small>'+(bar(m.id)?'Штанга · от 10 до 60 кг':m.load)+'</small></button>').join('')+
    '<button data-act="skip">Пропустить этот подход</button></div>');
}
function help(){
  if(club?.isGym()){
    open('Лазурная','<p>Кнопка «День» открывает 10 дней суперкомпенсации. Время над ней пересчитывается после каждого подхода.</p><p>Для гантелей введите вес одной штуки по маркировке. Для штанги указан полный вес с грифом 20 кг. Если гриф другой, проверьте сборку перед началом.</p><p>Полоса вверху показывает дни подряд с полностью выполненной тренировкой в приложении. Упражнения с пропусками не закрывают день. В таблице действует отдельный зачёт серии.</p>');return;
  }
  open('Мацеста','<p>Выберите время. Начните с лёгкой разминки. После подхода укажите фактическое число повторов. Если могли бы сделать ещё два или больше, нажмите «Готово». Если остался один чистый повтор или ни одного, нажмите «На пределе». Обе кнопки сохраняют подход. Во втором случае следующая цель станет легче. Отдых начнётся сам. Время занятия приблизительное.</p><p>Новый день начинается в 04:00 по Москве. После силовой тренировки два дня отводятся на лёгкое движение. Пропущенные дни отрабатывать не нужно.</p><p>Сначала знакомимся с упражнением. Если два раза подряд справились с запасом, предложим ещё один повтор. После паузы возвращаемся постепенно.</p><h3>Штанга и гантели</h3><p>В меню «…» у тяги выберите штангу. Нажмите на вес, чтобы изменить его и увидеть блины на каждую сторону. Вес включает гриф 10 кг. Выбирайте знакомую нагрузку. В дневнике считаем только фактически записанный вес снарядов за все повторы, без веса тела. Тяга гантели считается за обе руки.</p><p>Силовая часть дополняет прогулки и другую аэробную нагрузку. При боли, дурноте или необычной одышке остановитесь. Если есть ограничения по здоровью, согласуйте нагрузку с врачом.</p><h3>На экран телефона</h3><p>В Safari откройте «Поделиться», затем «На экран Домой». В Chrome на Android выберите «Установить приложение» или «Добавить на главный экран». Лучше добавить ярлык до первой тренировки.</p><p>После первой записи сохраните личную ссылку из дневника для переноса или восстановления. На этом устройстве записи доступны без пароля. Без сети копия обновится после подключения.</p>');
}
function handle(act,b){
  if(state()!=='transfer'&&club?.handle(act,b))return;
  if(act.startsWith('sheet-')){sheetAction(act,b).catch(()=>say('Связь с таблицей временно недоступна'));return}
    if(act==='bar'){barSheet();return}
    if(act==='show-plan'){planSheet();return}
    if(act==='heavier'||act==='lighter'){
      if(rollover())return;
      const s=d.steps[d.sets.length];
      if(!s||!bar(s.id))return;
      commit(setWeight(d,(s.kg??10)+(act==='heavier'?5:-5)));
      barSheet();return;
    }
  if(act==='retry'){b.disabled=true;b.textContent='Открываем…';sync().finally(()=>{b.disabled=false;b.textContent='Повторить'});return}
  if(act==='close'){if(pendingKey())history.replaceState(null,'',launchPath());dlg.close();return}
  if(act==='journal'){journal();return}
  if(act==='backup'){transfer();return}
  if(act==='copy'){
    Promise.resolve().then(async()=>{if(state()!=='saved')await sync();if(state()!=='saved'||!Object.keys(book.days).length&&!Object.keys(book.gym||{}).length){$('sync').textContent='Сначала сохраните подход при наличии сети.';return}await navigator.clipboard.writeText(restoreLink());dlg.close();say('Личная ссылка скопирована')}).catch(()=>{
      const f=document.createElement('input');f.readOnly=true;f.value=restoreLink();dlg.append(f);f.select();
    });return;
  }
  if(act==='help'){help();return}
  if(act==='restore'){
    b.disabled=true;restore(pendingKey()).then(()=>{history.replaceState(null,'',launchPath());dlg.close();say('Дневник открыт')}).catch(e=>{b.disabled=false;$('error').textContent=e.message});return;
  }
  if(rollover())return;
  if(act==='undo'){
    commit(undo(d));say('Последняя отметка отменена');return
  }
  const s=d.steps[d.sets.length];if(!s)return;
  const x=exercises[s.id],n=d.draft??s.target;
  if(act==='plus'||act==='minus'){
    number(n+(act==='plus'?1:-1));
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches)$('amount').animate([{transform:'scale(.95)',opacity:.7},{transform:'scale(1)',opacity:1}],{duration:190});
    return;
  }
  if(act==='more'){more();return}
  if(act==='swap'){
    const next=swap(d,allDays(),b.dataset.id,profile==='lime');
    commit(next,x.timed?null:{...book.choices,[x.group]:b.dataset.id});dlg.close();return
  }
  if(act==='warm'||act==='time'){
    const warm=act==='warm';
    commit({...d,restUntil:0,timer:{kind:warm?'warm':'work',until:Date.now()+1000*(warm?d.warmup:n)}});return
  }
  if(act==='dismiss'){const doneWarm=d.timer?.kind==='warm';commit({...d,warmed:d.warmed||d.timer?.kind==='warm',timer:null,restUntil:0});if(doneWarm)explainOnce();return}
  if(act==='tips'){
    open(x.name,'<p>'+x.tip+'</p><p>'+(x.timed?'Не ускоряйтесь, сохраняйте ровное дыхание.':'Остановитесь до потери техники. На первом подходе оставьте пару чистых повторов в запасе. Если получился только один в запасе или совсем не осталось сил, выберите «На пределе». Проверять максимум не нужно. Если нужна пауза дольше трёх секунд, закончите подход и запишите чистые повторы. Это правило учёта, отдыхать между подходами можно дольше.')+'</p><p>При боли, головокружении или непривычной одышке остановитесь.</p><button class="secondary wide" data-act="more">Другой вариант</button>');return;
  }
  if(['done','hard','skip'].includes(act)){
    if(Date.now()<locked)return;
    locked=Date.now()+650;
    commit(record(d,n,{hard:act==='hard',skip:act==='skip'}));dlg.close();
    clearNote();
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  try{handle(b.dataset.act,b)}catch(err){say(err.message)}
});
for(const n of durations){
  const btn=document.createElement('button');btn.value=n;btn.textContent=n;btn.setAttribute('aria-label',n+' минут');
  btn.onclick=()=>{if(rollover()||d.minutes===n)return;try{commit(adjust(d,allDays(),n,book.choices),null,true,table.paired()&&!d.sets.length&&d.draft==null&&!d.warmed&&!d.timer&&(!book.days[day]||d.durationOnly))}catch(err){say(err.message)}};
  times.append(btn);
}
$('menu').onclick=journal;
window.addEventListener('journalchange',()=>{refresh();queueTable()});
window.addEventListener('online',()=>queueTable(0));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)queueTable()});
window.addEventListener('journalstatus',status);
window.addEventListener('pageshow',rollover);document.addEventListener('visibilitychange',()=>{if(!document.hidden)rollover()});
function incoming(){
  if(!pendingKey()){if(location.hash.startsWith('#journal='))history.replaceState(null,'',launchPath());return;}
  open('Открыть дневник?','<p>Личная ссылка подключит другой дневник. Записи не смешаются. Сохраните ссылку на прежний дневник, если хотите к нему вернуться.</p><button class="primary" data-act="restore">Открыть по ссылке</button><p id="error"></p>');
}
let reminders=preference('hints')!=='off',noticeTimer;
const hints=['Считайте только повторы с хорошей техникой.','«На пределе» выбирайте, если в запасе 0 или 1 повтор.','Нажмите «Техника», чтобы вспомнить движение.'];
function flash(i){
 if(!reminders)return;
 clearTimeout(noticeTimer);
 const hero=document.querySelector('.hero');$('helpflash').textContent=hints[i];hero.classList.add('show-note');
 noticeTimer=setTimeout(clearNote,3200);
}
function clearNote(){clearTimeout(noticeTimer);document.querySelector('.hero').classList.remove('show-note');$('helpflash').textContent=''}
function explainOnce(){
 const prior=Object.values(book.days).filter(v=>v.day<day&&completed(v).length).length;
 if(!reminders||prior>=3||preference('lastHint')===day)return;
 preference('lastHint',day);flash(prior)
}
function switchReminders(){
 const b=$('toggleHints');b.setAttribute('aria-pressed',String(reminders));b.textContent=reminders?'Вкл.':'Выкл.';
 b.onclick=()=>{reminders=!reminders;preference('hints',reminders?'on':'off');if(!reminders)clearNote();switchReminders()}
}
function planSheet(){
 const det=$('plan').querySelector('details');
 open('Вся тренировка',Array.from(det.children).slice(1).map(x=>x.outerHTML).join(''))
}
function weightLabel(s){
  if(!bar(s.id))return exercises[s.id].load;
  return s.kg?s.kg+' кг':exercises[s.id].load;
}
function totalLabel(day){
  const total=volume(day.sets);
  return total?'<p class="volume">Снаряды · '+total.toLocaleString('ru-RU')+' кг</p>':'';
}
function barDrawing(per){
  const discs=per.map((v,i)=>{
    const h=v===10?79:v===5?60:42, y=48-h/2, x=261+i*9;
    const col=v===10?'var(--time)':v===5?'var(--medium-disc)':'var(--fire)';
    return '<g class="plate"><rect x="'+x+'" y="'+y+'" width="8.5" height="'+h+'" rx="2.4" fill="'+col+'"/><rect x="'+x+'" y="'+y+'" width="8.5" height="'+h+'" rx="2.4" fill="url(#edge)"/><rect x="'+(x+1.3)+'" y="'+(y+3)+'" width="1" height="'+(h-6)+'" rx=".5" fill="#ffffff54"/></g>';
  }).join('');
  const end='<rect x="255" y="43" width="58" height="10" rx="2" fill="url(#steel)"/><rect x="254" y="37" width="6" height="22" rx="1.5" fill="url(#steel)"/><rect x="310" y="43" width="2" height="10" rx=".7" fill="#51616c"/>'+discs;
  return '<svg class="barDrawing" viewBox="0 0 320 96" role="img" aria-label="Гриф с одинаковой сборкой с обеих сторон"><defs>'+
    '<linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#536371"/><stop offset=".29" stop-color="#e1e7eb"/><stop offset=".48" stop-color="#aebbc5"/><stop offset="1" stop-color="#4b5965"/></linearGradient>'+
    '<linearGradient id="edge" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#0c1224" stop-opacity=".22"/><stop offset=".26" stop-color="white" stop-opacity=".14"/><stop offset=".6" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#111416" stop-opacity=".34"/></linearGradient>'+
    '<pattern id="knurl" width="2.5" height="5" patternUnits="userSpaceOnUse"><path d="M0 0L2.5 5M2.5 0L0 5" stroke="#334554" stroke-width=".45" opacity=".54"/></pattern></defs>'+
    '<rect x="62" y="45.5" width="196" height="5" rx="1" fill="url(#steel)"/><path fill="url(#knurl)" d="M75 45.5h52v5H75zM193 45.5h52v5h-52z"/>'+
    '<g>'+end+'</g><g transform="translate(320 0) scale(-1 1)">'+end+'</g></svg>';
}
function barSheet(){
  const step=d.steps[d.sets.length];
  if(!step||!bar(step.id)){dlg.close();return}
  const kg=step.kg??10, per=plates(kg);
  const grouped=[...new Set(per)].map(v=>{
    const n=per.filter(y=>y===v).length;
    return '<b class="kg'+v*2+'">'+(n>1?n+' × ':'')+String(v).replace('.',',')+' кг</b>';
  }).join('');
  open('Сборка штанги','<div class="weight-choice"><button data-act="lighter" aria-label="Уменьшить вес" '+(kg===10?'disabled':'')+'>−</button><strong aria-live="polite">'+kg+' кг</strong><button data-act="heavier" aria-label="Увеличить вес" '+(kg===60?'disabled':'')+'>+</button></div>'+
    barDrawing(per)+'<div class="perSide">Гриф <strong>10 кг</strong></div><div class="perSide">'+(per.length?'На каждую сторону':'Без блинов')+'<div class="discs">'+grouped+'</div></div>'+
    '<p class="barinfo">Общий вес с грифом. Шаг 5 кг.</p><button class="primary" data-act="close">Готово</button>');
}
function tuneScreen(){
  const h=active.querySelector('h1');
  if(h)h.classList.toggle('long',h.textContent.length>16||h.textContent.includes('Румынская'));
  const step=d.steps[d.sets.length],load=active.querySelector('.load');
  if(load&&bar(step.id)){
    const prev=step.prev?' <span>'+(step.fromSheet?'Таблица ':'Было ')+(step.prevKg?step.prevKg+' кг × ':'')+step.prev+'</span>':'';
    load.innerHTML='<button class="barload" data-act="bar">'+(step.kg??10)+' кг <span>Сборка</span>'+icon('M9 5l7 7-7 7')+'</button>'+prev;
  }
  fitPhone();
}
function fitPhone(){
 const app=$('app'),area=$('active');
 const overflow=()=>area.scrollHeight>area.clientHeight+1||Array.from(area.children).some(el=>el.getBoundingClientRect().bottom>area.getBoundingClientRect().bottom+1);
 app.classList.remove('fit1','fit2','fit3');
 app.style.removeProperty('--room');
 const counter=area.querySelector('.stepper');
 if(!counter)return;
 for(const name of ['fit1','fit2','fit3'])if(overflow())app.classList.add(name);
 // Redistribute the available height after measuring actual line breaks and safe areas.
 const spare=counter.clientHeight-counter.querySelector('label').offsetHeight-20;
 if(spare<=12||innerWidth>=950)return;
 let room=Math.min(1.52,spare/185);
 for(let i=0;i<4;i++){
   app.style.setProperty('--room',room.toFixed(3)+'px');
   if(!overflow()&&counter.clientHeight>=counter.querySelector('label').offsetHeight+18)return;
   room*=.60;
 }
 app.style.removeProperty('--room');
}
window.addEventListener('resize',fitPhone);
document.fonts.ready.then(fitPhone);

refresh();incoming();sync();queueTable(0);
window.addEventListener('hashchange',incoming);
setInterval(()=>{if(!document.hidden){rollover();timing()}},1000);
setInterval(()=>{if(!document.hidden){if(state()==='offline')sync();if(table.status()==='offline')queueTable(0)}},45000);
if('serviceWorker'in navigator){
  const sw=navigator.serviceWorker;
  const release=document.documentElement.dataset.release;
  let registration,stale=false,lastCheck=0;
  function checkVersion(){
    const controller=sw.controller;
    if(!controller)return;
    controller.postMessage({type:'app-version'});
  }
  sw.addEventListener('message',e=>{
    if(e.source!==sw.controller||e.data?.type!=='app-version')return;
    stale=Number(e.data.version)>Number(release);
    if(stale&&document.visibilityState==='visible'&&!dlg.open&&state()!=='memory'&&
      !d?.timer&&document.activeElement!==$('amount')&&performance.now()<15000)location.reload();
  });
  sw.addEventListener('controllerchange',checkVersion);
  function resume(){
    if(document.visibilityState!=='visible'||!navigator.onLine)return;
    if(stale&&!dlg.open&&state()!=='memory'&&!d?.timer&&document.activeElement!==$('amount')){
      location.reload();return;
    }
    if(registration&&Date.now()-lastCheck>60000){
      lastCheck=Date.now();registration.update().catch(()=>{});
    }
  }
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('pageshow',resume);
  window.addEventListener('online',resume);
  sw.register("/sw.js",{updateViaCache:'none'}).then(reg=>{
    registration=reg;checkVersion();
    if(reg.active&&!reg.installing)resume();
  }).catch(()=>{});
}
