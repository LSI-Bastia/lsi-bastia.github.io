(()=>{
'use strict';
const data=window.MDV_INDEX||[], $=id=>document.getElementById(id);
const form=$('search-form'), query=$('query'), filter=$('collection'), out=$('search-results'), status=$('search-status'), more=$('search-more');
const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae');
const norm=s=>fold(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const prepared=data.map((x,i)=>({...x,i,nt:norm(x.t),nh:norm(x.h),nd:norm(x.d)}));
for(const f of [...new Set(data.map(x=>x.f))]){let e=document.createElement('option');e.value=f;e.textContent=f;filter.append(e)}
let results=[],shown=0,terms=[];
function node(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
const words=s=>s.split(' ').filter(Boolean);
const has=(s,q)=>words(s).some(w=>w===q);
const partial=(s,q)=>q.length>=4&&words(s).some(w=>w.startsWith(q));
const match=(s,q)=>has(s,q)||partial(s,q);
const phraseIn=(s,q)=>(' '+s+' ').includes(' '+q+' ');
function marked(p,t){
 // Map normalized characters to original UTF-16 offsets; preserves accents, ligatures and punctuation.
 const tokens=[...t.matchAll(/[\p{L}\p{N}\p{M}]+/gu)];let pos=0;
 for(const m of tokens){const word=fold(m[0]);const q=terms.find(q=>word===q)||terms.filter(q=>q.length>=4&&word.startsWith(q)).sort((a,b)=>b.length-a.length)[0];
 if(!q)continue;
 p.append(t.slice(pos,m.index));p.append(node('mark',m[0]));pos=m.index+m[0].length;}
 p.append(t.slice(pos));
}
function snippet(t){
 const ws=[...t.matchAll(/[\p{L}\p{N}\p{M}]+/gu)];const hit=ws.find(w=>terms.some(q=>match(norm(w[0]),q)));
 let start=0,end=t.length;
 if(t.length>320){start=Math.max(0,(hit?.index||0)-90);if(start){const next=ws.find(w=>w.index>=start);if(next)start=next.index;}end=Math.min(t.length,start+320);if(end<t.length){const last=ws.find(w=>w.index<end&&w.index+w[0].length>end);if(last)end=last.index+last[0].length;}}
 const p=node('p');if(start)p.append('…');marked(p,t.slice(start,end));if(end<t.length)p.append('…');return p;
}
function page(){for(const x of results.slice(shown,shown+25)){
 const card=node('article','','search-result');card.append(node('div',x.f+' · '+x.d,'search-meta'));
 const h=node('h3'),a=node('a');marked(a,x.h);a.href=x.u;h.append(a);card.append(h);
 if(x.t!==x.h)card.append(snippet(x.t));
 const link=node('a','Lire le passage →');link.href=x.u;card.append(link);
 for(const [i,u] of (x.alt||[]).entries()){const alt=node('a','Autre occurrence '+(i+1)+' →');alt.href=u;card.append(' · ',alt);}
 out.append(card);
 }shown=Math.min(shown+25,results.length);more.hidden=shown>=results.length;status.textContent=results.length+' résultat'+(results.length===1?'':'s')+(results.length?' — '+shown+' affiché'+(shown===1?'':'s'):'');}
function search(){const phrase=norm(query.value);terms=[...new Set(words(phrase))];out.replaceChildren();shown=0;results=[];more.hidden=true;
 if(!terms.length){status.textContent='Saisis un mot ou une expression pour commencer.';return}
 // Match every word in passage or heading, not arbitrary substrings; exact words and expressions rank first.
 results=prepared.filter(x=>(!filter.value||x.f===filter.value)&&terms.some(q=>match(x.nt,q))&&terms.every(q=>match(x.nt,q)||match(x.nh,q))).map(x=>{
 const direct=terms.filter(q=>match(x.nt,q)).length;
 const exact=terms.filter(q=>has(x.nt,q)).length;
 const heading=terms.filter(q=>has(x.nh,q)).length;
 const score=direct*14+exact*9+heading*3+(phraseIn(x.nt,phrase)?35:0)+(phraseIn(x.nh,phrase)?12:0)+(direct===terms.length?15:0)+(x.k.startsWith('h')&&direct===terms.length?8:0);
 return {...x,score};
 }).sort((a,b)=>b.score-a.score||a.i-b.i);
 if(!results.length){status.textContent='Aucun résultat. Essaie un terme plus court, une autre orthographe ou toutes les collections.';return}page();}
form.addEventListener('submit',e=>{e.preventDefault();search()});filter.addEventListener('change',search);more.addEventListener('click',page);
query.value=new URLSearchParams(location.search).get('q')||'';search();
})();
