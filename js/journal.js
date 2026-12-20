'use strict';
// A journal contains ordered vouchers. Within each side the order of lines does not matter.
const sides=['debit','credit'];
const sideLabel=side=>side==='debit'?'借':'贷';
const cents=value=>Math.round(Number(value)*100);
const money=value=>(value/100).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
const total=lines=>lines.reduce((sum,line)=>sum+cents(line.amount),0);

function journalForm(q){
 const opts='<option value="">选择科目</option>'+q.options.map(account=>'<option>'+esc(account)+'</option>').join('');
 const vouchers=q.answer.map((v,i)=>{
  const lines=sides.map(side=>v[side].map((_,j)=>{
   const label=sideLabel(side)+(v[side].length>1?' '+(j+1):'');
   const prefix='第'+(i+1)+'笔 '+label;
   return `<div class="journalLine" data-side="${side}">
    <b>${label}</b>
    <select required aria-label="${prefix}方科目">${opts}</select>
    <input required aria-label="${prefix}方金额（元）" type="number" inputmode="decimal" min="0.01" max="999999999.99" step="0.01" placeholder="金额（元）">
    <small class="accountName"></small></div>`;
  }).join('')).join('');
  return `<fieldset class="voucher"><legend>第 ${i+1} 笔 · ${esc(v.title)}</legend>${lines}
   <div class="balance"><span>借 0.00</span><span>贷 0.00</span><strong>待填写</strong></div></fieldset>`;
 }).join('');
 return '<form id="journal"><p>逐行选择科目并填金额。同一笔内的同方向行可以互换。</p>'+vouchers+
 '<button type="submit" class="primary">核对全部分录</button></form>';
}
function journalRead(box){
 const result={};
 for(const side of sides){
  result[side]=Array.from(box.querySelectorAll('[data-side="'+side+'"]'),el=>({
   account:el.querySelector('select').value, amount:el.querySelector('input').value
  }));
 }
 return result;
}
function journalTotals(box){
 const data=journalRead(box),d=total(data.debit),c=total(data.credit);
 const balance=box.querySelector('.balance');
 const complete=sides.every(s=>data[s].every(l=>l.account&&Number(l.amount)>0));
 for(const row of box.querySelectorAll('.journalLine')){
  const name=row.querySelector('select').value;
  row.querySelector('.accountName').textContent=name.length>8?name:'';
 }
 balance.classList.toggle('equal',complete&&d===c);
 balance.innerHTML='<span>借 '+money(d)+'</span><span>贷 '+money(c)+'</span><strong>'+
 (d!==c?'差额 '+money(Math.abs(d-c)):complete?'金额相等，仍需核对科目':'待填写')+'</strong>';
}
function voucherSolution(v){
 const rows=sides.map(side=>v[side].map(l=>'<div class="posting '+side+'"><span>'+sideLabel(side)+'　'+esc(l.account)+'</span><strong>'+money(cents(l.amount))+'</strong></div>').join('')).join('');
 return '<section class="solution journalAnswer"><b>'+esc(v.title)+'</b>'+rows+'<small>借贷各 '+money(total(v.debit))+' 元</small></section>';
}
function gradeJournal(q,reason){
 const boxes=Array.from(document.querySelectorAll('#journal .voucher'));
 const answers=boxes.map(journalRead),issues=[];
 if(!reason)issues.push('推理依据有误');
 q.answer.forEach((v,i)=>{
  const submitted=answers[i],problem=[];
  journalTotals(boxes[i]);
  if(total(submitted.debit)!==total(submitted.credit))problem.push('借贷不平');
  for(const side of sides){
   const label=sideLabel(side)+'方';
   const entered=new Map(submitted[side].map(l=>[l.account,cents(l.amount)]));
   if(entered.size!==v[side].length||v[side].some(l=>!entered.has(l.account))){
    problem.push(label+'科目有误或重复');
   }else if(v[side].some(l=>entered.get(l.account)!==cents(l.amount))){
    problem.push(label+'金额与科目不匹配');
   }
  }
  if(problem.length)issues.push('第 '+(i+1)+' 笔 '+problem.join('、'));
 });
 const ok=issues.length===0;
 finish(ok,JSON.stringify(answers),notes(q,ok,issues.join('。'),q.answer.map(voucherSolution).join('')));
}
