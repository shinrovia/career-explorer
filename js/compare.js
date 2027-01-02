'use strict';
// No.16: Separate factual matches (tags and academic classifications) from prose.
function compareTerms(value){
 return String(value||'').split(/[、,，;；\n]+/).map(v=>v.trim()).filter(Boolean);
}
function commonFor(jobs,key){
 const freq=new Map();
 jobs.forEach(j=>{
  const values=key==='tags'?(Array.isArray(j.tags)?j.tags:[]):compareTerms(j[key]);
  new Set(values).forEach(v=>freq.set(v,(freq.get(v)||0)+1));
 });
 return new Set([...freq].filter(([v,n])=>n>=2).map(([v])=>v));
}
function compareChips(values,common){
 if(!values.length)return '<span class="compare-empty">記載なし</span>';
 return `<div class="compare-chips">${[...new Set(values)].map(v=>`<span class="compare-chip ${common.has(v)?'is-shared':''}" ${common.has(v)?'title="2職種以上に共通する項目"':''}>${esc(v)}</span>`).join('')}</div>`;
}
function compareParagraph(value){
 const text=String(value||'').trim();
 return text?`<p class="compare-paragraph">${esc(text)}</p>`:'<span class="compare-empty">掲載情報なし</span>';
}
let sr3CompareSection='all',sr3CompareMode=null;
const sr3CompareMedia=window.matchMedia('(max-width: 760px)');
function sr3CompareView(){return sr3CompareMode||(sr3CompareMedia.matches?'cards':'table')}
function openCompare(exactIds){
 if(state.favorites.length<2){
  if(state.page!=='explore')showPage('explore');
  alert('職業を2つ以上、☆ 気になる職業に登録してください。');return;
 }
 if(Array.isArray(exactIds)){state.compare=[...new Set(exactIds)].filter(id=>state.favorites.includes(id)).slice(0,3);if(state.compare.length<2)return;}
 else{state.compare=state.compare.filter(id=>state.favorites.includes(id)).slice(0,3);for(const id of state.favorites)if(state.compare.length<3&&!state.compare.includes(id))state.compare.push(id);}
 sr3CompareSection='all';sr3CompareMode=null;renderCompare();openModal('compareModal');$('compareContent').scrollTop=0;$('compareContent').scrollLeft=0;$('compareBody').scrollTop=0;
}
function renderCompare(){
 const previousPicker=document.activeElement?.dataset.compare;
 $('comparePickers').innerHTML=[0,1,2].map(i=>{
  const id=state.compare[i]||'',j=BY_ID.get(id),opts='<option value="">選択しない</option>'+state.favorites.map(x=>`<option value="${esc(x)}" ${state.compare.some((v,k)=>v===x&&k!==i)?'disabled':''}>${esc(BY_ID.get(x)?.name||'')}</option>`).join('');
  return `<label class="field sr3-picker" style="${j?categoryStyle(j.category):''}">${j?imageMarkup(j,'sr3-picker-photo',true,false):'<span class="sr3-picker-empty" aria-hidden="true">'+sr3Icon('compare')+'</span>'}<span class="sr3-picker-input"><span>職業 ${i+1}${i===2?'（任意）':''}</span><select data-compare="${i}" aria-label="比較する職業 ${i+1}">${opts}</select></span></label>`;
 }).join('');
 document.querySelectorAll('[data-compare]').forEach(select=>{select.value=state.compare[Number(select.dataset.compare)]||''});
 if(previousPicker!==undefined)$('comparePickers').querySelector('[data-compare="'+previousPicker+'"]')?.focus({preventScroll:true});
 const chosen=state.compare.filter(Boolean), unique=[...new Set(chosen)];
 if(unique.length!==chosen.length){$('compareMessage').textContent='同じ職業は複数選べません。選び直してください。';$('compareInsights').innerHTML='';$('compareControls').hidden=true;$('compareContent').innerHTML='';return}
 if(unique.length<2){$('compareMessage').textContent='2職種以上選択してください。';$('compareInsights').innerHTML='';$('compareControls').hidden=true;$('compareContent').innerHTML='';return}
 const jobs=unique.map(id=>BY_ID.get(id)).filter(Boolean);
 $('compareMessage').textContent=`${jobs.length}職種を比較中。青色は2職種以上に共通する分類・タグです。`; 
 const courseCounts=new Map();jobs.forEach(j=>new Set(jobCourses(j)).forEach(c=>courseCounts.set(c,(courseCounts.get(c)||0)+1)));const commons={tags:commonFor(jobs,'tags'),fields:commonFor(jobs,'fields'),faculties:commonFor(jobs,'faculties'),courses:new Set([...courseCounts].filter(x=>x[1]>1).map(x=>x[0]))};
 const summary=[['共通する検索タグ',commons.tags],['共通する学問系統',commons.fields],['共通する学部・学科系統',commons.faculties],['共通する高校科目',commons.courses]];
 const wasOpen=$('compareInsights').querySelector('details')?.open;
 $('compareInsights').innerHTML=`<details ${wasOpen?'open':''}><summary><span class="sr3-summary-title">${sr3Icon('check')} 共通点を確認する</span><span class="sr3-summary-count">${summary.reduce((n,[,v])=>n+v.size,0)}項目 <span aria-hidden="true">⌄</span></span></summary><div class="compare-insights-grid">${summary.map(([title,items])=>`<div class="compare-insight"><strong>${title}</strong>${items.size?compareChips([...items],items):'<span class="compare-empty">2職種以上で共通する項目なし</span>'}</div>`).join('')}</div><p class="compare-caution">※ 共通点は登録された分類・タグの一致に基づきます。仕事の適性や実際の就職条件を判定するものではありません。</p></details>`;

 const sections=[
  {key:'work',name:'仕事を比べる',rows:[
   ['仕事の概要',j=>compareParagraph(j.overview||j.intro)],
   ['仕事内容の詳細',j=>compareParagraph(j.workDescription&&j.workDescription!==j.intro?j.workDescription:'')],
   ['具体的な業務・活動',j=>compareParagraph(j.dailyTasks)],
   ['社会の中での役割',j=>compareParagraph(j.socialRole)],
   ['役立つ知識・技能',j=>compareParagraph(j.requiredSkills)]
  ]},
  {key:'study',name:'学問・学部を比べる',rows:[
   ['文理区分（目安）',j=>compareParagraph(j.track)],
   ['高校の関連科目',j=>compareChips(jobCourses(j),commons.courses)],
   ['関連する学問系統',j=>compareChips(compareTerms(j.fields),commons.fields)],
   ['具体的な学問の例',j=>compareChips(hasSpecificExample(j,'originalFields','fields')?compareTerms(j.originalFields):[],new Set())],
   ['関連する学部・学科系統',j=>j.id==='460'?compareParagraph('専門分野によって異なります。'):compareChips(compareTerms(j.faculties),commons.faculties)],
   ['具体的な学部・学科の例',j=>compareChips(hasSpecificExample(j,'originalFaculties','faculties')?compareTerms(j.originalFaculties):[],new Set())],
   ['大学などで学ぶ意味',j=>compareParagraph(j.studyConnection||j.studyValue)]
  ]},
  {key:'route',name:'進路・資格を比べる',rows:[
   ['主な進路ルート',j=>compareParagraph(j.routeDetails||j.pathway)],
   ['資格・免許の位置づけ',j=>compareParagraph(j.qualificationDetail||j.qualification)]
  ]},
  {key:'other',name:'その他の特徴',rows:[
   ['仕事に関係するタグ',j=>compareChips(j.tags||[],commons.tags)]
  ]}
 ];
 const controls=$('compareControls');
 controls.hidden=false;
 controls.innerHTML=`<div class="sr3-compare-sections" role="group" aria-label="比較する項目">${[['all','すべて'],['work','仕事内容'],['study','学び'],['route','進路・資格'],['other','その他']].map(([k,n])=>`<button type="button" data-csection="${k}" aria-pressed="${sr3CompareSection===k}">${n}</button>`).join('')}</div><div class="sr3-compare-views" role="group" aria-label="比較の表示形式"><button type="button" data-cview="table" aria-pressed="${sr3CompareView()==='table'}">${sr3Icon('compare')}<span>横並び</span></button><button type="button" data-cview="cards" aria-pressed="${sr3CompareView()==='cards'}">${sr3Icon('list')}<span>項目別</span></button></div>`;
 const content=$('compareContent');
 content.dataset.view=sr3CompareView();
 content.innerHTML=`<div class="sr3-table-hint">横にスクロールして、職業ごとの違いを確認できます。</div><table class="compare-table"><thead><tr><th scope="col" class="compare-rowhead">比較項目</th>${jobs.map(j=>`<th scope="col"><div class="compare-job-heading" style="${categoryStyle(j.category)}">${imageMarkup(j,'compare-headimg',true,true)}<strong>${esc(j.name)}</strong><span class="compare-meta">${esc(j.category)}</span></div></th>`).join('')}</tr></thead>${sections.map(section=>`<tbody data-cgroup="${section.key}" ${sr3CompareSection!=='all'&&sr3CompareSection!==section.key?'hidden':''}><tr class="compare-section-row"><th scope="rowgroup" colspan="${jobs.length+1}">${section.name}</th></tr>${section.rows.map(([label,render])=>`<tr><th class="compare-rowhead" scope="row">${label}</th>${jobs.map(j=>`<td>${render(j)}</td>`).join('')}</tr>`).join('')}</tbody>`).join('')}</table><div class="sr3-compare-cards">${sections.map(section=>`<section data-cgroup="${section.key}" ${sr3CompareSection!=='all'&&sr3CompareSection!==section.key?'hidden':''}><h3>${section.name}</h3>${section.rows.map(([label,render])=>`<article class="sr3-compare-item"><h4>${label}</h4><div class="sr3-compare-values">${jobs.map(j=>`<div class="sr3-compare-value" style="${categoryStyle(j.category)}"><strong><span aria-hidden="true"></span>${esc(j.name)}</strong>${render(j)}</div>`).join('')}</div></article>`).join('')}</section>`).join('')}</div>`;
}
function sr3UpdateCompareView(){
 const c=$('compareContent'),controls=$('compareControls');
 if(!c||!controls||controls.hidden)return;
 c.dataset.view=sr3CompareView();
 controls.querySelectorAll('[data-cview]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cview===sr3CompareView())));
}
document.addEventListener('click',e=>{
 const section=e.target.closest('#compareControls [data-csection]'),view=e.target.closest('#compareControls [data-cview]');
 if(section){
  sr3CompareSection=section.dataset.csection;
  $('compareControls').querySelectorAll('[data-csection]').forEach(b=>b.setAttribute('aria-pressed',String(b===section)));
  $('compareContent').querySelectorAll('[data-cgroup]').forEach(g=>g.hidden=sr3CompareSection!=='all'&&sr3CompareSection!==g.dataset.cgroup);
  $('compareContent').scrollTop=0;$('compareContent').scrollLeft=0;
 }else if(view){sr3CompareMode=view.dataset.cview;sr3UpdateCompareView();}
});
if(sr3CompareMedia.addEventListener)sr3CompareMedia.addEventListener('change',sr3UpdateCompareView);else sr3CompareMedia.addListener(sr3UpdateCompareView);
