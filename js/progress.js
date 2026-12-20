'use strict';
const categories=['四级','六级','ACCA','教材高频','教材','个人生词本'];

const wordFields=['word','meaning','ipa','sound','roots','memory','example','translation','phrase','confuse'];
const starter=()=>({custom:[],stars:[],trophies:[],cleared:[],unlocked:[],repeat:false,learnedNotes:[],starredNotes:[]});
function normalizeWord(row,id,defaultTag){
 if(!row||typeof row!=='object'||!/^u[0-9]+$/.test(id))throw Error('自定义单词格式不正确');
 const w={id,type:'word'};
 for(const k of wordFields){
  const v=row[k]??'';
  if(typeof v!=='string'||v.length>500)throw Error('字段格式或长度错误 '+k);
  w[k]=v.trim();
 }
 if(!/^[a-zA-Z]+(?:[ '-][a-zA-Z]+)*$/.test(w.word)||w.word.length>64||!w.meaning)throw Error('请提供英文单词和释义');
 const tags=row.tags??[defaultTag];
 if(!Array.isArray(tags)||!tags.length||!tags.every(t=>categories.includes(t)))throw Error('标签须为四级、六级、ACCA、教材高频、教材或个人生词本');
 w.tags=[...new Set(tags)];
 return w;
}
function migrate(x){
 if(!x||x.version!==1)throw Error('未知存档');
 const y={...starter(),...x};
 for(const k of ['learnedNotes','starredNotes']){
  if(!Array.isArray(y[k])||new Set(y[k]).size!==y[k].length||y[k].some(id=>!libraryNotes.some(n=>n.id===id)))throw Error('讲义记录异常');
 }
 for(const key of ['stars','trophies','cleared','unlocked']){
  if(!Array.isArray(y[key])||!y[key].every(v=>typeof v==='string'&&/^[a-zA-Z0-9]+$/.test(v)))throw Error('记录异常');
 }
 if(!Array.isArray(y.custom)||typeof y.repeat!=='boolean')throw Error('词库异常');
 y.custom=y.custom.map(w=>normalizeWord(w,w.id));
 const pool=builtins.concat(y.custom);
 if(new Set(pool.map(q=>q.id)).size!==pool.length||new Set(y.custom.map(q=>q.word.toLowerCase())).size!==y.custom.length)throw Error('词库重复');
 return y;
}
function install(){
 words.splice(0,words.length,...builtins,...state.custom);
 all.splice(0,all.length,...baseItems,...state.custom);
 milestones();
}
const medals=[
 ['start','初入学院','完成一次学习',()=>state.days.length>0],
 ['audio','听力满贯','一天听辨或听写答对 5 个不同单词',()=>wordCount(q=>record(q).listen===dateKey())>=5],
 ['week','七日旅人','连续学习 7 天',()=>streak()>=7||state.days.some((d,i)=>i>=6&&d-state.days[i-6]===6)],
 ['boss','破关骑士','通过任意章节 BOSS',()=>state.cleared.length>0],
 ['master','四境学者','通过四科 BOSS',()=>subjects.every(s=>state.cleared.includes(s.id))],
 ['lexicon','词汇大师','掌握 100 个不同单词',()=>wordCount(mastered)>=100]
];
function milestones(){
 const messages=[];
 for(const c of chapters){
  if(!state.unlocked.includes(c.id)&&towerItems(c).every(mastered)){
   state.unlocked.push(c.id);messages.push(c.theme+' BOSS 已解锁');
  }
 }
 for(const s of bookSubjects){
  if(s.chapters.every(c=>state.cleared.includes(c.id))&&!state.cleared.includes(s.id))state.cleared.push(s.id);
 }
 for(const c of langChapters){
  if(!state.unlocked.includes(c.id)&&langWords(c).every(mastered)){
   state.unlocked.push(c.id);messages.push(c.theme+' BOSS 已解锁');
  }
 }
 if(langChapters.every(c=>state.cleared.includes(c.id))&&!state.cleared.includes('en'))state.cleared.push('en');
 for(const [id,name,,test] of medals)if(!state.trophies.includes(id)&&test()){
  state.trophies.push(id);messages.push('解锁称号 · '+name);
 }
 return messages;
}
const titleNow=()=>medals.filter(m=>state.trophies.includes(m[0])).at(-1)?.[1]||'见习学员';
const times={
 1:['快问快答','1 道选择题',2],
 3:['微课巩固','1 节微课 + 1 题',5],
 5:['四科挑战','5 词 + 三科各 1 题',10],
 10:['章节训练','同科 4 关 + 4 词听辨 + 2 词拼写',20],
 30:['专项训练','选定学科两轮 8 题 + 10 词多模式 + 跨科 4 题',60]
};
const modes={cards:'单词卡',enCN:'英选中',cnEN:'中选英',spell:'拼写挑战',audio:'听音辨词',dict:'听写',gap:'例句填空',boss:'BOSS 综合挑战'};
function timeRun(n,subject){
 const academic=subjects.slice(0,3).flatMap(s=>s.items);
 let items,plan=[];
 if(n===1)items=order(academic.filter(q=>q.type==='choice')).slice(0,1);
 if(n===3)items=order(academic).slice(0,1);
 if(n===5)items=mix();
 if(n>=10){
 const focus=subjects[subject].items;
 const core=order(focus).slice(0,4);
 const pool=distinctWords(order(words));
 if(n===10){
 items=core.concat(pool.slice(0,6));plan=[...core.map(()=>''),'audio','audio','audio','audio','spell','spell'];
 }else{
 const other=order(academic.filter(q=>!focus.includes(q))).slice(0,4);
 items=[...core,...pool.slice(0,10),...other,...shuffle(core)];
 plan=[...core.map(()=>''),'enCN','cnEN','audio','dict','spell','enCN','cnEN','audio','dict','spell'];
 }
 }
 start(items,'time',n+' 分钟 · '+times[n][0],{minutes:n,plan});
}
function settle(r){
 let message='',extra=0;
 if(r.minutes){
 const id=dateKey()+'-time'+r.minutes;
 if(!state.bonus.includes(id)){extra=times[r.minutes][2];state.bonus.push(id)}
 message=extra?'今日首次完成该档，额外 +'+extra+' XP':'今日该档奖励已领取';
 }
 if(r.boss){
 if(r.ok===r.items.length){
 if(!state.cleared.includes(r.boss)){state.cleared.push(r.boss);extra=80}
 message='BOSS 通关！'+(extra?'首通 +80 XP':'已领过首通奖励');
 }else message='BOSS 未通过 · 需全部答对，再试一次';
 }
 state.xp+=extra;r.gain+=extra;
 const news=milestones();persist();
 return [message,...news].filter(Boolean).join(' · ');
}
