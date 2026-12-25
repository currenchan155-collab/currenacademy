'use strict';
const $=s=>document.querySelector(s), app=$('#app');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const btn=(a,l,c='')=>`<button class="${c}" data-act="${a}">${l}</button>`;
const bar=n=>`<progress value="${n}" max="100"></progress>`;
const label=q=>q.word||q.title;

let run=null,voiceId=0;
function panel(){
 const xp=state.xp;
 $('#profile').innerHTML=`<div class="avatar" aria-hidden="true">✦</div><div class="level"><strong>Lv. ${1+Math.floor(xp/100)}　${titleNow()}</strong><small>${xp%100} / 100 XP</small>${bar(xp%100)}</div><div class="days">🔥 ${streak()} 天<small>连续学习</small></div>`;
 $('#count').textContent=all.concat(examWords).filter(q=>record(q).wrong).length;
}
function render(html,front=false){
 $('.homePill').hidden=front;
 panel();app.innerHTML=html;window.scrollTo(0,0);
}
function stop(){voiceId++;window.speechSynthesis?.cancel();run=null}
function head(name){return '<h1>'+name+'</h1>'}
function home(){
 stop();
 const n=wordCount(today),k=subjects.slice(0,3).filter(s=>s.items.some(today)).length;
 render(`<section class="hero"><span class="makerSeal">会计学院常兴盛制作</span><small>✦　DAILY QUEST　 /　每日挑战</small><h1>今天，从五分钟开始</h1><p>5 张单词卡 · 3 科闯关 · 到期优先</p>${btn('mix','我现在只有五分钟　 →','gold')}</section>
 <div class="tasks"><b>今日任务</b><span class="${n>=10?'met':''}">背词 ${n}/10</span><span class="${wordCount(q=>record(q).listen===dateKey())>=5?'met':''}">听力答对 ${wordCount(q=>record(q).listen===dateKey())}/5</span><span class="${k===3?'met':''}">学科挑战 ${k}/3</span></div>
 ${studyEntry()}${durations()}<div class="title"><h2>学科地图</h2><small>已掌握 ${baseItems.filter(mastered).length} / ${baseItems.length}</small></div>
 <div class="grid">${subjects.map((s,i)=>{
 const items=s.id==='en'?builtins:s.items.concat(s.chapters.map(c=>c.boss));
 const m=items.filter(mastered).length;
 return btn('map:'+i,`<span class="sigil" aria-hidden="true"></span><span class="arrow">↗</span><strong>${s.map}</strong><small>${s.name} · ${m}/${items.length}</small>${bar(100*m/items.length)}`,'tile c'+i)
 }).join('')}</div>`,true);
}
function map(i){
 stop();if(i===3)languageMap();else towerMap(subjects[i]);
 app.insertAdjacentHTML('afterbegin',studyModes(i,false));
}
function list(items){
 return items.map(q=>btn('one:'+q.id,`<strong>${q.unit?'U'+q.unit+' · '+q.id.slice(2)+'　':''}${esc(label(q))}${q.unit?'<small>'+esc(q.meaning)+'</small>':''}${q.type==='word'&&q.id.startsWith('u')?' · 自建':''}</strong><small>${record(q).wrong?'待订正':due(q)?'到期复习':mastered(q)?'已掌握':record(q).tries?'学习中':'未开始'}　›</small>`,'row')).join('');
}
function errors(){
 stop();const qs=all.concat(examWords).filter(q=>record(q).wrong).sort((a,b)=>record(b).last-record(a).last);
 render(head('错题本')+(qs.length?'<p>点击重练，答对后移出。听辨错词会再次播放。</p>'+list(qs):'<p>暂无待订正的题目。</p>'));
}
function start(items,mode,title,options={}){
 stop();run={plan:[],...options,items,mode,title,pos:0,gain:0,ok:0,done:false,selected:null,started:Date.now()};show();
}
const current=()=>run.items[run.pos];
function show(){
 const q=current(),word=q.type==='word';
 run.kind=word?(run.plan[run.pos]||((Object.hasOwn(modes,run.mode)&&run.mode!=='boss'||run.mode==='contrast'&&q.foil)?run.mode:'cards')):'lesson';
 voiceId++;window.speechSynthesis?.cancel();
 run.done=false;run.selected=null;
 const top=
 `<div class="title"><h2>${run.title}</h2><b>${run.pos+1} / ${run.items.length}</b></div>${bar(100*run.pos/run.items.length)}`;
 let body='';
 if(word)body=wordPanel(q);
 else{
 const intro='<div class="noteCard"><b>生活里的例子</b><p>'+esc(q.lesson)+'</p></div>';
 body='<small>'+q.title+'</small>'+(run.minutes===1||run.boss?'':intro)+mathPrompt(q)+reasonBox(q);
 if(q.type==='journal')body+=journalForm(q);
 else if(q.type==='entry'){
 const select=(k,l)=>`<label>${l}<select required id="${k}"><option value="">选择科目</option>${q.options.map(o=>'<option>'+o+'</option>').join('')}</select></label>`;
 body+='<form id="entry">'+select('debit','借方')+select('credit','贷方')+'<label>借贷双方等额（元）<input id="amount" required type="number" min="0.01" step="0.01" inputmode="decimal"></label><button class="primary">核对分录</button></form>';
 }else body+=choices(q.options);
 }
 const ref=!run.boss&&noteFor(q.id);
 render('<div class="study">'+top+(ref?btn('peek:'+ref.id,'💡 先看本关知识点','peek'):'')+'<section class="box">'+body+'<div id="feedback" aria-live="polite"></div></section></div>');
 if(listening()||run.kind==='cards'&&state.repeat)speak(1);
}
function choices(a){return '<div class="choices">'+a.map((v,i)=>btn('pick:'+i,'ABCD'[i]+'　'+v)).join('')+'</div>'}
function card(q){
 const rows=['roots','memory','phrase','confuse'].map((k,i)=>q[k]?'<dt>'+['词根词缀','联想','搭配','易混'][i]+'</dt><dd>'+(k==='phrase'?esc(q[k]).split('；').join('<br>'):esc(q[k]))+'</dd>':'').join('');
 return (q.ipa||q.sound?'<p>'+esc(q.ipa?'英 /'+q.ipa+'/ ':'')+esc(q.sound)+'<small class="note">谐音仅辅助记忆，发音以音标和标准音频为准</small></p>':'')+
 '<h2>'+esc(q.meaning)+'</h2>'+(q.example?'<p class="lesson">'+esc(q.example)+'<br>'+esc(q.translation)+'</p>':'')+'<dl>'+rows+'</dl>';
}
function ratings(){return '<h3>记得怎么样？</h3><div class="ratings">'+grades.map((g,i)=>btn('rate:'+i,g+'<small>'+['5 分钟','1 天','3 天','7 天','15 天','30 天'][i]+'后</small>')).join('')+'</div>'}
function speak(rate,again=false){
 const el=$('#voice'),api=window.speechSynthesis;
 if(!api||!window.SpeechSynthesisUtterance){el.textContent='此浏览器不支持朗读，请使用系统浏览器或单词卡。';return}
 const id=++voiceId;api.cancel();
 const u=new SpeechSynthesisUtterance(current().word);
 u.lang='en-'+state.accent;u.rate=rate;
 const voice=api.getVoices().find(v=>v.lang.replace('_','-')===u.lang);
 if(voice)u.voice=voice;
 el.textContent=voice?'':'由系统匹配口音，缺少语音包时可能回退。';
 u.onerror=()=>{if(id===voiceId)el.textContent='播放失败，请点朗读重试，或安装英语语音包。'};
 if(state.repeat&&!again)u.onend=()=>{if(id===voiceId&&run&&!run.done)speak(rate,true)};
 try{api.speak(u)}catch{el.textContent='播放失败，请切换文字练习。'}
}
function reveal(html){
 const f=$('#feedback');f.innerHTML=html;f.scrollIntoView({block:f.offsetHeight>innerHeight*.65?'start':'nearest'});
}
function notes(q,ok,answer,solution){
 const reasoning=run.boss?'<div class="lesson"><b>判断依据</b><p>'+esc(q.reason[0])+'</p></div>':'';
 const steps=q.steps.map((line,i)=>{
 const [name,explain]=line.split('｜');
 return '<section><b><i>'+(i+1)+'</i>'+esc(name)+'</b><p>'+esc(explain)+'</p></section>';
 }).join('');
 return '<article class="noteCard">'+(run.minutes===1||run.boss?'<b>生活里的例子</b><p>'+esc(q.lesson)+'</p>':'')+(ok?'':'<div class="guide"><b>先自己排查 · '+esc(answer)+'</b><p>'+esc(q.hint)+'</p></div>')+
 econFigure(q)+'<h3>一步步讲清为什么</h3>'+steps+'<div class="solution">'+solution+'</div>'+reasoning+'<h3>容易混淆的地方</h3><p>'+esc(q.pitfall)+'</p><div class="memory">记住这句　'+esc(q.takeaway)+'</div></article>';
}
function finish(ok,answer,why,grade=null){
 if(run.done)return;
 run.done=true;
 const q=current(),gain=score(q,ok,answer,grade,listening());
 if(q.type==='word')record(q).retry=run.kind;
 const news=milestones();persist();
 run.gain+=gain;run.ok+=Number(ok);panel();
 document.querySelectorAll('.choices button,form button,form select,form input,.ratings button,[data-act="silent"]').forEach(b=>b.disabled=true);
 const next=grade===null?'':'<p>下次复习　'+new Date(record(q).due).toLocaleString('zh-CN')+'</p>';
 reveal(`<div class="result"><b>${ok?'✓ 已完成':'已收入错题本'}　+${gain} XP</b><p class="award">${news.join(" · ")}</p><div>${why}</div>${next}${btn('next',run.pos+1===run.items.length?'查看结算':'继续 →','primary')}</div>`);
}
function pick(i){
 if(run.done||run.selected!==null)return;
 const q=current();
 if(q.type==='word'){
 const chosen=run.options[i];
 return judge(chosen===q,chosen.word,chosen===q?'':'<p>你选了 '+esc(chosen.word)+(chosen.meaning?' · '+esc(chosen.meaning):'，请对照下方易混辨析')+'</p>');
 }
 const reason=reasonOK(q);if(reason===null)return;
 const ok=reason&&q.answer===i;
 finish(ok,q.options[i],notes(q,ok,(reason?'':'推理依据有误。')+'你选了 '+q.options[i],'答案　'+q.options[q.answer]));
}
app.onsubmit=e=>{
 e.preventDefault();if(!run||run.done)return;
 const q=current();
 if(e.target.id==='writing'){
 const user=$('#typed').value;
 const ok=q.unit?examAnswer(user)===examAnswer(q.word):lower(user)===lower(q.word);
 return judge(ok,user,ok?'':spelling(user,q.word));
 }
 const reason=reasonOK(q);if(reason===null)return;
 if(q.type==='journal')return gradeJournal(q,reason);
 const a=q.answer,d=$('#debit').value,c=$('#credit').value,m=Number($('#amount').value);
 const issues=[!reason?'推理依据':'',d!==a.debit?'借方科目':'',c!==a.credit?'贷方科目':'',m!==a.amount?'金额':''].filter(Boolean);
 finish(!issues.length,d+'/'+c+'/'+m,notes(q,!issues.length,'检查'+issues.join('、'),`借：${a.debit}　${a.amount}<br>　贷：${a.credit}　${a.amount}`));
};
function advance(){
 if(!run.done)return;
 if(++run.pos<run.items.length)return show();
 const r=run,message=settle(r);stop();
 const back=r.items[0].unit?btn('exam:'+Math.max(0,examGroups.indexOf(group)),'继续复习期末词库','primary'):r.note?noteNext(r.note):subjects.filter(s=>r.items.some(q=>s.items.includes(q)||s.chapters.some(c=>c.boss===q))).map(s=>btn('map:'+subjects.indexOf(s),s.map,'primary')).join('');
 render(`<section class="box study"><small>QUEST COMPLETE</small><h1>挑战完成！ +${r.gain} XP</h1><p class="award">${message}</p><p>完成 ${r.items.length} 项 · 本轮待加强 ${r.items.length-r.ok} 项 · 用时 ${Math.round((Date.now()-r.started)/1000)} 秒</p><div class="actions">${back}${btn('home','回到学院','primary')}${btn('errors','查看错题本')}</div></section>`);
}
function saves(){
 stop();render(head('学习存档')+`<section class="box"><h2>累计 ${state.xp} XP · 学习 ${state.days.length} 天</h2><p>进度保存在当前浏览器。换设备、移动文件或清理缓存前请导出。恢复会覆盖当前进度。</p><div class="actions">${btn('export','导出存档 JSON','primary')}${btn('import','导入恢复存档')}</div><div class="makerInfo"><span>关于卡莲学院 · v4.1B</span><b>会计学院常兴盛制作</b></div></section>`);
}
$('#file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
 const data=validate(JSON.parse(await f.text()));
 if(confirm('恢复 '+data.xp+' XP 的存档并覆盖现有进度？')){
 localStorage.setItem(key,JSON.stringify(data));state=data;install();group='全部';blocked=false;notify('存档恢复成功');home();
 }
 }catch{alert('导入失败，请检查版本、JSON 格式与浏览器存储权限。原进度保留。')}
};
document.onclick=e=>{
 const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
 const [act,arg]=b.dataset.act.split(':');
 if(['home','save','errors'].includes(act)){
  if(run&&!confirm('要离开本轮练习吗？已提交的进度会保留，未提交的作答和本轮结算将丢失。'))return;
  $('dialog[open]')?.close();
 }
 switch(act){
 case 'shelf':case 'catalog':case 'read':case 'peek':case 'dismiss':case 'flag':case 'learn':case 'tryNote':studyAction(act,arg,b);break;
 case 'home':home();break;
 case 'exam':group=examGroups[+arg];map(3);$('#exam').scrollIntoView({block:'start'});break;
 case 'mapCore':group='全部';map(3);break;
 case 'block':start(filtered().slice(10*arg,10*arg+10),'cards',group+' · 顺序背词');break;
 case 'sequence':{
  const set=filtered().filter(q=>!record(q).tries).slice(0,10);
  if(set.length)start(set,'cards',group+' · 顺序背词');
  else tell('本组已全部学过，可按到期顺序复习。');
  break;
 }
 case 'map':map(+arg);break;
 case 'errors':errors();break;
 case 'save':saves();break;
 case 'export':{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.download='Curren-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);break}
 case 'import':$('#file').click();break;
 case 'handbook':if($('#pocket')&&!run)render($('#pocket').innerHTML);break;
 case 'mix':timeRun(5);break;
 case 'round':dailyRound(+arg);break;
 case 'lang':trainLanguage(arg);break;
 case 'langBoss':languageBoss(arg);break;
 case 'climb':climb(arg);break;
 case 'duel':duel(arg);break;
 case 'boss':freeBoss();break;
 case 'time':timeSelect(+arg);break;
 case 'track':timeRun(...arg.split('-').map(Number));break;
 case 'medals':trophies();break;
 case 'cards':case 'audio':case 'enCN':case 'cnEN':case 'spell':case 'dict':case 'gap':practice(act);break;
 case 'batch':importDialog();break;
 case 'add':addWords();break;
 case 'cancel':$('dialog').close();break;
 case 'star':{
 const q=current();state.stars=favorite(q)?state.stars.filter(id=>id!==q.id):state.stars.concat(q.id);
 persist();b.textContent=favorite(q)?'★ 已收藏':'☆ 收藏';break}
 case 'repeat':state.repeat=!state.repeat;persist();b.textContent=state.repeat?'连播两次 ✓':'连播两次';speak(1);break;
 case 'one':{
 const q=all.concat(examWords).find(t=>t.id===arg),r=record(q);
 const retry=['contrast','enCN','cnEN','spell','audio','dict','gap'].includes(r.retry)?r.retry:r.lastAnswer.startsWith('听辨')?'audio':'cards';
 start([q],q.type==='word'&&r.wrong&&(retry!=='contrast'||q.foil)?retry:'single','单关练习');break}
 case 'accent':state.accent=state.accent==='GB'?'US':'GB';persist();b.textContent=state.accent==='GB'?'英音 ⇄':'美音 ⇄';speak(1);break;
 case 'play':speak(1);break;
 case 'slow':speak(.65);break;
 case 'silent':run.plan[run.pos]=run.kind==='dict'?'spell':'cnEN';show();break;
 case 'graph':{
  const chart=b.closest('.econChart');
  if(chart&&run?.done&&current().charts?.[+arg]){
   chart.outerHTML=econFigure(current(),+arg);
   $('.econTabs [aria-pressed="true"]').focus({preventScroll:true});
  }
  break;
 }
 case 'pick':pick(+arg);break;
 case 'rate':{
 const a=run.selected,q=current(),g=+arg;
 const ok=(!a||a.ok)&&g>=2;
 finish(ok,a?a.answer:grades[g],!ok?'结合释义再回忆一次。'+esc(q.memory||q.meaning):'复习计划已更新。',g);break}
 case 'next':advance();break;
 }
};
app.oninput=e=>{const box=e.target.closest('.voucher');if(box)journalTotals(box)};
app.onchange=e=>{if(e.target.id==='group'){group=e.target.value;map(3);if(isExam())$('#exam').scrollIntoView()}};
document.addEventListener('keydown',e=>{
 if(!run||!$('#voice')||!e.altKey||!['KeyR','KeyS'].includes(e.code))return;
 e.preventDefault();speak(e.code==='KeyS'?.65:1);
});
home();
