'use strict';
const subjects=window.COURSE.subjects, all=subjects.flatMap(s=>s.items), words=subjects[3].items.slice();
const language=subjects[3],langChapters=language.chapters;
const langWords=c=>c.ids.map(id=>builtins.find(q=>q.id===id));
const distinctWords=pool=>{const seen=new Set();return pool.filter(q=>{const k=q.word.toLowerCase();if(seen.has(k))return false;seen.add(k);return true})};
// Personal notebook imports stay outside the four core chapters and custom save payload.
const examWords=window.COURSE.exam.flatMap(({unit,rows})=>rows.map(row=>({
 ...normalizeWord(row,'u'+row.id.slice(1),'教材'),id:row.id,unit,tags:['期末考试','U'+unit]
})));
const wordCount=test=>distinctWords(words.concat(examWords).filter(test)).length;
const towers=subjects[0].chapters;
const bookSubjects=subjects.slice(0,3);
const chapters=bookSubjects.flatMap(s=>s.chapters);
const finals=chapters.map(c=>c.boss);
const chapterSubject=c=>bookSubjects.find(s=>s.chapters.includes(c));
const towerItems=c=>c.ids.map(id=>chapterSubject(c).items.find(q=>q.id===id));
const builtins=words.slice(),baseItems=all.concat(finals);
const key='curren-academy-v1', day=86400000;
const grades=['完全不认识','有点印象','基本认识','已经熟悉','熟练掌握','长期记忆'];
const delays=[300000,day,3*day,7*day,15*day,30*day];
const dateKey=(d=new Date())=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/day;
const initial=()=>({...starter(),version:1,xp:0,days:[],records:{},accent:'GB',bonus:[]});
const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<1e14;
function validate(raw){
 const x=migrate(raw);
 const check=ok=>{if(!ok)throw Error('存档格式或版本不匹配')};
 check(x?.version===1&&valid(x.xp)&&['GB','US'].includes(x.accent));
 check(Array.isArray(x.days)&&x.days.every((n,i)=>valid(n)&&(!i||n>x.days[i-1])));
 check(Array.isArray(x.bonus)&&x.bonus.every(v=>typeof v==='string'));
 check(x.records&&x.records.constructor===Object);
 const known=new Set(baseItems.concat(examWords,x.custom).map(q=>q.id));
 for(const [id,r] of Object.entries(x.records)){
  const q=known.has(id);
  if(r&&r.reward===undefined)r.reward=0;
  check(q&&r&&[r.tries,r.right,r.last,r.due,r.grade,r.listen,r.reward].every(valid)&&r.tries>=r.right&&r.grade<=5&&typeof r.wrong==='boolean'&&typeof r.passed==='boolean'&&typeof r.lastAnswer==='string');
 }
 return x;
}
let state=initial(),blocked=false;
const notify=msg=>document.querySelector('#notice').textContent=msg;
try{const raw=localStorage.getItem(key);if(raw)state=validate(JSON.parse(raw))}
catch{blocked=true;notify('无法读取原存档。暂用内存记录，请导出备份或恢复有效存档。')}

function persist(){
 if(blocked)return;
 try{localStorage.setItem(key,JSON.stringify(state))}
 catch{notify('本地保存失败，请在离开前导出存档。')}
}
function streak(){
 let n=0,i=state.days.length-1;
 if(state.days[i]<dateKey()-1)return 0;
 while(i>=0&&state.days[i]===state.days.at(-1)-n){n++;i--}
 return n;
}
const record=q=>state.records[q.id]||{tries:0,right:0,last:0,due:0,grade:0,reward:0,listen:0,wrong:false,passed:false,lastAnswer:''};
const today=q=>record(q).last===dateKey();
const mastered=q=>record(q).passed&&!record(q).wrong;
const due=q=>record(q).due>0&&record(q).due<=Date.now();
const shuffle=a=>a.map(q=>[Math.random(),q]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
function priority(q){
 const r=record(q);
 return (due(q)?100:0)+(r.wrong?30:0)+(!today(q)?12:0)+(!r.tries?6:0)+(r.tries?1-r.right/r.tries:0);
}
function order(items){
 return shuffle(items).sort((a,b)=>priority(b)-priority(a)||record(a).due-record(b).due);
}
function mix(){
 const picks=subjects.slice(0,3).map(s=>order(s.id==="acct"&&!s.items.some(q=>record(q).tries)?s.items.filter(q=>q.type==="entry"):s.items)[0]);
 return [...distinctWords(order(words)).slice(0,5),...order(picks)];
}
function score(q,ok,answer,grade=null,listening=false){
 const t=dateKey(),r=record(q),isWord=q.type==='word',first=r.last!==t;
 let gain=0;
 if(!state.days.includes(t))state.days.push(t);
 if(isWord){
  if(first||due(q))gain=r.due?3:5;
  r.due=Date.now()+delays[grade];r.grade=grade;
  if(listening&&ok)r.listen=t;
 }else if(ok&&r.reward!==t){gain=10;r.reward=t};
 r.tries++;r.right+=Number(ok);r.last=t;r.lastAnswer=answer;
 r.wrong=!ok;r.passed=isWord?ok&&grade>=3:ok;
 state.records[q.id]=r;
 const award=(condition,id,xp)=>{
  const token=t+'-'+id;
  if(condition&&!state.bonus.includes(token)){gain+=xp;state.bonus.push(token)}
 };
 award(wordCount(today)>=10,'daily',50);
 award(wordCount(w=>record(w).listen===t)>=5,'audio',30);
 award(streak()>0&&streak()%7===0,'week',300);
 state.xp+=gain;return gain;
}

install();
