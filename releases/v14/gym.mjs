// Общий расчёт «Лазурной» для таблицы и телефона. Историю не меняет.
var LazGym=(function(){
  const title='ЛАЗУРНАЯ', base='СУПЕРКОМПЕНСАЦИЯ', home='МАЦЕСТА';
  const names={
    'Сопротивление шеей - эспандер':'Сгибание шеи с блином',
    'Подъём на носок одной ноги стоя':'Подъём на носки стоя на двух ногах',
    'Отжимания на кольцах':'Брусья на грудь'
  };
  const clean=s=>String(s).replace(/^\[[CcСс]{2}\d+\]\s*/,'').trim();
  const key=s=>clean(s).toLowerCase().replace(/ё/g,'е').replace('пулловер','пуловер');
  const num=s=>Number(String(s==null?'':s).replace(/^'/,'').replace(',','.'));
  const day=ms=>new Date(ms-3600000).toISOString().slice(0,10);
  const kg=n=>String(n).replace('.',',');
  const homeIds={'обратные выпады - гантели':'loadedLunge','подтягивания разными хватами':'pull','прокат с колен на гимнастическом ролике':'wheel','жим лежа на наклонной - гантели':'inclinePress','жим арнольда - гантели':'arnoldPress','отжимания':'push','болгарские приседания':'splitSquat','сгибание рук - штанга':'barCurl','жим лежа узким хватом - гантели':'closePress','сгибание рук молотковым хватом - гантели':'hammerCurl'};
  function convert(raw){
    const text=String(raw),plain=clean(text);
    return names[plain]?text.slice(0,text.length-plain.length)+names[plain]:text;
  }
  function expand(table){
    return table.concat(table.filter(r=>String(r[0]).toUpperCase()===base).map(r=>{
      const v=r.slice();v[0]=title;if(v.length>2)v[2]=convert(v[2]);return v;
    }));
  }
  function type(name){
    const s=key(name);
    if(/шеи с блином/.test(s))return 'neck';
    if(/штанг|гильотин/.test(s))return 'bar';
    if(/пуловер|концентрирован/.test(s))return 'single';
    if(/гантел|тяга с упором на голову|болгарск/.test(s))return 'pair';
    if(/носки стоя|брусья|подтягивания|выпады в прыжке/.test(s))return 'extra';
    return 'body';
  }
  function valid(t,w){
    if(!Number.isFinite(w)||w<0||w>500||!Number.isInteger(10*w))return false;
    if(t==='bar')return w>=20&&w%5===0;
    if(t==='body')return w===0;
    if(t==='neck')return [0,2.5,5,10,15,20].includes(w);
    if(t==='extra')return w%2.5===0;
    return w===0||w>=1;
  }
  function assembly(t,w){
    if(!valid(t,w))throw Error('Проверьте вес');
    if(t==='body')return '';
    if(!w)return t==='single'||t==='pair'?'Выберите гантель':'Без отягощения';
    if(t==='pair')return '2 × '+kg(w)+' кг';
    if(t==='single')return '1 × '+kg(w)+' кг';
    if(t==='neck')return 'Блин '+kg(w)+' кг';
    if(t==='extra')return '+'+kg(w)+' кг';
    let rest=(w-20)/2,parts=[];
    for(const n of [20,15,10,5,2.5]){
      const count=Math.floor(rest/n);rest-=count*n;
      if(count)parts.push((count>1?count+'×':'')+kg(n));
    }
    return parts.length?'На сторону '+parts.join(' + ')+' кг':'Гриф 20 кг';
  }
  function toSeconds(t){
    const a=String(t||'').replace(/^'/,'').split(':').map(Number);
    return a.length===2?a[0]*60+a[1]:a[0]||0;
  }
  function describe(row){
    const raw=convert(row[0]),name=clean(raw),ss=(raw.match(/^\[[CcСс]{2}(\d+)\]/)||[])[1]||'';
    const a=String(row[1]).split(/[xх]/i).map(s=>parseInt(s,10));
    const t=type(name),jaw=key(name)==='челюсть',unit=/выпад/i.test(name)?2:1;
    return {name,ss,t,jaw,unit,count:a[0],cap:a[1]||0,timer:a[0]===1||jaw?'':String(row[2]||'').replace(/^'/,''),home:homeIds[key(name)]||''};
  }
  function plan(rows,history,today){
    const sorted=history.filter(f=>f&&f.day<=today&&Array.isArray(f.reps)&&f.reps.length&&f.reps.every(n=>Number.isInteger(n)&&n>0&&n<=99)).slice().sort((a,b)=>b.at-a.at);
    return rows.map(row=>{
      const x=describe(row),k=key(x.name);
      const h=sorted.filter(f=>key(f.name)===k&&(!/пуловер/.test(k)||f.reps.length===x.count));
      let last=h[0],converted=false;
      if(!last&&k.includes('носки стоя')){
        last=sorted.find(f=>key(f.name)==='подъем на носок одной ноги стоя');
        converted=!!last;
      }
      const age=last?Math.round((Date.parse(today)-Date.parse(last.day))/86400000):0;
      const before=last&&Number.isFinite(last.kg)?last.kg:0;
      let w=before;
      if(x.t==='bar')w=Math.max(20,Math.floor(w/5)*5);
      if(x.t==='extra')w=Math.floor(w*(converted?2:1)/2.5)*2.5;
      if(x.t==='single'||x.t==='pair')w=last&&last.gym?before:Math.floor(w/2)*2;
      if(!valid(x.t,w))w=0;
      const count=last&&!last.partial&&!converted&&age<14?Math.max(x.count,Math.min(last.reps.length,8)):x.count;
      const reps=Array.from({length:count},(_,i)=>{
        let n=last?last.reps[Math.min(i,last.reps.length-1)]:x.cap||(x.t==='neck'?6:/подтяг|брусья/i.test(k)?4:8);
        if(age>=14)n=Math.floor(n*(age>=28?.75:.8));
        else if(age>=7||last&&last.hard&&last.hard[i])n-=x.unit;
        if(x.cap)n=Math.min(x.cap,n);
        return Math.max(x.unit,Math.floor(n/x.unit)*x.unit);
      });
      if(last&&!last.partial&&!converted&&age>0&&age<7&&w===before&&x.t!=='neck'&&!x.jaw&&!(last.hard||[]).some(Boolean)){
        const at=reps.findIndex((n,i)=>n+x.unit<=(x.cap||99)&&(i===0||n<reps[i-1]));
        if(at>=0)reps[at]+=x.unit;
      }
      return Object.assign(x,{kg:w,reps,prev:converted?null:last?before:null,previous:last&&!converted?last.reps:[],converted});
    });
  }
  function steps(xs){
    const out=[];
    for(let i=0;i<xs.length;){
      let end=i+1;
      while(xs[i].ss&&end<xs.length&&xs[end].ss===xs[i].ss)end++;
      const part=xs.slice(i,end),timer=Math.max(...part.map(x=>toSeconds(x.timer)));
      for(let j=0;j<Math.max(...part.map(x=>x.reps.length));j++){
        let tail=null;
        for(let r=i;r<end;r++)if(xs[r].reps[j]){
          const x=xs[r],s={row:r,set:j,n:x.reps[j],seconds:x.jaw?0:36,rest:0};
          out.push(s);if(!x.jaw)tail=s;
        }
        if(tail)tail.rest=timer;
      }
      i=end;
    }
    return out;
  }
  function seconds(xs,done){return steps(xs).slice(done||0).reduce((a,s)=>a+s.seconds+s.rest,0);}
  function fromRows(rows){
    return rows.flatMap(r=>{
      const at=new Date(r[0]).getTime(),w=num(r[4]),reps=r.slice(6,14).map(num).filter(n=>Number.isInteger(n)&&n>0);
      if(!Number.isFinite(at)||!Number.isFinite(w)||w<0||!reps.length)return [];
      return [{day:day(at),at,name:clean(r[3]),kg:w,reps,gym:String(r[1]).toUpperCase()===title}];
    });
  }
  return {title,home,base,names,clean,key,num,day,kg,convert,expand,type,valid,assembly,describe,plan,steps,seconds,fromRows,homeIds};
})();

export {LazGym};
export const program={"Ноги 🟠 | Шея ⚫️": [["Обратные выпады - гантели", "4x20", "1:20"], ["Сопротивление шеей - эспандер", "4 подх", null]], "Спина 🔵 | Руки 🟢 | Плечи 🟢 | Икры ⚫️": [["[СС1] Подтягивания разными хватами", "4x10", "1:20"], ["[СС1] Подъём на носок одной ноги стоя", "3x15", null], ["Прокат с колен на гимнастическом ролике", "3 подх", "0:30"], ["[СС2] Сгибание рук - гантели", "3x12", "1:20"], ["[СС2] Разгибание рук лежа - гантели", "3x12", null], ["[СС2] Тяга к подбородку - гантели", "3x15", null]], "Грудь 🟠 | Предплечья ⚫️": [["Гильотина", "4x12", "2:20"], ["[СС1] Жим лежа на наклонной - гантели", "3x12", null], ["[СС1] Сведение рук лежа - гантели", "3x8", "1:50"], ["Брусья на грудь", "3 подх", "1:00"], ["[СС2] Сгибание рук обратным хватом - штанга", "3х10", "1:50"], ["[СС2] Сгибание кистей - штанга", "3х10", null]], "Плечи 🔵 | Ноги 🟢 | Руки 🟢 | Икры ⚫️ | Челюсть ⚫️": [["[СС1] Жим Арнольда - гантели", "4x12", "2:50"], ["[СС1] Шраги - гантели", "4x15", null], ["[СС1] Выпады в прыжке", "4x20", null], ["[СС1] Подъём на носок одной ноги стоя", "3x15", null], ["[СС2] Сгибание рук - гантели", "3x12", "1:20"], ["[СС2] Разгибание рук лежа - гантели", "3x12", null], ["Челюсть", "4x15", null]], "Спина 🟠 | Шея ⚫️": [["Подтягивания обратным хватом", "4 подх", "3:00"], ["Прокат с колен на гимнастическом ролике", "3 подх", "0:30"], ["Пуловер - гантель", "3x15", "1:00"], ["Сопротивление шеей - эспандер", "4 подх", null]], "Руки 🔵 | Грудь 🟢 | Ноги 🟢 | Предплечья ⚫️ | Икры ⚫️": [["[СС1] Отжимания", "3 подх", "1:20"], ["[СС1] Подъём на носок одной ноги стоя", "3x15", null], ["[СС2] Сгибание рук - гантели", "3x12", "1:20"], ["[СС2] Разгибание рук лежа - гантели", "3x12", null], ["[СС2] Выпады в прыжке", "4x20", null], ["[СС3] Сгибание рук обратным хватом - штанга", "3х10", "1:50"], ["[СС3] Сгибание кистей - штанга", "3х10", null]], "Плечи 🟠 | Челюсть ⚫️": [["[СС1] Жим над головой - штанга", "3x8", "2:20"], ["[СС1] Шраги - штанга", "3x15", null], ["Махи рук в стороны - гантели", "3x15", "1:20"], ["Тяга с упором на голову", "3x15", "1:00"], ["Челюсть", "4x15", null]], "Ноги 🔵 | Грудь 🟢 | Спина 🟢 | Икры ⚫️ | Шея ⚫️": [["Болгарские приседания", "4x12", "1:20"], ["Прокат с колен на гимнастическом ролике", "3 подх", "0:30"], ["Пуловер - гантель", "1x15", null], ["[СС2] Отжимания", "3 подх", "1:20"], ["[СС2] Подъём на носок одной ноги стоя", "3x15", null], ["Сопротивление шеей - эспандер", "4 подх", null]], "Руки 🟠 | Предплечья ⚫️": [["[СС1] Сгибание рук - штанга", "4x8", "2:20"], ["[СС1] Жим лежа узким хватом - гантели", "4x12", null], ["Сгибание рук молотковым хватом - гантели", "3x12", "1:50"], ["Концентрированные сгибания рук - гантель", "3 подх", null], ["[СС2] Сгибание рук обратным хватом - штанга", "3х10", "1:50"], ["[СС2] Сгибание кистей - штанга", "3х10", null]], "Грудь 🔵 | Спина 🟢 | Плечи 🟢 | Икры ⚫️ | Челюсть ⚫️": [["Подтягивания широким хватом", "1 подх", "1:20"], ["[СС1] Отжимания на кольцах", "3 подх", "1:20"], ["[СС1] Подъём на носок одной ноги стоя", "3x15", null], ["Пуловер - гантель", "1x15", null], ["Жим лежа на наклонной - штанга", "3x8", "2:20"], ["Челюсть", "4x15", null]]};
