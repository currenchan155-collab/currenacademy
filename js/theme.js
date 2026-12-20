'use strict';
(()=>{
 const root=document.documentElement, key='curren-academy-theme';
 const system=window.matchMedia?.('(prefers-color-scheme: dark)');
 const preferred=()=>system?.matches?'night':'day';
 const valid=t=>t==='night'||t==='day';
 let pinned=false;
 function paint(t){
  root.dataset.theme=t;
  const dark=t==='night';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#111e29':'#f8f3e6');
  for(const b of document.querySelectorAll('[data-theme-toggle]')){
   b.textContent=dark?'☀ 日间':'☾ 夜间';
   b.title=dark?'切换到日间模式':'切换到夜间护眼模式';
   b.setAttribute('aria-label',b.title);
  }
 }
 function follow(t){pinned=valid(t);paint(pinned?t:preferred())}
 try{follow(localStorage.getItem(key))}catch{follow(null)}
 system?.addEventListener?.('change',()=>{if(!pinned)paint(preferred())});
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null)follow(e.newValue)});
 document.addEventListener('DOMContentLoaded',()=>{
  paint(root.dataset.theme);
  if(location.protocol==='file:'&&document.querySelector('body#top')&&location.search!=='?from=app'){
   for(const a of document.querySelectorAll('header a')){
    a.href='#top';a.setAttribute('aria-label','回到页首');
    if(a.classList.contains('homePill'))a.textContent='↑ 回到页首';
   }
  }
 });
 if(location.protocol==='http:'||location.protocol==='https:'){
  const manifest=document.createElement('link');
  manifest.rel='manifest';manifest.href='./manifest.webmanifest';document.head.append(manifest);
 }
 function search(book,value){
  const term=value.trim().toLowerCase();let n=0;
  for(const section of book.querySelectorAll('section')){
   let matches=0;
   for(const row of section.querySelectorAll('details')){
    row.hidden=!row.querySelector('summary').textContent.toLowerCase().includes(term);
    if(!row.hidden)matches++;
   }
   section.hidden=!matches;n+=matches;
  }
  book.querySelector('output').textContent=n?n+' / 100':'没有找到，试试更短的词';
 }
 document.addEventListener('input',e=>{
  if(e.target.matches('[data-find]'))search(e.target.closest('.manual'),e.target.value);
 });
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-theme-toggle]')){
   follow(root.dataset.theme==='day'?'night':'day');
   try{localStorage.setItem(key,root.dataset.theme)}catch{}
  }
  const a=e.target.closest('.manual a[href^="#"]');
  if(a){
   const book=a.closest('.manual');
   book.querySelector('[data-find]').value='';search(book,'');
   const target=book.querySelector(a.hash);
   if(target){
    e.preventDefault();
    if(target.tagName==='DETAILS')target.open=true;
    target.scrollIntoView({block:'start'});
   }
  }
 });
})();