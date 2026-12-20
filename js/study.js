'use strict';
const libraryNotes=window.NOTES.notes;
const noteFor=id=>libraryNotes.find(n=>n.targetItemId===id);
const learned=n=>state.learnedNotes.includes(n.id);
const starred=n=>state.starredNotes.includes(n.id);
const noteIntro=c=>window.NOTES.chapters.find(ch=>ch.chapterId===c.id)?.intro;
function studyModes(i,reading){
 return '<div class="studyModes">'+btn('catalog:'+i,'📖 学知识点',reading?'primary':'')+
 btn('map:'+i,'⚔️ 去闯关刷题',reading?'':'primary')+'</div>';
}
function readingProgress(s){
 const set=libraryNotes.filter(n=>n.subjectId===s.id);
 return set.filter(learned).length+' / '+set.length;
}
function studyEntry(){
 return btn('shelf','<strong>📖 知识点学习（先学再练）</strong><div>'+subjects.map(s=>'<span>'+s.name+' <b>'+readingProgress(s)+'</b></span>').join('')+'</div>','shelfEntry');
}
function noteRow(n){
 const subject=subjects.find(s=>s.id===n.subjectId),c=subject.chapters.find(ch=>ch.id===n.chapterId);
 return btn('read:'+n.id,'<span>'+ (starred(n)?'★ ':'')+(n.subjectId==='en'?1:c.ids.indexOf(n.targetItemId)+1)+'　'+esc(n.title)+'</span><small>'+(learned(n)?'已学 ✓':'阅读 ›')+'</small>','row');
}
function shelf(){
 render(head('学院讲义库')+'<p>先读懂原理，再用对应关卡检验自己。</p>'+subjects.map((s,i)=>
 btn('catalog:'+i,'<strong>'+s.map+'</strong><small>'+readingProgress(s)+'　›</small>','row')).join('')+
 '<h2>⭐ 收藏重点</h2>'+(libraryNotes.filter(starred).map(noteRow).join('')||'<p>读到想复习的地方，点「收藏重点」就能在这里找到。</p>'));
}
function guideLink(){
 return $('#pocket')?btn('handbook','百词查阅手册 ↗','bookLink'):'<a class="bookLink" href="./Core100.html?from=app">百词查阅手册 ↗</a>';
}
function catalog(i){
 const s=subjects[i];
 const guide=i===3?guideLink():'';
 render(studyModes(i,true)+btn('shelf','← 学院讲义库','back')+head(s.map+' · 讲义')+guide+
 '<div class="towerGrid">'+s.chapters.map((c,j)=>'<section class="chapter tower"><small>第 '+(j+1)+' 章</small><h2>'+esc(c.title)+'</h2>'+
 '<p>'+esc(noteIntro(c))+'</p>'+libraryNotes.filter(n=>n.chapterId===c.id).map(noteRow).join('')+'</section>').join('')+'</div>');
}
function noteActions(n){
 return btn('learn:'+n.id,learned(n)?'✅ 已学 · 已领 5 XP':'✅ 标记已学（首次 +5 XP）',learned(n)?'':'primary')+
 btn('flag:'+n.id,starred(n)?'★ 已收藏 · 取消':'⭐ 收藏重点');
}
function noteNext(n){
 const next=libraryNotes[libraryNotes.indexOf(n)+1];
 return btn('read:'+n.id,'返回本讲')+(next?.subjectId===n.subjectId?btn('read:'+next.id,'下一讲 · '+esc(next.title)+' →','primary'):btn('catalog:'+subjects.findIndex(s=>s.id===n.subjectId),'回到本学科目录','primary'));
}
function studyTable(n){
 if(!n.rows)return '';
 const acct=n.subjectId==='acct';
 const headings=acct?['科目','类别','常规方向']:['词语',...([['含义','词形变化'],['逻辑','语境'],['中文','辨析'],['易混词','听辨要点']][Number(n.chapterId.slice(-1))-1])];
 const tr=(row,tag)=>'<tr>'+row.map(t=>'<'+tag+'>'+esc(t)+'</'+tag+'>').join('')+'</tr>';
 return '<table class="studyGrid"><caption>'+(acct?'借贷方向速查 · 按科目类别判断':'章节速查')+'</caption><thead>'+tr(headings,'th')+'</thead><tbody>'+n.rows.map(row=>tr(row,'td')).join('')+'</tbody></table>';
}
function lessonHTML(n,overlay){
 const subject=subjects.find(s=>s.id===n.subjectId),c=subject.chapters.find(ch=>ch.id===n.chapterId);
 const list=a=>'<ol>'+a.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>';
 return '<article class="lecture"><small>'+esc(subject.map)+'　/　第 '+(subject.chapters.indexOf(c)+1)+' 章 · 第 '+(n.subjectId==='en'?1:c.ids.indexOf(n.targetItemId)+1)+' 讲</small>'+
 '<h1>'+esc(n.title)+'</h1><div class="thread"><b>本章知识脉络 · '+esc(c.title)+'</b><p>'+esc(noteIntro(c))+'</p></div>'+
 '<section class="box"><h2>01　先懂直觉</h2><p>'+esc(n.intuition)+'</p></section>'+
 '<section class="box"><h2>02　核心原理与解题模板</h2>'+studyTable(n)+(n.subjectId==='acct'?'<strong>通用分录模板</strong>':'')+'<div class="equation" tabindex="0" role="region" aria-label="公式，可水平滚动"><div>'+(n.subjectId==='acct'?n.formula.split(' ｜ ').map(esc).join('<br>'):esc(n.formula))+'</div></div>'+list(n.principles)+'</section>'+
 '<section class="box"><h2>03　'+(n.subjectId==='en'?'放进句子试一试':'换个数试一试')+'</h2><p>'+esc(n.example.prompt)+'</p><details><summary>查看示范步骤</summary>'+list(n.charts?n.example.steps.slice(0,-1):n.example.steps)+(n.charts?econFigure(n):'')+'</details></section>'+
 '<section class="box"><h2>04　考前避坑</h2><p>'+esc(n.pitfall)+'</p><strong>记住这句　'+esc(n.takeaway)+'</strong></section>'+
 '<div class="actions noteActions" aria-live="polite">'+noteActions(n)+'</div>'+
 (n.subjectId==='en'?guideLink()+btn('lang:'+c.id,'⚔️ 本章训练 · 5 词','primary practiceNow')+btn('lang:'+c.id+'-dict','🎧 本章听写','practiceNow'):overlay?btn('dismiss','返回当前练习','primary practiceNow'):btn('tryNote:'+n.id,'⚔️ 学完了，马上练对应关卡','primary practiceNow'))+'</article>';
}
function studyAction(act,arg,b){
 const n=libraryNotes.find(x=>x.id===arg);
 if(act==='dismiss')return b.closest('dialog').close();
 if(act==='peek'&&run&&!run.boss&&noteFor(current().id)===n){
  const d=document.createElement('dialog');
  d.className='noteDrawer';d.setAttribute('aria-label','本关讲义');
  d.innerHTML='<header>'+btn('home','← 返回首页','homePill')+btn('dismiss','关闭讲义 ×','primary')+'</header>'+lessonHTML(n,true);
  d.querySelector('header').insertBefore($('header .brand').cloneNode(true),d.querySelector('[data-act=dismiss]'));
  document.body.append(d);d.onclose=()=>d.remove();d.showModal();return;
 }
 if(n&&(act==='learn'||act==='flag')){
  if(act==='learn'){
   if(learned(n))return;
   state.learnedNotes.push(n.id);state.xp+=5;
   if(!state.days.includes(dateKey()))state.days.push(dateKey());
   milestones();panel();
  }else state.starredNotes=starred(n)?state.starredNotes.filter(id=>id!==n.id):state.starredNotes.concat(n.id);
  persist();b.closest('.noteActions').innerHTML=noteActions(n);return;
 }
 if(run)return;
 if(act==='shelf')return shelf();
 if(act==='catalog')return catalog(+arg);
 if(n&&act==='read')return render(btn('catalog:'+subjects.findIndex(s=>s.id===n.subjectId),'← 本科目讲义目录','back')+lessonHTML(n,false));
 if(n&&act==='tryNote')start([baseItems.find(q=>q.id===n.targetItemId)],'single','随堂验证',{note:n});
}
