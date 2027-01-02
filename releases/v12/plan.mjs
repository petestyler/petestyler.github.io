export const durations = [5,10,15,20,25,30];
export const exercises = {};
function movement(id, group, name, load, tip, base, max, options={}) {
  exercises[id] = {id,group,name,load,tip,base,max,...options};
}
movement('stand','legs','Приседания до скамьи','Без веса','Поставьте устойчивую скамью позади себя. Приседайте до лёгкого касания сиденья и вставайте без раскачки.',8,15);
movement('squat','legs','Приседания','Без веса','Не отрывайте пятки от пола. Вставайте на выдохе.',12,20);
movement('goblet','legs','Приседания с гантелью','Одна гантель 7 кг','Держите гантель у груди двумя руками. Опускайтесь плавно, колени направлены к носкам.',6,15);
movement('wall','push','Отжимания от стены','Без веса','Ладони чуть шире плеч. Держите тело прямо, плавно приблизьте грудь к стене. Выдох на жиме.',8,15);
movement('bench','push','Отжимания от скамьи','Без веса','Только на устойчивой горизонтальной скамье у стены. Корпус прямой, локти чуть ближе к туловищу.',6,15);
movement('push','push','Отжимания от пола','Без веса','Держите тело прямо. Опуститесь до комфортной глубины. Разгибайте руки на выдохе.',8,20);
movement('press','push','Жим гантелей лёжа','Две гантели по 7 кг','Лёжа на полу, согните колени. Локти чуть ближе к телу. Мягко коснитесь плечами пола, выжмите вверх.',6,15);
movement('row','pull','Тяга гантели','7 кг на каждую руку','Обопритесь свободной рукой о неподвижную скамью. Тяните локоть к тазу без поворота корпуса. Повторите другой рукой.',10,18,{side:true});
movement('w','pull','Сведение лопаток','Без веса','Стоя, согните локти под прямым углом. Мягко отведите их назад, сблизьте лопатки на две секунды, расслабьте плечи.',8,15);
movement('pull','pull','Подтягивания','Турник','Только на надёжном турнике, если уже умеете. Вверх без раскачки, плавно вниз. Не тянитесь подбородком.',2,10,{advanced:true});
movement('lunge','legs','Выпады назад','Без веса','Шагните назад, согните обе ноги и вернитесь в стойку. Чередуйте ноги. Считайте повторы на каждую сторону.',6,12,{side:true});
movement('rdl','hips','Румынская тяга с гантелями','Две гантели по 7 кг','Слегка согните колени. Отведите таз назад, опуская гантели вдоль ног. Сохраняйте спину ровной. Выпрямитесь.',8,15);
movement('crunch','core','Скручивания','Лёжа на спине','Согните ноги, стопы на полу. На выдохе поднимите лопатки, плавно опуститесь. Не тяните голову руками.',10,18);
movement('hinge','hips','Наклоны стоя','Без веса','Слегка согните колени и отведите таз назад. Спина ровная. Вернитесь, напрягая ягодицы.',8,15);
movement('bridge','hips','Ягодичный мост','Без веса','Лёжа на спине, согните колени. Поднимите таз до линии бёдер и корпуса. Не прогибайте поясницу.',8,15);
movement('deadlift','hips','Румынская тяга','Гриф 10 кг','Только со знакомой техникой. Отведите таз назад, ведите гриф вдоль ног до лёгкого натяжения задней поверхности бедра.',6,12,{advanced:true});
movement('barrow','pull','Тяга штанги в наклоне','Гриф 10 кг','Только со знакомой техникой. Слегка согните колени, отведите таз назад. Подтяните гриф к поясу, сохраняя спину ровной.',6,12,{advanced:true});
movement('bird','core','Рука и нога','На четвереньках','Вытяните разноимённые руку и ногу. Не разворачивайте таз. Плавно вернитесь и смените сторону.',5,10,{side:true});
movement('heel','core','Касание пяткой','Лёжа на спине','Согните ноги, поднимайте по одной. Легко касайтесь пяткой пола, чередуя стороны. Поясница не прогибается.',5,10,{side:true});
movement('wheel','core','Прокат с колен','Ролик для пресса','Только с освоенной техникой. Выкатитесь совсем немного, удерживая поясницу. Вернитесь без рывка.',3,10,{advanced:true});
movement('calf','calves','Подъём на носки','С опорой','Придерживайтесь за стену. Плавно поднимите пятки, ненадолго задержитесь и медленно опуститесь.',10,18);
movement('march','light','Шаг на месте','В спокойном темпе','Шагайте свободно и дышите ровно. Темп должен позволять говорить без одышки.',45,60,{timed:true});
movement('shoulder','light','Круги плечами','Мягкая разминка','Встаньте удобно. Сделайте небольшие круги плечами назад, затем вперёд. Не поднимайте руки через боль.',30,60,{timed:true});
movement('balance','light','Перенос веса','У стены','Держась за устойчивую опору, плавно переносите вес с ноги на ногу. Обе стопы на полу.',40,60,{timed:true});
movement('ankle','light','Перекаты стоп','С опорой','Придерживайтесь за стену. Медленно перекатывайтесь с пяток на носки в удобной амплитуде.',30,60,{timed:true});
movement('side','light','Приставной шаг','В спокойном темпе','Освободите место. Шагните в сторону и приставьте вторую ногу. Вернитесь обратно, не торопитесь.',45,60,{timed:true});
movement('reach','light','Потягивания','Без усилий','Вытяните руки вперёд на комфортной высоте и мягко потянитесь. Опустите руки, повторите.',30,60,{timed:true});

// Это самостоятельные варианты из таблицы. Прежние движения и единицы не меняются.
const pair='Две гантели по 7 кг';
movement('splitSquat','legs','Болгарские приседания','Без веса','Поставьте заднюю ногу на устойчивую скамью. Опускайтесь плавно, сохраняя опору на передней стопе. Повторите другой ногой.',8,15,{sheet:true,side:true,advanced:true});
movement('loadedLunge','legs','Выпады с гантелями',pair,'Сделайте шаг назад и вернитесь в стойку. Чередуйте ноги. Укажите повторы на одну ногу, в таблицу уйдёт сумма за обе.',6,12,{sheet:true,side:true,advanced:true});
movement('singleCalf','calves','Подъём на один носок','С опорой','Держитесь за опору. Поднимитесь на носок одной ноги и плавно опуститесь. Повторите другой ногой.',12,20,{sheet:true,side:true});
movement('heelTouch','core','Касания пятками','Всего за обе стороны','Лёжа на спине, согните ноги. По очереди касайтесь пола пяткой. Одно касание считается одним повтором.',8,15,{sheet:true});
movement('inclinePress','push','Жим на наклонной',pair,'Зафиксируйте наклон скамьи. Поставьте стопы на пол. Поднимите гантели над грудью и плавно опустите их по бокам.',8,15,{sheet:true,advanced:true});
movement('arnoldPress','push','Жим Арнольда',pair,'Сядьте с опорой на спинку. Начните с ладонями к себе. Плавно разворачивайте их вперёд при жиме вверх и вернитесь обратно.',6,12,{sheet:true,advanced:true});
movement('closePress','push','Жим узким хватом',pair,'Лёжа на горизонтальной скамье, держите гантели рядом, ладонями друг к другу. Ведите локти ближе к корпусу.',8,15,{sheet:true,advanced:true});
movement('barCurl','pull','Сгибания со штангой','Гриф 10 кг','Оставьте локти у корпуса. Поднимайте гриф без раскачивания и опускайте подконтрольно.',8,12,{sheet:true});
movement('hammerCurl','pull','Молотковые сгибания',pair,'Ладони направлены друг к другу. Сгибайте обе руки одновременно, не выводя локти вперёд.',8,15,{sheet:true});

// The inventory is shared by both diaries. Each list describes one side.
export function plates(kg){
  if(!Number.isInteger(kg)||kg<10||kg>60||kg%5)throw Error('Штанга от 10 до 60 кг с шагом 5 кг');
  let need=(kg-10)/2;
  const side=[];
  for(const v of [10,5,5,2.5,2.5])if(need>=v){side.push(v);need-=v}
  return side;
}
export const bar=id=>id==='deadlift'||id==='barrow'||id==='barCurl';
export function setWeight(d,kg){
  plates(kg);
  const pos=d.sets.length,step=d.steps[pos];
  if(!step||!bar(step.id))throw Error('Выберите упражнение со штангой');
  return {...d,steps:d.steps.map((s,i)=>i>=pos&&s.id===step.id?{...s,kg}:s)};
}
export function volume(sets){
  let kg=0;
  for(const s of sets){
    if(s.skip||!s.n)continue;
    if(bar(s.id)&&s.kg)kg+=s.n*s.kg;
    else if(s.id==='loadedLunge')kg+=s.n*28;
    else if(['row','press','rdl','inclinePress','arnoldPress','closePress','hammerCurl'].includes(s.id))kg+=s.n*14;
    else if(s.id==='goblet')kg+=s.n*7;
  }
  return kg;
}
export function dayKey(now=Date.now()) {
  // Moscow UTC+3, training day starts at 04:00.
  return new Date(now-3600000).toISOString().slice(0,10);
}
export const gap = (from,to) => Math.round((Date.parse(to)-Date.parse(from))/86400000);
export const completed = d => (d?.sets||[]).filter(s=>!s.skip && s.n>0);
export const strength = d => completed(d).filter(s=>!exercises[s.id].timed);
export const recent = (days,day) => Object.values(days).filter(d=>d.day<day && (d.sheetStrength||strength(d).length)).sort((a,b)=>b.day.localeCompare(a.day));
export function context(days,day) {
  const history=recent(days,day);
  const pause=history.length?gap(history[0].day,day):null;
  const recovery=pause!==null && pause<3;
  const gentle=pause!==null && pause>=14;
  return {pause,recovery,gentle,history};
}
export function guidance(id,history,day,index=0) {
  const x=exercises[id];
  if(x.timed)return {target:x.base};
  const prior=[];
  for(const d of history) {
    const rows=strength(d).filter(s=>s.id===id);
    if(rows.length)prior.push({date:d.day,row:rows[Math.min(index,rows.length-1)]});
    if(prior.length===2)break;
  }
  if(!prior.length)return {target:x.base,first:true,...(bar(id)?{kg:10}:{})};
  const last=prior[0].row, prev=last.n, age=gap(prior[0].date,day);
  const second=prior[1]?.row;
  let target=Math.min(prev,x.max);
  let harder=false;
  if(age>=28)target=Math.min(x.base,Math.max(1,Math.floor(target*.75)));
  else if(age>=14)target=Math.max(1,Math.floor(target*.80));
  else if(age>=7||last.hard)target=Math.max(1,target-1);
  else if(second && !last.external && !second.external && !second.hard && prev>=last.target && second.n>=second.target && gap(prior[1].date,prior[0].date)<14) {
    harder=target>=x.max && second.n>=x.max;
    target=Math.min(x.max,target+1);
  }
  const result={target,prev,age,harder,first:age>=28,...(last.external?{fromSheet:true}:{})};
  if(!bar(id))return result;
  const kg=last.kg??10;
  // Keep a small available jump, and require every set in both sessions.
  const stable=harder&&kg>=25&&kg<60&&prior.every(p=>{
    const d=history.find(d=>d.day===p.date),rows=strength(d).filter(s=>s.id===id);
    return rows.length===d.steps.filter(s=>s.id===id).length&&rows.every(s=>s.kg===kg&&!s.hard&&s.n>=x.max);
  });
  if(second&&second.kg!==last.kg&&result.target>prev)result.target=prev;
  if(stable){result.target=x.base;result.harder=false}
  return {...result,prevKg:last.kg,kg:stable?kg+5:age>=28?Math.max(10,kg-5):kg};
}
movement('walk','light','Ходьба в быстром темпе','На месте или по комнате','Шагайте в удобном ритме, работайте руками. Дышите свободно, оставьте возможность говорить.',60,90,{timed:true});
movement('turn','light','Повороты корпуса','Без веса','Поставьте стопы на ширине плеч. Плавно поворачивайте плечи вправо и влево без рывков.',40,60,{timed:true});
const light=['walk','turn','walk','side','walk','shoulder'];
const rounds=[['squat','push','row','rdl','crunch','calf'],['lunge','push','row','bridge','crunch','calf']];
export const warmMoves=[
  ['Шаг на месте','Постепенно ускоряйте шаг, двигайте руками.'],
  ['Круги плечами','Сделайте несколько кругов вперёд, затем назад.'],
  ['Наклоны','Слегка согните колени, отведите таз назад и выпрямитесь.'],
  ['Неглубокие приседания','Начните с небольшой глубины, двигайтесь плавно.']
];
export const warmSeconds=minutes=>minutes===5?60:minutes<=15?120:180;
export const interval=d=>(d.minutes*60-d.warmup)/d.steps.length;
export function warmPhase(total,remaining){
  const step=total/warmMoves.length;
  const index=Math.max(0,Math.min(warmMoves.length-1,Math.floor((total-remaining)/step)));
  return {index,seconds:Math.ceil(Math.max(0,remaining-(warmMoves.length-1-index)*step))};
}
export function makeDay(days,day,minutes=15,choices={}) {
  if(!durations.includes(minutes))throw Error('Длительность не поддерживается');
  const {pause,history,gentle,recovery}=context(days,day);
  const session=history.length%2;
  const pool=rounds[session].map(id=>{
    const pick=exercises[choices[exercises[id].group]];
    if(!pick || pick.group!==exercises[id].group || (pick.advanced && pause>=14))return id;
    return pick.id;
  });
  const steps=[],hits={};
  let k=0;
  for(let i=0;i<minutes/5*3;i++){
    const easy=recovery || (gentle && i>=6) || (i>=12 && (history.length<5 || i%2===0));
    const id=easy?light[k++%light.length]:pool[i%6];
    const index=hits[id]||0;hits[id]=index+1;
    const info=guidance(id,history,day,index);
    steps.push({id,...info});
  }
  return {day,minutes,pause,recovery,gentle,steps,sets:[],revision:6,warmup:warmSeconds(minutes),updated:0};
}
export function adjust(d,days,minutes,choices={}) {
  const fresh=makeDay(days,d.day,minutes,choices);
  const keep=d.sets.length;
  if(keep>fresh.steps.length)throw Error('Выполнено больше подходов, чем в этом плане');
  fresh.steps.splice(0,Math.min(fresh.steps.length,d.steps.length),...d.steps.slice(0,fresh.steps.length));
  for(const s of fresh.steps.slice(d.steps.length)){
    const selected=d.steps.findLast(old=>old.id===s.id&&old.kg);
    if(selected)s.kg=selected.kg;
  }
  // Additional rounds must reflect today's effort, including a shortened first set.
  const sets=d.sets.map(item=>{
    if(fresh.steps.length<=d.steps.length||item.skip||exercises[item.id].timed)return item;
    const before=(item.before||[]).slice();
    for(let i=d.steps.length;i<fresh.steps.length;i++){
      const s=fresh.steps[i];
      if(s.id!==item.id)continue;
      before[i]=s.target;
      s.target=Math.max(1,Math.min(s.target,item.n-(item.hard?1:0)));
    }
    return {...item,before};
  });
  return {...d,minutes,sets,steps:fresh.steps,warmup:d.timer?.kind==='warm'||d.warmed?d.warmup:fresh.warmup};
}
export function alternatives(id,personal=false) {
  const x=exercises[id];
  return Object.values(exercises).filter(m=>m.group===x.group && m.id!==id && (personal||!m.sheet));
}
export function swap(d,days,id,personal=false) {
  const pos=d.sets.length,original=d.steps[pos].id;
  if(!alternatives(original,personal).some(x=>x.id===id))throw Error('Вариант не подходит');
  const history=recent(days,d.day);
  return {...d,draft:null,steps:d.steps.map((s,i)=>i>=pos && s.id===original ?
    {id,...guidance(id,history,d.day,d.steps.slice(0,i).filter((v,j)=>v.id===id || (v.id===original&&j>=pos)).length)}:s)};
}
export function record(d,n,{hard=false,skip=false,at=Date.now()}={}) {
  const pos=d.sets.length,step=d.steps[pos];
  if(!step||dayKey(at)!==d.day)throw Error('Откройте актуальную тренировку');
  if(!skip && (!Number.isInteger(n)||n<1||n>99))throw Error('Укажите от 1 до 99');
  if(!skip&&step.id==='loadedLunge'&&n>49)throw Error('Укажите до 49 повторов на ногу');
  const item={id:step.id,n:skip?0:n,target:step.target,hard,skip,at,before:d.steps.map(s=>s.target)};
  if(bar(step.id)&&!skip)item.kg=step.kg??10;
  const sets=d.sets.concat(item);
  const steps=d.steps.map((s,i)=>i>pos&&s.id===step.id&&!skip&&!exercises[step.id].timed
    ? {...s,target:Math.max(1,Math.min(s.target,n-(hard?1:0)))}:s);
  return {...d,steps,sets,draft:null,timer:null,warmed:true,restUntil:skip||sets.length===steps.length?0:at+1000*(Math.max(30,Math.round(interval(d))-n*(exercises[step.id].timed?1:exercises[step.id].side?5:3))),updated:at};
}
export function undo(d) {
  const last=d.sets.at(-1);
  if(!last)return d;
  const sets=d.sets.slice(0,-1);
  const steps=d.steps.map((s,i)=>i>sets.length&&s.id===last.id&&last.before?.[i]!=null?{...s,target:last.before[i]}:s);
  return {...d,sets,steps,draft:last.skip?null:last.n,restUntil:0,timer:null};
}
