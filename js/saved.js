'use strict';
// Favorites remain in careerCompareSavedV1. Separate, device-local reflection metadata.
const SR4_KEY='shinroviaCareerNotesV1';
const SR4_STATES={interested:'気になる',research:'調べている',candidate:'進路の候補'};
let sr4Selected=[],sr4Memory={},sr4StorageFailed=false;
function sr4Read(){
 try{const raw=JSON.parse(localStorage.getItem(SR4_KEY)||'{}');return raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{}}catch{return sr4Memory}
}
function sr4Meta(id,store=sr4Read()){
 const x=Object.hasOwn(store,id)?store[id]:null;
 return {status:Object.hasOwn(SR4_STATES,x?.status)?x.status:'interested',note:typeof x?.note==='string'?x.note.slice(0,2000):''};
}
function sr4Update(id,change){
 if(!state.favorites.includes(id))return;
 const all=sr4StorageFailed?sr4Memory:sr4Read();
 all[id]={...sr4Meta(id,all),...change};sr4Memory=all;
 try{localStorage.setItem(SR4_KEY,JSON.stringify(all));sr4StorageFailed=false}
 catch{sr4StorageFailed=true;$('sr4Message').textContent='端末への保存ができません。記録をテキストで保存してから画面を閉じてください。';}
}
function sr4Store(){return sr4StorageFailed?sr4Memory:sr4Read()}
function sr4Stats(jobs,store){
 const count=(key)=>jobs.filter(j=>sr4Meta(j.id,store).status===key).length;
 $('sr4Stats').innerHTML=[['保存した職業',jobs.length,'star'],['調べている',count('research'),'study'],['進路の候補',count('candidate'),'check']].map(([title,n,icon])=>`<div class="sr4-stat">${sr3Icon(icon)}<span>${title}</span><strong>${n}<small>職種</small></strong></div>`).join('');
}
function sr4Insights(jobs){
 const ranked=get=>{
  const m=new Map();jobs.forEach(j=>new Set(get(j).filter(Boolean)).forEach(v=>m.set(v,(m.get(v)||0)+1)));
  return [...m].sort((a,b)=>b[1]-a[1]||kanaCollator.compare(a[0],b[0])).slice(0,4);
 };
 const block=(label,rows,links)=>`<div class="sr4-insight-block"><h3>${label}</h3>${rows.map(([name,n])=>`<div class="sr4-insight-row"><div>${links?`<button type="button" data-sr4-field="${esc(name)}">${esc(name)} ${sr3Icon('arrow')}</button>`:`<span>${esc(name)}</span>`}<b>${n}件</b></div><span class="sr4-meter" aria-hidden="true"><i style="width:${n/jobs.length*100}%"></i></span></div>`).join('')||'<p>分類情報なし</p>'}</div>`;
 $('sr4Insights').innerHTML=block('職業カテゴリ',ranked(j=>[j.category]),false)+block('関連学問',ranked(j=>academicTerms(j.fields)),true)+'<small>保存した職業の分類を集計したものです。適性の判定ではありません。</small>';
}
function sr4Card(j,store){
 const meta=sr4Meta(j.id,store),selected=sr4Selected.includes(j.id);
 const options=Object.entries(SR4_STATES).map(([key,label])=>`<option value="${key}" ${meta.status===key?'selected':''}>${label}</option>`).join('');
 return `<article class="sr4-card" data-sr4-card="${esc(j.id)}" style="${categoryStyle(j.category)}">
  <button class="sr4-photo" type="button" data-sr4-open="${esc(j.id)}" aria-label="${esc(j.name)}の詳細を見る">${imageMarkup(j,'sr4-img')}</button>
  <div class="sr4-card-body"><div class="sr4-caption"><span>${esc(j.category)}</span><button type="button" class="sr4-remove" data-sr4-remove="${esc(j.id)}" aria-label="${esc(j.name)}を保存から外す" title="保存から外す">×</button></div>
   <button class="sr4-name" type="button" data-sr4-open="${esc(j.id)}">${esc(j.name)}${sr3Icon('arrow')}</button>
   <p>${esc(j.intro||j.overview||'')}</p>
   <label class="sr4-stage"><span>整理状況</span><select data-sr4-stage="${esc(j.id)}" aria-label="${esc(j.name)}の整理状況">${options}</select></label>
   <details class="sr4-note"><summary>${sr3Icon('study')}<span>${meta.note?'メモを編集':'メモを残す'}</span></summary><label><span class="sr4-note-label">興味を持った理由・調べたいこと</span><textarea maxlength="2000" data-sr4-note="${esc(j.id)}" placeholder="どんなところが気になった？" aria-label="${esc(j.name)}のメモ">${esc(meta.note)}</textarea></label></details>
   <button type="button" class="sr4-pick ${selected?'is-picked':''}" data-sr4-pick="${esc(j.id)}" aria-pressed="${selected}">${sr3Icon(selected?'check':'compare')}<span>${selected?'比較に選択済み':'比較に選ぶ'}</span></button>
  </div></article>`;
}
function sr4RefreshTray(){
 sr4Selected=sr4Selected.filter(id=>state.favorites.includes(id));
 $('sr4CompareTray').hidden=!sr4Selected.length;
 $('sr4CompareCount').textContent='比較する職業 '+sr4Selected.length+' / 3';
 $('sr4CompareNames').textContent=sr4Selected.length?sr4Selected.map(id=>BY_ID.get(id).name).join('・'):'カードから2〜3職種を選択';
 $('sr4Compare').disabled=sr4Selected.length<2;$('sr4Clear').disabled=!sr4Selected.length;
 $('sr4Cards').querySelectorAll('[data-sr4-pick]').forEach(b=>{
  const chosen=sr4Selected.includes(b.dataset.sr4Pick);
  b.classList.toggle('is-picked',chosen);b.setAttribute('aria-pressed',String(chosen));b.disabled=!chosen&&sr4Selected.length>=3;
  b.innerHTML=sr3Icon(chosen?'check':'compare')+'<span>'+(chosen?'比較に選択済み':b.disabled?'3職種選択済み':'比較に選ぶ')+'</span>';
 });
}
function renderSavedPage(){
 const jobs=state.favorites.map(id=>BY_ID.get(id)).filter(Boolean),store=sr4Store();
 const opened=new Set([...$('sr4Cards').querySelectorAll('.sr4-note[open]')].map(x=>x.closest('[data-sr4-card]').dataset.sr4Card));
 sr4Selected=sr4Selected.filter(id=>state.favorites.includes(id));
 sr4Stats(jobs,store);$('sr4Empty').hidden=!!jobs.length;$('sr4Workspace').hidden=!jobs.length;
 const el=$('sr4Category'),old=el.value,cats=CATEGORY_ORDER.filter(c=>jobs.some(j=>j.category===c));
 el.innerHTML='<option value="">すべて</option>'+cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');el.value=cats.includes(old)?old:'';
 const q=readingKey($('sr4Query').value),status=$('sr4Status').value,category=el.value,sort=$('sr4Sort').value;
 const items=jobs.filter(j=>(!status||sr4Meta(j.id,store).status===status)&&(!category||category===j.category)&&(!q||[j.name,jobReading(j),j.category,j.fields,...j.tags].some(v=>readingKey(v).includes(q)))).reverse();
 if(sort==='name')items.sort((a,b)=>kanaCollator.compare(readingKey(jobReading(a)||a.name),readingKey(jobReading(b)||b.name)));
 if(sort==='status'){const ranks={candidate:0,research:1,interested:2};items.sort((a,b)=>ranks[sr4Meta(a.id,store).status]-ranks[sr4Meta(b.id,store).status])}
 $('sr4Result').textContent=items.length+' / '+jobs.length+'職種';
 $('sr4Cards').innerHTML=items.length?items.map(j=>sr4Card(j,store)).join(''):'<div class="sr4-no-results">この条件に一致する職業はありません。絞り込みを変更してください。</div>';
 $('sr4Cards').querySelectorAll('[data-sr4-card]').forEach(card=>{if(opened.has(card.dataset.sr4Card))card.querySelector('details').open=true});
 sr4Insights(jobs);sr4RefreshTray();
}
function initSavedPage(){
 const go=()=>{$('clearFilters').click();showPage('explore')};
 $('sr4Explore').addEventListener('click',go);$('sr4Start').addEventListener('click',go);
 ['sr4Status','sr4Category','sr4Sort'].forEach(id=>$(id).addEventListener('change',renderSavedPage));
 $('sr4Query').addEventListener('input',renderSavedPage);
 $('sr4Empty').querySelector('.sr4-empty-icon').innerHTML=sr3Icon('star');
 $('sr4Cards').addEventListener('click',e=>{
  const btn=e.target.closest('button');if(!btn)return;
  if(btn.dataset.sr4Open){selectJob(btn.dataset.sr4Open);return}
  if(btn.dataset.sr4Pick){
   const id=btn.dataset.sr4Pick;
   if(sr4Selected.includes(id))sr4Selected=sr4Selected.filter(v=>v!==id);
   else if(sr4Selected.length<3)sr4Selected.push(id);
   else{$('sr4Message').textContent='比較は3職種までです。選択済みの職業を1つ解除してください。';return}
   $('sr4Message').textContent='';sr4RefreshTray();return;
  }
  if(btn.dataset.sr4Remove){
   const id=btn.dataset.sr4Remove,name=BY_ID.get(id)?.name;
   if(!state.favorites.includes(id))return;
   if(sr4Meta(id,sr4Store()).note&&!confirm('「'+name+'」を保存から外しますか？ メモは再度保存した際に復元されます。'))return;
   toggleFavorite(id);$('sr4Message').textContent=name+'を保存から外しました。';$('sr4Explore').focus({preventScroll:true});
  }
 });
 $('sr4Cards').addEventListener('change',e=>{
  const id=e.target.dataset.sr4Stage;if(!id||!Object.hasOwn(SR4_STATES,e.target.value))return;
  sr4Update(id,{status:e.target.value});renderSavedPage();
  ($('sr4Cards').querySelector('[data-sr4-stage="'+id+'"]')||$('sr4Status')).focus({preventScroll:true});
 });
 $('sr4Cards').addEventListener('input',e=>{
  const id=e.target.dataset.sr4Note;if(!id)return;
  sr4Update(id,{note:e.target.value.slice(0,2000)});
  if(!sr4StorageFailed){$('sr4Message').textContent='メモを保存しました。';e.target.closest('details').querySelector('summary span').textContent=e.target.value?'メモを編集':'メモを残す'}
 });
 $('sr4Clear').addEventListener('click',()=>{sr4Selected=[];sr4RefreshTray();($('sr4Cards').querySelector('[data-sr4-pick]')||$('sr4Explore')).focus({preventScroll:true});$('sr4Message').textContent='比較の選択を解除しました。'});
 $('sr4Compare').addEventListener('click',()=>{if(sr4Selected.length>=2)openCompare(sr4Selected)});
 $('sr4Insights').addEventListener('click',e=>{const b=e.target.closest('[data-sr4-field]');if(b)openAcademic(b.dataset.sr4Field)});
 $('sr4Export').addEventListener('click',()=>{
  const store=sr4Store(),jobs=state.favorites.map(id=>BY_ID.get(id)).filter(Boolean);
  const content=['SHINROVIA 進路探究メモ',new Intl.DateTimeFormat('ja-JP',{dateStyle:'long'}).format(new Date()),'',...jobs.map(j=>{const m=sr4Meta(j.id,store);return [j.name,'カテゴリ：'+j.category,'整理状況：'+SR4_STATES[m.status],'関連学問：'+j.fields,'関連学部・学科：'+j.faculties,'メモ：'+(m.note||'（未記入）'),''].join('\n')})].join('\n');
  const a=document.createElement('a');const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));a.href=url;a.download='SHINROVIA_進路探究メモ.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
 });
 window.addEventListener('storage',e=>{if(e.key===SR4_KEY&&state.page==='saved'&&!sr4StorageFailed)renderSavedPage()});
}
