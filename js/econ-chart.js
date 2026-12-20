'use strict';
// Same curve sampling for the offline validator and the browser.
function econSamples(line){
 if(line.path)return line.path;
 const [c,m=0,h=0,k=0]=line.coef;
 return Array.from({length:161},(_,i)=>{
  const x=line.a+(line.b-line.a)*i/160;
  return [x,c+m*x+h*x*x+(k?k/x:0)];
 });
}
if(typeof module!=='undefined'&&module.exports)module.exports={econSamples};

function econFigure(q,index=0){
 const v=q.charts?.[index];
 if(!v)return '';
 const colors=['#61e7c2','#ffcb73','#c2a2ff','#ff879b'];
 const label=(x,y,t,align='middle',cls='')=>`<text x="${x}" y="${y}" text-anchor="${align}" class="${cls}">${esc(t)}</text>`;
 const path=(d,stroke='#969eba',thick=1,attrs='')=>`<path d="${d}" stroke="${stroke}" stroke-width="${thick}" fill="none" ${attrs}/>`;
 const rect=(x,y,w,h,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" stroke="${v.type==='matrix'?'#aab6e6':'none'}" stroke-width="1.5" fill="${fill}"/>`;
 let ink='',legend='',height=244;
 const key=(color,title,area=false)=>`<span style="--tone:${colors[color]}" class="${area?'shade':''}">${esc(title)}</span>`;
 if(v.type==='plot'){
  const {xmin=0,ymin=0}=v;
  const X=x=>44+(x-xmin)*268/(v.x-xmin),Y=y=>202-(y-ymin)*176/(v.y-ymin);
  const curve=pts=>pts.map(([x,y],i)=>(i?'L':'M')+X(x).toFixed(2)+' '+Y(y).toFixed(2)).join('');
  for(const [name,color,pts] of v.areas){
   ink+='<path d="'+curve(pts)+'Z" fill="'+colors[color]+'" fill-opacity=".32"/>';
   legend+=key(color,name,true);
  }
  for(const [x,y] of v.points)ink+=path('M44 '+Y(y)+'H'+X(x)+'V202','#c9d2ee',1,'stroke-dasharray="4 4" opacity=".6"');
  ink+=path('M40 26L44 19L48 26M44 20V202H320M314 198L321 202L314 206','#c5cbee',1.4);
  ink+=label(6,14,v.axes[1],'start')+label(330,239,v.axes[0],'end');
  if(!xmin&&!ymin)ink+=label(36,218,'0','end');
  else ink+=label(38,218,'局部','end');
  v.xt.forEach((t,i)=>{
   // Move only the label, keeping the tick exactly on its data coordinate.
   const near=u=>u!==undefined&&Math.abs(X(t)-X(u))<9*(String(t).length+String(u).length)/2+5;
   const offset=near(v.xt[i-1])?6:near(v.xt[i+1])?-6:0;
   ink+=path('M'+X(t)+' 202v4')+label(X(t)+offset,220,t);
  });
  // Keep the tick on its data value and lead tightly spaced labels apart.
  const ys=v.yt.map(Y).sort((a,b)=>a-b);
  ys.forEach((y,i)=>{
   const offset=(Math.max(0,21-(y-(ys[i-1]??-Infinity)))-Math.max(0,21-((ys[i+1]??Infinity)-y)))/2;
   const t=v.yt.find(n=>Y(n)===y);
   ink+=path('M39 '+(y+offset)+'L44 '+y)+label(37,y+offset+4,t,'end');
  });
  for(const line of v.lines)ink+=path(curve(econSamples(line)),colors[line.color],2.6);
  legend=v.lines.map(l=>key(l.color,l.label)).join('')+legend;
  for(const [x,y,u,w] of v.arrows){
   const dx=X(u)-X(x),dy=Y(w)-Y(y),angle=Math.atan2(dy,dx)*180/Math.PI;
   const len=Math.max(9,Math.hypot(dx,dy)-4);
   ink+='<g transform="translate('+X(x)+' '+Y(y)+') rotate('+angle+')">'+
    path('M0 0H'+len,'#101528',4)+path('M0 0H'+len,'white',2)+
    '<path d="M'+len+' 0l-9 -5v10Z" fill="white" stroke="#101528" stroke-width=".65"/></g>';
  }
  for(const [x,y,t,dx,dy] of v.points){
   ink+='<circle cx="'+X(x)+'" cy="'+Y(y)+'" r="4.1" fill="#fff" stroke="#101528" stroke-width="1.8"/>';
   if(t)ink+=label(X(x)+dx,Y(y)+dy,t,'middle','pin');
  }
 }else if(v.type==='bars'){
  height=170;
  const width=320/v.values.length;
  ink=path('M10 127H330');
  v.values.forEach((value,i)=>{
   const x=10+width*(i+.5),h=94*value/Math.max(...v.values);
   ink+=rect(x-31,127-h,62,h,colors[[2,0,1][i]])+label(x,117-h,value+' '+v.unit)+label(x,150,v.labels[i]);
  });
 }else{
  height=168;
  ink=label(51,24,'甲 ↓   乙 →');
  v.labels.forEach((name,i)=>{
   ink+=label(157+109*i,24,name)+label(51,70+56*i,name);
   v.cells[i].forEach(([a,b],j)=>{
    const win=v.best[0]===i&&v.best[1]===j;
    ink+=rect(106+109*j,40+56*i,102,48,win?'#0e6057':'#303756')+label(157+109*j,70+56*i,a+' ， '+b);
   });
  });
 }
 const tabs=q.charts.length<2?'':'<div class="econTabs" role="group" aria-label="分步读图">'+q.charts.map((g,i)=>
  '<button type="button" data-act="graph:'+i+'" aria-pressed="'+(i===index)+'">'+esc(g.tab)+'</button>').join('')+'</div>';
 return `<figure class="econChart" data-view="${index}">${tabs}<div class="econTitle">${esc(v.title)}</div>
 <svg viewBox="0 0 340 ${height}" role="img" aria-labelledby="ecTitle ecDesc"><title id="ecTitle">${esc(v.title)}</title><desc id="ecDesc">${esc(v.note)}</desc>${ink}</svg>
 ${legend?'<div class="econKeys">'+legend+'</div>':''}<figcaption>${esc(v.note)}</figcaption></figure>`;
}
