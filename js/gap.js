'use strict';
// Built-in cards always use the printed headword, exactly once.
function gapText(q){
 const token=q.word.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
 return (q.example||'').replace(new RegExp('\\b'+token+'\\b','ig'),'______');
}
function hasGap(q){return !!q.example&&gapText(q)!==q.example}
if(typeof module!=='undefined'&&module.exports)module.exports={gapText,hasGap};
