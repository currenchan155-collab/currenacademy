'use strict';
let group='全部';
const listening=()=>['audio','dict'].includes(run.kind);
const favorite=q=>state.stars.includes(q.id);
const examGroups=['期末考试',...window.COURSE.exam.map(p=>'U'+p.unit)];
const isExam=()=>examGroups.includes(group);
const filtered=()=>isExam()?examWords.filter(q=>q.tags.includes(group)):
 (['收藏夹','错词本'].includes(group)?words.concat(examWords):words).filter(q=>group==='全部'||q.tags.includes(group)||group==='收藏夹'&&favorite(q)||group==='错词本'&&record(q).wrong);
function bookmarks(q){
 return btn('star:'+q.id,favorite(q)?'★ 已收藏':'☆ 收藏','back');
}
function library(){
 const pool=filtered();
 return (isExam()?'<p>已掌握 '+pool.filter(mastered).length+' / '+pool.length+' · 短语可写 sb. 或 sth.，也可写全称。</p>'+bar(100*pool.filter(mastered).length/pool.length):'')+
 '<div class="actions"><select aria-label="选择词库" id="group">'+['全部',...examGroups,...categories,'收藏夹','错词本'].map(t=>'<option '+(group===t?'selected':'')+'>'+t+'</option>').join('')+'</select>'+btn('batch','＋ 批量导入')+'</div>'+
 '<p>当前 '+pool.length+' 词 · 到期 '+pool.filter(due).length+' 词 · 熟悉及以上计入掌握</p>'+
 '<div class="modegrid">'+Object.entries(modes).filter(([m])=>m!=='boss'&&(!isExam()||m!=='gap')).map(([m,t])=>btn(m,t,m==='cards'?'primary':'')).join('')+btn('boss:3','BOSS 模拟战','gold')+'</div>'+
 (isExam()?'<p>按笔记顺序翻卡，或选择上方模式随机练习。到期词优先。</p>'+'<details><summary>按编号选组</summary><div class="actions">'+Array.from({length:Math.ceil(pool.length/10)},(_,i)=>btn('block:'+i,(i*10+1)+'–'+Math.min(pool.length,i*10+10))).join('')+'</div></details>'+btn('sequence:1','继续背未学词（'+pool.filter(q=>!record(q).tries).length+'）'):'<p>例句填空仅抽含原词的例句。模拟战使用当前筛选，章节首通奖励见下方。</p>');
}
function importDialog(){
 const d=document.createElement('dialog');
 d.innerHTML='<h2>批量导入单词</h2><p>每行一组英文和释义，用 | 分隔。或粘贴 JSON 数组，支持完整词卡字段。重复单词会跳过。</p><label>默认标签<select id="tag">'+categories.map(c=>'<option '+(c==='个人生词本'?'selected':'')+'>'+c+'</option>').join('')+'</select></label>'+
 '<label>词库内容<textarea id="paste" rows="7" placeholder="warehouse | 仓库&#10;balance | 余额"></textarea></label><details><summary>查看 JSON 示例</summary><pre>[{"word":"warehouse","meaning":"仓库","example":"Check the warehouse.","translation":"核对仓库。","tags":["ACCA"]}]</pre></details><p role="alert"></p><div class="actions">'+btn('cancel','取消')+btn('add','确认导入','primary')+'</div>';
 const header=$('header').cloneNode(true);
 header.querySelector('#count').removeAttribute('id');
 d.className='importSheet';
 const content=document.createElement('section');
 content.className='box importContent';
 content.append(...d.childNodes);d.append(header,content);
 document.body.append(d);d.onclose=()=>d.remove();d.showModal();
}
function addWords(){
 const d=$('dialog');
 try{
 const text=$('#paste').value.trim(),tag=$('#tag').value;
 let rows;
 if(/^[\[{]/.test(text)){rows=JSON.parse(text);if(!Array.isArray(rows))rows=[rows]}
 else rows=text.split(/\r?\n/).filter(l=>l.trim()).map(l=>{
 const pair=l.split(/[|｜]/);if(pair.length!==2)throw Error('每行请用一个 | 分隔');
 return {word:pair[0],meaning:pair[1]};
 });
 if(!rows.length||rows.length>2000)throw Error('每批请导入 1 至 2000 个单词');
 const used=new Set(words.map(q=>q.word.toLowerCase()));
 let n=1;
 const ids=new Set(state.custom.map(q=>q.id)),fresh=[];
 for(const [i,row] of rows.entries()){
 while(ids.has('u'+n))n++;
 let q;
 try{q=normalizeWord(row,'u'+n++,tag)}catch(err){throw Error('第 '+(i+1)+' 条 · '+err.message)}
 const k=q.word.toLowerCase();if(used.has(k))continue;
 used.add(k);fresh.push(q);
 }
 if(blocked)throw Error('请先恢复可用的本地存档');
 const next={...state,custom:state.custom.concat(fresh)};
 localStorage.setItem(key,JSON.stringify(next));state=next;install();
 d.close();group='全部';map(3);$('#status').textContent='已添加 '+fresh.length+' 词，跳过 '+(rows.length-fresh.length)+' 个重复词';
 }catch(err){d.querySelector('[role=alert]').textContent='未导入。'+err.message}
}
function roundWords(i){return builtins.slice(i*10,i*10+10)}
function dailyRound(i){
 const cards=roundWords(i);
 if(cards.length===10)start(cards,'cards','每日 10 词 · 第 '+(i+1)+' 轮');
}
function languageOpen(c){
 return state.unlocked.includes(c.id)||state.unlocked.includes('en')||state.cleared.includes('en');
}
function examMenu(){
 return '<section class="box" id="exam"><div class="langTop"><h2>期末考试</h2><b>手写笔记 · '+examWords.length+' 条</b></div>'+
 '<div class="actions">'+examGroups.map((t,i)=>btn('exam:'+i,(i?t:'全部单元')+' · '+examWords.filter(q=>q.tags.includes(t)).length,group===t?'primary':'')).join('')+'</div>'+
 (isExam()?library()+'<details><summary>查看本组词表</summary>'+list(filtered())+'</details>'+btn('mapCore','返回核心百词'):'')+'</section>';
}
function languageMap(){
 const done=builtins.filter(mastered).length,won=langChapters.filter(c=>state.cleared.includes(c.id)).length;
 const rounds=Array.from({length:10},(_,i)=>{
  const count=roundWords(i).filter(q=>record(q).tries).length;
  return btn('round:'+i,'第'+(i+1)+'轮<small>'+count+'/10</small>',count===10?'complete':'');
 }).join('');
 const cards=langChapters.map((c,i)=>{
  const set=langWords(c),n=set.filter(mastered).length;
  const rows=set.map((q,j)=>btn('one:'+q.id,'<span><small>'+String(i*25+j+1).padStart(2,'0')+'　</small>'+esc(q.word)+'</span><small>'+(record(q).wrong?'订正':due(q)?'到期':mastered(q)?'✓':'练习')+' ›</small>','row')).join('');
  const gate=languageOpen(c)?btn('langBoss:'+c.id,state.cleared.includes(c.id)?'✓ 再战 BOSS':'挑战 BOSS','gold'):'<small>还需掌握 '+(25-n)+' 词</small>';
  return '<section class="chapter tower langUnit"><div class="title"><small>第 '+(i+1)+' 章 · '+(i*25+1)+'–'+(i*25+25)+'</small><b>'+n+' / 25</b></div><h2>'+esc(c.title)+'</h2>'+bar(n*4)+
   '<div class="actions">'+btn('lang:'+c.id,'本章练习 · 5 词','primary')+btn('lang:'+c.id+'-audio','听辨')+btn('lang:'+c.id+'-dict','听写')+'</div><details><summary>本章词表 · 25 词</summary>'+rows+'</details><div class="title duel"><b>'+esc(c.theme)+'</b>'+gate+'</div></section>';
 }).join('');
 const legacy=state.unlocked.includes('en')||state.cleared.includes('en');
 const pool=filtered();
 const guide=$('#pocket')?btn('handbook','百词查阅手册 ↗','bookLink'):'<a class="bookLink" href="./Core100.html?from=app">百词查阅手册 ↗</a>';
 render('<div class="langHeading">'+head(language.map)+guide+'</div><p id="status" role="status"></p>'+examMenu()+'<section class="box"><div class="langTop"><h2>每日 10 词</h2><b>核心词掌握 '+done+' / 100</b></div>'+
 '<p>按序学完十轮，覆盖全部核心词。下方数字为每轮已学词数。</p><div class="roundGrid">'+rounds+'</div></section>'+
 (isExam()?'':'<h2>自由练习</h2>'+library()+
 '<details><summary>展开所选词库 · '+pool.length+' 词</summary>'+list(pool)+'</details>')+
 '<div class="langTop"><h2>章节闯关</h2><b>'+won+' / 4 场 BOSS</b></div><p>每章掌握 25 词后解锁十题综合战。每题答对且评级至少为「基本认识」，首通 +80 XP。</p>'+
 (legacy?'<p class="award">旧版英语挑战资格已保留，四场章节奖励独立结算。</p>':'')+
 '<div class="towerGrid">'+cards+'</div>');
}
function trainLanguage(arg){
 const [id,kind='cards']=arg.split('-'),c=langChapters.find(x=>x.id===id);
 const items=order(langWords(c)).slice(0,5);
 start(items,kind,c.title+' · '+modes[kind]);
}
function languageBoss(id){
 const c=langChapters.find(x=>x.id===id);
 if(!c||!languageOpen(c))return;
 const plan=c.boss.plan.slice();
 start(order(langWords(c)).slice(0,plan.length),'boss',c.theme+' · BOSS',{boss:c.id,plan});
}
function freeBoss(){
 const pool=distinctWords(order(filtered()));
 if(pool.length<5)return tell('综合战需要至少 5 个不同词，请切换词库。');
 const plan=['enCN','cnEN','audio','spell','dict'];
 const gap=pool.find(hasGap);
 if(gap)plan.push('gap');
 const items=pool.filter(q=>q!==gap);
 if(items.length<5)items.push(gap);
 start(items.slice(0,5).concat(gap?[gap]:[]),'boss','自选词库 · BOSS 模拟战',{plan});
}
function reasonBox(q){
 if(!run.boss)return '';
 run.reasons=shuffle(q.reason);
 return '<fieldset><legend>第一步 · 哪个理由站得住？</legend>'+run.reasons.map((r,i)=>'<label><input type="radio" name="reason" value="'+i+'"> '+esc(r)+'</label>').join('')+'<p id="reasonMsg"></p></fieldset><h3>第二步 · 给出答案</h3>';
}
function reasonOK(q){
 if(!run.boss)return true;
 const r=$('input[name=reason]:checked');
 if(!r){$('#reasonMsg').textContent='请先选择一条推理依据。';$('#reasonMsg').scrollIntoView();return null}
 document.querySelectorAll('input[name=reason]').forEach(el=>el.disabled=true);
 return run.reasons[+r.value]===q.reason[0];
}
function tell(text){$('#status').textContent=text}
function practice(mode){
 let pool=filtered();
 if(mode==='gap')pool=pool.filter(hasGap);
 if(!pool.length)return tell(mode==='gap'?'此分类没有含原词的例句，请换一个词库。':'此分类暂无单词，请切换分类。');
 start(distinctWords(order(pool)).slice(0,mode==='cards'?10:5),mode,modes[mode]);
}
function wordPanel(q){
 const k=run.kind,hear=listening(),writing=['dict','spell','gap'].includes(k);
 let body='<div class="title"><small>'+(q.unit?'U'+q.unit+' · '+q.id.slice(2)+'　':'')+(k==='contrast'?'易混词辨析':modes[k])+'</small>'+bookmarks(q)+'</div>';
 const heading=hear?'听一听，写下或选出单词':['gap','contrast'].includes(k)?gapText(q):['spell','cnEN'].includes(k)?q.meaning:q.word;
 body+='<h2 class="word">'+esc(heading)+'</h2>';
 if(hear&&(q.ipa&&builtins.some(w=>w!==q&&w.ipa===q.ipa)||q.listenHint))body+='<p class="listenCue">语境提示 · '+esc(q.translation||q.meaning)+'</p>';
 if(k==='cards'||hear){
 body+='<div class="actions">'+btn('accent',state.accent==='GB'?'英音 ⇄':'美音 ⇄')+btn('play','▶ 朗读','primary')+btn('slow','▶ 慢速')+btn('repeat',state.repeat?'连播两次 ✓':'连播两次')+'</div><small>Alt + R 重听 · Alt + S 慢速</small><p id="voice" role="status"></p>';
 }
 if(k==='cards')return body+card(q)+ratings();
 if(writing){
 if(k==='gap')body+='<p>'+esc(q.translation||q.meaning)+'</p>';
 body+='<form id="writing"><label>输入英文<input id="typed" lang="en" maxlength="90" required autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></label><button class="primary">核对拼写</button></form>';
 }else{
 const others=distinctWords(shuffle((q.unit?examWords.filter(w=>w.unit===q.unit):words).filter(w=>w.word.toLowerCase()!==q.word.toLowerCase()&&w.meaning!==q.meaning&&(!hear||(!q.ipa||q.ipa!==w.ipa)&&(!q.listenHint||w.word!==q.foil)))));
 const unique=[...new Map(others.map(w=>[w.meaning,w])).values()];
 if(k==='contrast'){
  body+='<p>'+esc(q.translation)+'</p><small>根据句意选出本卡原词 · '+esc(q.meaning)+'</small>';
  run.options=shuffle([q,{word:q.foil}]);
 }else{
  const near=hear&&unique.find(w=>w.word===q.foil);
  const distractors=near?[near,...unique.filter(w=>w!==near)]:unique;
  run.options=shuffle([q,...distractors.slice(0,3)]);
 }
 body+=choices(run.options.map(w=>esc(k==='enCN'?w.meaning:w.word)));
 }
 if(hear)body+=btn('silent','无声音？换成文字练习','back');
 return body;
}
function examAnswer(t){
 return lower(t).replace(/[’‘]/g,"'").replace(/\bsb\b\.?/g,'somebody').replace(/\bsth\b\.?/g,'something')
 .replace(/^get to grips with /,'come to grips with ').replace(/^seagull$/,'sea gull');
}
const lower=t=>t.trim().toLowerCase().replace(/\s+/g,' ');
function spelling(input,target){
 const a=lower(input),b=lower(target);
 const dp=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i+j));
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)
 dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+Number(a[i-1]!==b[j-1]));
 let i=a.length,j=b.length,top='',bottom='';
 const mark=(c,wrong)=>wrong?'<mark>'+esc(c||'·')+'</mark>':esc(c);
 while(i||j){
 const same=i&&j&&a[i-1]===b[j-1];
 let x='',y='';
 if(same||i&&j&&dp[i][j]===dp[i-1][j-1]+1){x=a[--i];y=b[--j]}
 else if(i&&dp[i][j]===dp[i-1][j]+1)x=a[--i];else y=b[--j];
 top=mark(x,!same)+top;bottom=mark(y,!same)+bottom;
 }
 return '<small>红色标出错位，· 表示缺位</small><pre class="compare">输入  '+top+'\n正确  '+bottom+'</pre>';
}
function judge(ok,answer,detail){
 if(run.done||run.selected!==null)return;
 const q=current();run.selected={ok,answer};
 document.querySelectorAll('.choices button,#writing input,#writing button,[data-act=silent]').forEach(b=>b.disabled=true);
 if(!ok){
 const r=record(q);r.wrong=true;r.lastAnswer=answer;r.retry=run.kind;state.records[q.id]=r;persist();panel();
 }
 reveal('<h2>'+(ok?'✓ 正确':'再看一遍')+' · '+esc(q.word)+'</h2>'+detail+card(q)+ratings());
}
function trophies(){
 stop();render(head('成就与称号')+'<p>当前称号 · '+titleNow()+'</p>'+medals.map(([id,name,desc])=>'<section class="chapter"><b>'+(state.trophies.includes(id)?'🏅 已达成':'🔒 未解锁')+' · '+name+'</b><p>'+desc+'</p></section>').join(''));
}
function durations(){
 return '<div class="timegrid">'+Object.entries(times).map(([n,[name,,xp]])=>btn('time:'+n,'<b>'+n+' 分钟</b><small>'+name+'</small><small>+'+xp+' XP</small>')).join('')+'</div><div class="title"><small>预计时长 · 每档每日首次完成加奖</small>'+btn('medals','成就与称号 ›','back')+'</div>';
}
function timeSelect(n){
 if(n<10)return timeRun(n);
 stop();render(head(n+' 分钟 · '+times[n][0])+'<p>'+times[n][1]+'</p><p>选择主修学科，完成首轮 +'+times[n][2]+' XP</p>'+subjects.slice(0,3).map((s,i)=>btn('track:'+n+'-'+i,s.name+'　→','row')).join(''));
}

function towerOpen(c){
 const id=chapterSubject(c).id;
 return state.unlocked.includes(c.id)||state.unlocked.includes(id)||state.cleared.includes(id);
}
function towerMap(subject){
 const groupChapters=subject.chapters;
 const cleared=groupChapters.filter(c=>state.cleared.includes(c.id)).length;
 const legacy=(state.unlocked.includes(subject.id)||state.cleared.includes(subject.id))&&cleared<4;
 const cards=groupChapters.map((c,i)=>{
  const qs=towerItems(c),done=qs.filter(mastered).length,won=state.cleared.includes(c.id);
  const next=qs.find(q=>!mastered(q))||qs[0];
  const rows=qs.map((q,k)=>btn('one:'+q.id,
   '<span><small>0'+(k+1)+'</small> '+esc(q.title)+'</span><small>'+
   (record(q).wrong?'待订正':mastered(q)?'✓ 掌握':'练习')+' ›</small>','row')).join('');
  const bossButton=towerOpen(c)?btn('duel:'+c.id,won?'✓ 再战 BOSS':'挑战 BOSS','gold'):'<small>还需掌握 '+(qs.length-done)+' 关</small>';
  return '<section class="chapter tower"><div class="title"><small>第 '+(i+1)+' 章</small><b>'+done+' / '+qs.length+'</b></div>'+
   '<h2>'+esc(c.title)+'</h2>'+bar(100*done/qs.length)+
   '<div class="actions">'+btn('climb:'+c.id,done?'本章训练':'从头闯关','primary')+
   btn('one:'+next.id,done===qs.length?'复习首关':'下一关 ›')+'</div>'+
   '<details><summary>单关练习 · 6 题</summary>'+rows+'</details>'+
   '<div class="title duel"><b>'+esc(c.theme)+'</b>'+bossButton+'</div></section>';
 }).join('');
 render(head(subject.map)+'<p>24 关 · 已通关 '+cleared+' / 4 场 BOSS</p>'+
 '<p>每章可独立学习。掌握本章 6 关后，挑战 2 道回顾题和 1 道新综合题。每题的理由和答案都正确才通关，首通 +80 XP。</p>'+
 (legacy?'<p class="award">已保留旧版'+subject.name+'挑战资格和历史成绩。四场新挑战分别计分。</p>':'')+
 '<div class="towerGrid">'+cards+'</div>');
}
function climb(id){
 const c=chapters.find(c=>c.id===id);
 start(towerItems(c),'stage',c.title);
}
function duel(id){
 const c=chapters.find(c=>c.id===id);
 if(!c||!towerOpen(c))return;
 const review=order(towerItems(c)).slice(0,2);
 start(review.concat(c.boss),'boss',c.theme+' · BOSS',{boss:id});
}
function mathPrompt(q){
 if(!q.formula)return '<h2>'+esc(q.prompt)+'</h2>';
 const formula=esc(q.formula).replaceAll('e^(3x)','e<sup>3x</sup>')
  .replace('∫₁³','∫<sub>1</sub><sup>3</sup>').replace('∫₀¹','∫<sub>0</sub><sup>1</sup>');
 const prompt=esc(q.prompt).replaceAll('e^(3x)','e<sup>3x</sup>');
 const type=finals.includes(q)?'本章综合题':'读题';
 return '<div class="equation" tabindex="0" role="region" aria-label="公式，可左右滑动"><small>'+type+'</small><div>'+formula+'</div></div><h2 class="mathQuestion">'+prompt+'</h2>';
}
