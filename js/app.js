'use strict';
const JOBS=Array.isArray(window.CAREER_JOBS)?window.CAREER_JOBS:[];
// Replace only the legacy placeholder; preserve all current job records.
const LEGACY_OVERVIEW='job tag掲載職業。仕事内容はjob tagの職業詳細で確認する。';
JOBS.forEach(j=>{if(String(j.overview||'').trim()===LEGACY_OVERVIEW){const text=[j.workDescription,j.intro].find(v=>typeof v==='string'&&v.trim()&&!v.includes('job tag'));if(text)j.overview=text.trim();}});
const BY_ID=new Map(JOBS.map(j=>[j.id,j]));
const SCHOOL_COURSES=window.CAREER_SCHOOL_COURSES||{};
const TRACKS=window.CAREER_TRACKS;
const COURSE_GROUP=new Map(Object.entries(SCHOOL_COURSES).flatMap(([g,courses])=>courses.map(c=>[c,g])));
const jobCourses=j=>Array.isArray(j.schoolSubjects)?j.schoolSubjects:[];
const hasSchoolGroup=(j,g)=>jobCourses(j).some(c=>COURSE_GROUP.get(c)===g);

const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normal=x=>String(x||'').normalize('NFKC').toLocaleLowerCase('ja').replace(/\s+/g,'');
// 一覧は既存カテゴリの掲載順、同じカテゴリ内は職業の読み仮名順。
const JOB_READINGS=window.CAREER_JOB_READINGS||{};
const jobReading=j=>JOB_READINGS[j.id]||'';
const readingKey=x=>normal(x).replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
const CATEGORY_ORDER=[...new Set([...Object.keys(window.CAREER_CATEGORY_COLORS||{}),...JOBS.map(j=>j.category)])].filter(c=>JOBS.some(j=>j.category===c));
const categoryRank=new Map(CATEGORY_ORDER.map((c,i)=>[c,i]));
const kanaCollator=new Intl.Collator('ja',{usage:'sort',sensitivity:'variant',ignorePunctuation:true});
const SORTED_JOBS=[...JOBS].sort((a,b)=>categoryRank.get(a.category)-categoryRank.get(b.category)||kanaCollator.compare(readingKey(jobReading(a)||a.name),readingKey(jobReading(b)||b.name))||kanaCollator.compare(a.name,b.name));
function readingMarkup(j,cls='job-reading'){
 const reading=jobReading(j);
 return reading?`<span class="${cls}" title="${esc(reading)}">${esc(reading)}</span>`:'';
}
function readSaved(){try{const r=JSON.parse(localStorage.getItem('careerCompareSavedV1')||'[]');return Array.isArray(r)?[...new Set(r.filter(id=>BY_ID.has(id)))]:[]}catch{return []}}
const state={page:'entry',selected:null,view:'card',pageNumber:1,category:'',query:'',field:'',faculty:'',schoolGroup:'',schoolCourse:'',track:'',tags:[],favoriteOnly:false,favorites:readSaved(),tab:'overview',compare:[],diagnosis:[]};
// The number of results per page is independent of viewport size or orientation.
let PAGE_SIZE=20;
let pageSizeChoice='20';
let filtersOpen=false;
const srMobileFilters=window.matchMedia("(max-width: 760px)");
function pageCount(total){return Math.max(1,Math.ceil(total/PAGE_SIZE))}
function setFilterPanel(open,moveFocus=false){
 filtersOpen=Boolean(open);
 const panel=$('searchPanel'),mobile=srMobileFilters.matches,modal=filtersOpen&&mobile&&state.page==='explore';
 panel.hidden=!filtersOpen;
 $('exploreWorkspace').classList.toggle('filters-collapsed',!filtersOpen);
 $('filterToggle').setAttribute('aria-expanded',String(filtersOpen));
 $('filterToggleLabel').textContent=filtersOpen?'絞り込みを閉じる':'絞り込み';
 $('srFilterBackdrop').hidden=!modal;
 document.documentElement.classList.toggle('sr-filter-lock',modal);
 if(modal){panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');}
 else{panel.removeAttribute('role');panel.removeAttribute('aria-modal');}
 if(moveFocus)$('filterToggle').focus({preventScroll:true});
 else if(modal)panel.querySelector('button')?.focus({preventScroll:true});
}
let srLastCategory=null;
function srCategoryArrows(){
 const strip=$('srCategoryChips');
 $('srCategoryPrev').disabled=strip.scrollLeft<=2;
 $('srCategoryNext').disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-2;
}
function updateFilterCount(){
 const count=['field','faculty','schoolGroup','schoolCourse','track','favoriteOnly'].filter(k=>Boolean(state[k])).length+state.tags.length;
 $('filterCount').hidden=!count;
 $('filterCount').textContent=count?String(count):'';
 const any=Boolean(count||state.category||state.query);
 $('srClearAll').hidden=!any;
 const strip=$('srCategoryChips');
 strip.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===state.category)));
 if(srLastCategory!==state.category){
  srLastCategory=state.category;
  const chosen=strip.querySelector('[aria-pressed="true"]');
  if(chosen){if(!state.category)strip.scrollLeft=0;else if(chosen.offsetLeft<strip.scrollLeft||chosen.offsetLeft+chosen.offsetWidth>strip.scrollLeft+strip.clientWidth)strip.scrollLeft=chosen.offsetLeft-strip.clientWidth/2+chosen.offsetWidth/2;}
 }
 srCategoryArrows();
}
function srCompareTray(){
 const n=state.favorites.length;
 $('srCompareTray').hidden=!n;
 $('srCompareCount').textContent='気になる職業 '+n+'件';
 $('srCompareHint').textContent=n<2?'あと1職種で比較できます':'最大3職種を比較できます';
 $('srCompareButton').disabled=n<2;
 $('srSavedOnly').textContent=state.favoriteOnly?'保存済みを解除':'保存済みに絞る';
}
function scrollToResults(){
 const listing=$('listingPanel');
 if(listing.getBoundingClientRect().top<0)listing.scrollIntoView({block:'start',behavior:'instant'});
}


function saveFavorites(){try{localStorage.setItem('careerCompareSavedV1',JSON.stringify(state.favorites))}catch(e){console.warn('お気に入りを保存できません',e)}$('savedCount').textContent=String(state.favorites.length)}
const detailTrail=[];
let listOriginId=null;
function showPage(page){if(page!=='explore'&&filtersOpen)setFilterPanel(false);if(!$('jobModal').classList.contains('hidden')&&page!=='explore')closeModal('jobModal');state.page=page;['entry','diagnosis','explore','learning','saved'].forEach(name=>$(name+'Page').classList.toggle('hidden',name!==page));window.scrollTo(0,0);if(page==='explore'){updateTags();renderJobs()}if(page==='saved')renderSavedPage()}
function academicTerms(value){return String(value||'').split(/[、,，;；\n]+/).map(x=>x.trim()).filter(Boolean)}
function academicOptions(key, selectId, blankLabel){
 const counts=new Map();
 JOBS.forEach(j=>new Set(academicTerms(j[key])).forEach(v=>counts.set(v,(counts.get(v)||0)+1)));
 const sorted=[...counts.entries()].sort((a,b)=>a[0].localeCompare(b[0],'ja'));
 $(selectId).innerHTML=`<option value="">${blankLabel}</option>`+sorted.map(([name,n])=>`<option value="${esc(name)}">${esc(name)}（${n}職種）</option>`).join('');
}
function makeOptions(){const cats=CATEGORY_ORDER;
 $('srCategoryChips').innerHTML=['',...cats].map(c=>`<button type="button" data-category="${esc(c)}" aria-pressed="${!c}" style="${c?categoryStyle(c):''}">${c?'<span class="sr-category-dot" aria-hidden="true"></span>':''}${esc(c||'すべて')}</button>`).join('');
 $('categorySelect').innerHTML='<option value="">すべてのカテゴリ</option>'+cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');const tags=[...new Set(JOBS.flatMap(j=>j.tags))].sort((a,b)=>a.localeCompare(b,'ja'));$('tagSelect').innerHTML='<option value="">タグを追加</option>'+tags.map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join('');academicOptions('fields','fieldSelect','すべて');academicOptions('faculties','facultySelect','すべて');$('jobTotal').textContent=JOBS.length+'職種を掲載';}
function schoolOption(value,label,count){return '<option value="'+esc(value)+'">'+esc(label)+'（'+count+'職種）</option>'}
function makeSchoolOptions(){
 $('schoolGroupSelect').innerHTML='<option value="">すべて</option>'+Object.keys(SCHOOL_COURSES).map(g=>schoolOption(g,g,JOBS.filter(j=>hasSchoolGroup(j,g)).length)).join('');
 $('trackSelect').innerHTML='<option value="">すべて</option>'+TRACKS.map(t=>schoolOption(t,t,JOBS.filter(j=>j.track===t).length)).join('');
 updateSchoolCourses();
}
function updateSchoolCourses(){
 const groups=state.schoolGroup?[state.schoolGroup]:Object.keys(SCHOOL_COURSES);
 const selected=state.schoolCourse;
 if(selected&&state.schoolGroup&&COURSE_GROUP.get(selected)!==state.schoolGroup)state.schoolCourse='';
 $('schoolCourseSelect').innerHTML='<option value="">すべて</option>'+groups.map(g=>'<optgroup label="'+esc(g)+'">'+(SCHOOL_COURSES[g]||[]).map(c=>schoolOption(c,c,JOBS.filter(j=>jobCourses(j).includes(c)).length)).join('')+'</optgroup>').join('');
 $('schoolGroupSelect').value=state.schoolGroup;
 $('schoolCourseSelect').value=state.schoolCourse;
 $('trackSelect').value=state.track;
}
const searchCache=new Map();
function searchTerms(j){if(!searchCache.has(j.id))searchCache.set(j.id,[j.name,j.intro,j.overview,jobReading(j)].map(readingKey));return searchCache.get(j.id)}
function filtered(){const q=readingKey(state.query);return SORTED_JOBS.filter(j=>(!state.category||j.category===state.category)&&(!state.field||academicTerms(j.fields).includes(state.field))&&(!state.faculty||academicTerms(j.faculties).includes(state.faculty))&&(!state.schoolGroup||hasSchoolGroup(j,state.schoolGroup))&&(!state.schoolCourse||jobCourses(j).includes(state.schoolCourse))&&(!state.track||j.track===state.track)&&(!state.favoriteOnly||state.favorites.includes(j.id))&&state.tags.every(t=>j.tags.includes(t))&&(!q||searchTerms(j).some(v=>v.includes(q))))}
function updateTags(){const active=$('activeTags');active.innerHTML=[...([['query','検索'],['category','カテゴリ'],['favoriteOnly','保存済み']].filter(([key])=>state[key]).map(([key,title])=>`<button class="active-tag" type="button" data-clear-simple="${key}">${title}${key==='favoriteOnly'?'':'：'+esc(state[key])} ×</button>`)),...([['schoolGroup','教科'],['schoolCourse','科目'],['track','文理']].filter(([key])=>state[key]).map(([key,title])=>`<button class="active-tag school-active" type="button" data-clear-school="${key}">${title}：${esc(state[key])} ×</button>`)),...(state.field?[`<button class="active-tag academic-active" type="button" data-clear-academic="field">学問：${esc(state.field)} ×</button>`]:[]),...(state.faculty?[`<button class="active-tag academic-active" type="button" data-clear-academic="faculty">学部：${esc(state.faculty)} ×</button>`]:[]),...state.tags.map(t=>`<button class="active-tag" data-remove-tag="${esc(t)}" type="button">#${esc(t)} ×</button>`)].join('')||'';updateFilterCount();}
function setFilters(reset=true){if(reset)state.pageNumber=1;updateTags();renderJobs()}
function toggleTagFilter(tag){if(!tag)return;if(!$('jobModal').classList.contains('hidden'))closeModal('jobModal');const index=state.tags.indexOf(tag);if(index>=0)state.tags.splice(index,1);else state.tags.push(tag);state.pageNumber=1;state.favoriteOnly=false;$('onlyFavorites').checked=false;showPage('explore');setFilters();}
function toggleFavorite(id){const idx=state.favorites.indexOf(id);if(idx>=0)state.favorites.splice(idx,1);else state.favorites.push(id);saveFavorites();renderJobs(true);if(state.selected===id)renderDetail();if(state.page==='saved')renderSavedPage();}
function starButton(j){return `<button class="star ${state.favorites.includes(j.id)?'on':''}" type="button" data-fav="${j.id}" aria-pressed="${state.favorites.includes(j.id)}" aria-label="${state.favorites.includes(j.id)?'気になる職業から外す':'気になる職業に追加'}"> ${sr3Icon('star')}</button>`}
// Use the same occupation-category palette throughout the site.
function categoryStyle(category){
 const map=window.CAREER_CATEGORY_COLORS||{};
 const c=Object.prototype.hasOwnProperty.call(map,category)?map[category]:{color:'#64748B',ink:'#37404c',bg:'#edf0f4'};
 return `--category-color:${c.color};--category-ink:${c.ink};--category-bg:${c.bg}`;
}
// The real image is always attempted first. Missing files preserve the original image dimensions.
function showImageFallback(img){
 img.closest('.career-image-slot')?.classList.add('image-missing');
 img.setAttribute('aria-hidden','true');
}
function imageMarkup(j, cls, lazy=true, descriptive=false){
 const label=descriptive?j.name+'の職業イメージ':'';
 return `<span class="career-image-slot"><img class="${cls}" ${lazy?'loading="lazy" ':''}decoding="async" src="${esc(j.image)}" alt="${esc(label)}" onerror="showImageFallback(this)"><span class="career-image-placeholder">画像準備中</span></span>`;
}
// Do not duplicate academic classifications under a misleading specific-example label.
function hasSpecificExample(j,key,base){
 return Boolean(j[key]) && (Number(j.id)<=600 || j[key]!==j[base]);
}
function card(j){return `<div class="job-card ${state.selected===j.id?'selected':''}" data-job="${j.id}" style="${categoryStyle(j.category)}" role="button" tabindex="0" aria-label="${esc(j.name)}の詳細を見る">${imageMarkup(j,'job-image')}<div class="card-star">${starButton(j)}</div><div class="card-body"><div class="job-category">${esc(j.category)}</div><div class="job-name-block"><div class="job-name">${esc(j.name)}</div></div>${j.intro?`<p class="sr-card-intro">${esc(j.intro)}</p>`:''}<div class="job-tags">${j.tags.slice(0,4).map(t=>`<button type="button" class="job-tag ${state.tags.includes(t)?'active':''}" data-filter-tag="${esc(t)}" aria-label="タグ『${esc(t)}』で職業を絞り込む" aria-pressed="${state.tags.includes(t)}">#${esc(t)}</button>`).join('')}</div></div></div>`}
function listRow(j){return `<div class="job-row ${state.selected===j.id?'selected':''}" data-job="${j.id}" style="${categoryStyle(j.category)}" role="button" tabindex="0" aria-label="${esc(j.name)}の詳細を見る">${starButton(j)}<span class="id-num">${j.id}</span><span class="job-name-block">${readingMarkup(j)}<span class="job-name">${esc(j.name)}</span></span><span class="job-category">${esc(j.category)}</span></div>`}
function renderJobs(keepScroll=false){
 const arr=filtered(),pages=pageCount(arr.length);
 srCompareTray();
 $('srApplyFilters').textContent=arr.length.toLocaleString('ja-JP')+'件の職業を見る';
 state.pageNumber=Math.max(1,Math.min(state.pageNumber,pages));
 const start=(state.pageNumber-1)*PAGE_SIZE, end=Math.min(start+PAGE_SIZE,arr.length);
 $('resultCount').textContent=arr.length?`${arr.length.toLocaleString('ja-JP')}件の職業（${(start+1).toLocaleString('ja-JP')}〜${end.toLocaleString('ja-JP')}件を表示）`:'0件の職業';
 $('cardMode').classList.toggle('active',state.view==='card');
 $('listMode').classList.toggle('active',state.view==='list');
 $('cardMode').setAttribute('aria-pressed',state.view==='card');
 $('listMode').setAttribute('aria-pressed',state.view==='list');
 const jobs=arr.slice(start,end);
 $('jobList').className=state.view==='list'?'jobgrid joblist-view':'jobgrid';
 $('jobList').innerHTML=jobs.length?jobs.map(j=>state.view==='card'?card(j):listRow(j)).join(''):'<p class="notice">該当する職業がありません。検索条件を変更してください。</p>';
 $('pager').hidden=pages<=1;
 $('pager').innerHTML=pages<=1?'':`<button type="button" data-page="prev" ${state.pageNumber===1?'disabled':''}>← 前へ</button><span>${state.pageNumber} / ${pages}</span><button type="button" data-page="next" ${state.pageNumber===pages?'disabled':''}>次へ →</button><label>ページ <input type="number" min="1" max="${pages}" id="pageInput" aria-label="移動先ページ"></label><button type="button" data-page="jump">移動</button>`;
 if(!keepScroll)$('jobScroll').scrollTop=0;
}

// Small, consistent line icons: independent of external frameworks.
function sr3Icon(name){
 const paths={
  overview:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  work:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  study:'<path d="M3 5h5a4 4 0 0 1 4 4v12a4 4 0 0 0-4-4H3ZM21 5h-5a4 4 0 0 0-4 4v12a4 4 0 0 1 4-4h5Z"/>',
  route:'<circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h9a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h9"/>',
  star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  compare:'<rect x="3" y="4" width="7" height="16" rx="1.5"/><rect x="14" y="4" width="7" height="16" rx="1.5"/><path d="M6 9h1M17 9h1M6 13h1M17 13h1"/>',
  link:'<path d="M13 4h7v7M20 4l-9 9M20 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>',
  arrow:'<path d="M9 18l6-6-6-6"/>'
 };
 return '<svg class="sr3-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||'')+'</svg>';
}
function line(title,value){return `<div class="info-item"><strong>${esc(title)}</strong><p>${esc(value||'情報を準備中です。')}</p></div>`}
function renderDetail(){
 const j=BY_ID.get(state.selected);
 if(!j){$('detail').innerHTML='<div class="placeholder-detail"><span>⌕</span><h2>気になる職業を選んでください</h2><p>職業を選ぶと詳細を表示します。</p></div>';return}
 // Apply the category palette to the entire detail content, not just its hero.
 $('detail').setAttribute('style',categoryStyle(j.category));
 const status=state.favorites.includes(j.id);
 const detailed=Boolean(j.workDescription);
 const work=
   line('どんな仕事？',j.intro)+
   (detailed && j.workDescription!==j.intro?line('仕事内容の詳しい説明',j.workDescription):'<div class="info-item source-note"><strong>仕事内容について</strong><p>この職業固有の紹介文を掲載しています。より詳しい作業内容は、参考資料や職業情報サイトで確認できます。</p></div>')+
   (j.dailyTasks?line('仕事内容に含まれる業務・活動',j.dailyTasks):'')+
   (j.socialRole?line('社会の中での役割',j.socialRole):'')+
   (j.requiredSkills?line('役立つ力を考えるヒント',j.requiredSkills):'')+
   (j.dailyTasks?'':line('仕事に関係するキーワード',j.workFocus))+
   `<div class="info-item inquiry-note"><strong>調べてみよう</strong><p>この仕事では、具体的にどのような業務を担当するのだろう？ 仕事の一日の流れも調べてみよう。</p></div>`;
 const study=
   `<div class="info-item school-study"><strong>高校での学びとのつながり</strong><p class="track-inline">${esc(j.track||'分類なし')}</p><div class="school-detail-chips">${jobCourses(j).map(c=>`<button type="button" class="school-course-chip" data-school-course="${esc(c)}">${esc(c)}</button>`).join('')}</div><p class="school-study-note">仕事に関連する学びの例です。履修や文理選択を指定するものではありません。${['456','457','458','459','460','464','467'].includes(j.id)?' 教える専門分野により関連科目は変わります。':''}</p></div>`+
   `<div class="info-item"><strong>関連する学問の系統</strong><div class="school-detail-chips">${academicTerms(j.fields).map(f=>`<button type="button" class="school-course-chip" data-academic-field="${esc(f)}">${esc(f)}</button>`).join('')}</div></div>`+
   `<div class="info-item"><strong>関連する学部・学科の系統</strong><div class="school-detail-chips">${academicTerms(j.faculties).map(f=>`<button type="button" class="school-course-chip" data-faculty-field="${esc(f)}">${esc(f)}</button>`).join('')||'専門分野によって異なります。'}</div></div>`+
   (hasSpecificExample(j,'originalFields','fields')?`<div class="info-item academic-original"><strong>具体的な学問の例</strong><p>${esc(j.originalFields)}</p></div>`:'')+
   (hasSpecificExample(j,'originalFaculties','faculties')?`<div class="info-item academic-original"><strong>具体的な学部・学科の例</strong><p>${esc(j.originalFaculties)}</p></div>`:'')+
   line('大学・専門学校などで学ぶ意味',j.studyConnection||j.studyValue)+
   `<p class="academic-disclaimer">学問25系統・学部19系統は、進路探究用に作成した暫定分類です。具体的な大学・学部名や進学可能性を限定するものではありません。</p>`;
 const route=
   line('主な進路ルート',j.routeDetails||j.pathway)+
   line(j.qualificationDetail?'資格・免許の位置づけ':'資格・免許について（原データの概要）',j.qualificationDetail||j.qualification)+
   line('進学と専門性',j.studyConnection||j.studyValue)+
   `<div class="info-item inquiry-note"><strong>進路選択のチェックポイント</strong><p>資格は法令上の必須条件？ それとも取得すると有利になるもの？ 志望する進路ごとに募集要項・資格制度を確認しよう。</p></div>`+
   line('参照情報',j.source||'職業データ・校内編集資料')+
   (j.sourceUrl?`<div class="info-item"><a href="${esc(j.sourceUrl)}" target="_blank" rel="noopener noreferrer">参照元のページを開く ↗</a></div>`:'');
 const overviewText=j.overview||j.workDescription;
 const overview=
   (overviewText?line('仕事の概要',overviewText):'')+
   '<div class="detail-overview-grid">'+
   (j.socialRole?line('社会での役割',j.socialRole):'')+
   (j.requiredSkills?line('求められる力',j.requiredSkills):'')+
   line('関連学問',j.fields)+
   line('関連学部・学科',j.faculties)+
   line('文理区分',j.track)+
   line('進路の目安',j.pathway)+
   '</div>';
 const tabs={overview,work,study,route};
 const tabItems=[['overview','概要'],['work','仕事内容'],['study','学び'],['route','進路・資格']];
 const actions=`<div class="detail-action"><button type="button" data-detail-fav="${j.id}" aria-pressed="${status}" class="${status?'saved':''}">${sr3Icon(status?'check':'star')}<span>${status?'保存済み':'気になる職業に追加'}</span></button><button class="compare-action" type="button" id="detailCompare">${sr3Icon('compare')}<span>保存した職業を比較 <span class="sr3-count">${state.favorites.length}</span></span></button><a class="permalink" href="careers/${encodeURIComponent(j.id)}/">${sr3Icon('link')}<span>個別ページ</span></a></div>`;
 $('detail').innerHTML=`<div class="detail-hero">${imageMarkup(j,'detail-cover',false,true)}<div class="detail-heading"><span class="detail-category">${esc(j.category)}</span>${readingMarkup(j,'detail-reading')}<h2 class="detail-title">${esc(j.name)}</h2>${j.intro?`<p class="detail-intro">${esc(j.intro)}</p>`:''}<div class="detail-tags">${j.tags.map(t=>`<button type="button" class="detail-tag ${state.tags.includes(t)?'active':''}" data-filter-tag="${esc(t)}" aria-pressed="${state.tags.includes(t)}">#${esc(t)}</button>`).join('')}</div></div></div>${actions}<div class="detail-content"><div class="detail-tabs" role="tablist" aria-label="職業情報の表示項目">${tabItems.map(([id,t])=>`<button type="button" role="tab" id="sr3DetailTab-${id}" data-detail-tab="${id}" aria-selected="${state.tab===id}" tabindex="${state.tab===id?0:-1}" aria-controls="jobDetailInfo" class="${state.tab===id?'active':''}">${sr3Icon(id)}<span>${t}</span></button>`).join('')}</div><div class="detail-info" id="jobDetailInfo" role="tabpanel" aria-labelledby="sr3DetailTab-${state.tab}" tabindex="0">${tabs[state.tab]||overview}</div></div>`;

}

// Related jobs use two independent rankings over the existing master data.
const RELATED_KEYS=['tags','fields','faculties','schoolSubjects'];
let relatedIndex=null;
const relatedCache=new Map();
function relatedTerms(j,key){
 return new Set(key==='tags'?(j.tags||[]):key==='schoolSubjects'?jobCourses(j):academicTerms(j[key]));
}
function relatedWorkParts(j){
 return new Set([j.intro,j.overview,j.workDescription,j.dailyTasks].flatMap(v=>normal(v).split(/[。！？!?／\n]+/u)).filter(Boolean));
}
function relatedWorkTokens(j,commonParts,nameOnly=false){
 // Binary character bigrams: repeated introduction text does not inflate a match.
 // Ignore punctuation boundaries; this works without a Japanese tokenizer.
 const tokens=new Set();
 for(const value of nameOnly?[j.name]:[j.name,...[...relatedWorkParts(j)].filter(v=>!commonParts.has(v))]){
  for(const part of normal(value).split(/[^\p{L}\p{N}]+/u)){
   const chars=Array.from(part);
   for(let i=0;i+1<chars.length;i++)tokens.add(chars[i]+chars[i+1]);
  }
 }
 return tokens;
}
function prepareRelatedIndex(){
 if(relatedIndex)return relatedIndex;
 const frequencies=Object.fromEntries([...RELATED_KEYS,'work'].map(key=>[key,new Map()]));
 const partFrequency=new Map();
 for(const j of JOBS)for(const part of relatedWorkParts(j))partFrequency.set(part,(partFrequency.get(part)||0)+1);
 const commonParts=new Set([...partFrequency].filter(([part,n])=>n>=12).map(([part])=>part));
 const records=JOBS.map(job=>{
  const sets=Object.fromEntries(RELATED_KEYS.map(key=>[key,relatedTerms(job,key)]));
  sets.work=relatedWorkTokens(job,commonParts);
  for(const [key,terms] of Object.entries(sets))for(const term of terms){
   const f=frequencies[key];f.set(term,(f.get(term)||0)+1);
  }
  return {job,sets,nameTokens:relatedWorkTokens(job,commonParts,true)};
 });
 // Frequent terms such as broadly applicable tags count less than specific ones.
 const weights=Object.fromEntries(Object.entries(frequencies).map(([key,f])=>[key,new Map([...f].map(([term,n])=>[term,1+Math.log((JOBS.length+1)/(n+1))]))]));
 for(const r of records){
  r.totals=Object.fromEntries(RELATED_KEYS.map(key=>[key,[...r.sets[key]].reduce((v,t)=>v+weights[key].get(t),0)]));
  r.workNorm=Math.sqrt([...r.sets.work].reduce((v,t)=>v+weights.work.get(t)**2,0));
 }
 relatedIndex={records,byId:new Map(records.map(r=>[r.job.id,r])),weights};
 return relatedIndex;
}
function relatedOverlap(a,b,key,weights){
 const terms=[...a.sets[key]].filter(t=>b.sets[key].has(t));
 const common=terms.reduce((v,t)=>v+weights[key].get(t),0);
 const union=a.totals[key]+b.totals[key]-common;
 return {terms,score:union>0?common/union:0};
}
function relatedWorkScore(a,b,w){
 const [small,large]=a.sets.work.size<=b.sets.work.size?[a.sets.work,b.sets.work]:[b.sets.work,a.sets.work];
 let sum=0;for(const term of small)if(large.has(term))sum+=w.get(term)**2;
 return a.workNorm&&b.workNorm?Math.min(1,sum/(a.workNorm*b.workNorm)):0;
}
function relatedNameScore(a,b,w){
 const coverage=(x,y)=>{let total=0,common=0;for(const t of x.nameTokens){const weight=w.get(t)**2;total+=weight;if(y.sets.work.has(t))common+=weight;}return total?common/total:0;};
 return Math.max(coverage(a,b),coverage(b,a));
}
function relatedFor(j){
 if(relatedCache.has(j.id))return relatedCache.get(j.id);
 const {records,byId,weights}=prepareRelatedIndex(),a=byId.get(j.id);
 if(!a)return {similar:[],connected:[]};
 const rows=records.filter(b=>b.job.id!==j.id).map(b=>{
  const shared=Object.fromEntries(RELATED_KEYS.map(key=>[key,relatedOverlap(a,b,key,weights)]));
  const work=relatedWorkScore(a,b,weights.work),sameCategory=j.category===b.job.category;
  const {tags,fields,faculties,schoolSubjects}=shared;
  // Work similarity prioritizes actual job text, then tags and category.
  const similarScore=.57*work+.18*relatedNameScore(a,b,weights.work)+.12*tags.score+.08*Number(sameCategory)+.05*fields.score;
  // Connections prioritize study/interest overlap independently of category.
  const connectedScore=.35*fields.score+.25*tags.score+.20*faculties.score+.15*schoolSubjects.score+.05*work;
  return {job:b.job,sameCategory,shared,work,similarScore,connectedScore};
 });
 const ranked=(key,source=rows)=>[...source].sort((a,b)=>b[key]-a[key]||a.job.id.localeCompare(b.job.id));
 const similar=ranked('similarScore').slice(0,3);
 const used=new Set(similar.map(r=>r.job.id));
 const candidates=ranked('connectedScore',rows.filter(r=>!used.has(r.job.id)&&RELATED_KEYS.some(key=>r.shared[key].terms.length)));
 // Different categories are preferred when the shared-learning evidence is substantive.
 // Avoid selecting an implausible cross-category job merely to fill a slot.
 const best=candidates[0]?.connectedScore||0;
 const cross=candidates.filter(r=>!r.sameCategory&&r.connectedScore>=Math.max(.08,best*.60)&&(r.shared.fields.terms.length||r.shared.tags.terms.length));
 const connected=[];
 const take=(pool,max)=>{for(const r of pool){if(connected.length>=max)break;if(used.has(r.job.id))continue;connected.push(r);used.add(r.job.id)}};
 take(cross,3);take(candidates,3);
 function reason(r,mode){
  const labels={tags:'タグ',fields:'学問',faculties:'学部',schoolSubjects:'高校科目'};
  const keys=mode==='similar'?['tags','fields','faculties','schoolSubjects']:['fields','tags','faculties','schoolSubjects'];
  const reasons=[];
  if(mode==='similar'&&r.work>=.12)reasons.push('仕事内容の文章に共通点');
  for(const key of keys){
   const terms=[...r.shared[key].terms].sort((x,y)=>weights[key].get(y)-weights[key].get(x)||x.localeCompare(y,'ja'));
   if(terms.length)reasons.push(labels[key]+'：'+terms.slice(0,key==='tags'?2:1).join('・'));
   if(reasons.length>=3)break;
  }
  if(mode==='similar'&&r.sameCategory&&reasons.length<3)reasons.push('同じカテゴリ');
  if(!reasons.length&&r.work>0)reasons.push('仕事内容の文章に共通点');
  return {job:r.job,reasons,score:mode==='similar'?r.similarScore:r.connectedScore};
 }
 const result={similar:similar.map(r=>reason(r,'similar')),connected:connected.map(r=>reason(r,'connected'))};
 // Bounded cache: navigating back is quick without keeping every computed ranking.
 if(relatedCache.size>=64)relatedCache.delete(relatedCache.keys().next().value);
 relatedCache.set(j.id,result);
 return result;
}
function renderRelated(j){
 const {similar,connected}=relatedFor(j);
 const group=(title,rows)=>'<div class="related-group"><h4>'+esc(title)+'</h4>'+
  (rows.length?'<div class="related-grid">'+rows.map(({job:k,reasons})=>`<button type="button" class="related-card" style="${categoryStyle(k.category)}" data-related-job="${esc(k.id)}">${imageMarkup(k,'related-image')}<span class="related-name">${esc(k.name)}</span><span class="related-category">${esc(k.category)}</span><span class="related-reason">${reasons.map(r=>`<span>${esc(r)}</span>`).join('')}</span></button>`).join('')+'</div>':'<p class="muted">共通点のある職業は見つかりませんでした。</p>')+'</div>';
 $('relatedJobs').innerHTML='<h3 id="relatedTitle">関連する職業・似ている職業</h3><p class="related-note">仕事内容や登録された学問・タグなどの共通点から表示しています。</p>'+group('仕事内容が近い職業',similar)+group('興味や学びがつながる職業',connected);
}
function selectJob(id,fromRelated=false){
 if(!BY_ID.has(id))return;
 if(fromRelated&&state.selected)detailTrail.push(state.selected);
 else {detailTrail.length=0;listOriginId=id;}
 state.selected=id;state.tab='overview';renderDetail();renderRelated(BY_ID.get(id));
 $('previousJob').hidden=!detailTrail.length;
 $('jobModalScroll').scrollTop=0;
 if($('jobModal').classList.contains('hidden'))openModal('jobModal');
 else $('jobModal').querySelector('[data-close]').focus({preventScroll:true});
 resetJobModalScroll(id);
}
function resetJobModalScroll(id){
 const reset=()=>{if(state.selected!==id||$('jobModal').classList.contains('hidden'))return;[$('jobModal'),$('jobModal').querySelector('.modal-panel'),$('jobModalScroll')].forEach(el=>{if(el)el.scrollTop=0;});};
 reset();requestAnimationFrame(()=>{reset();requestAnimationFrame(reset);});
}
const modalStack=[];
function syncModals(){
 const top=modalStack[modalStack.length-1];
 document.querySelector('.shell').inert=Boolean(top);
 document.querySelectorAll('.modal').forEach(m=>{m.inert=m.id!==top?.id; m.style.zIndex=m.id===top?.id?'30':'20'});
 document.body.style.overflow=top?'hidden':'';
}
function openModal(id){if(modalStack.some(x=>x.id===id))return;modalStack.push({id,focus:document.activeElement});$(id).classList.remove('hidden');syncModals();$(id).querySelector('[data-close]')?.focus({preventScroll:true})}
function closeModal(id){
 const i=modalStack.findIndex(x=>x.id===id);if(i<0)return;
 const entry=modalStack.splice(i,1)[0];$(id).classList.add('hidden');syncModals();
 if(id==='jobModal'){state.selected=null;detailTrail.length=0;const top=modalStack[modalStack.length-1];const origin=top||state.page==='saved'?entry.focus:document.querySelector(`#jobList [data-job="${listOriginId}"]`);((origin?.isConnected&&origin.getClientRects().length?origin:null)||(state.page==='saved'?$('sr4Explore'):$('cardMode'))).focus({preventScroll:true});}
 else if(entry.focus?.isConnected)entry.focus.focus({preventScroll:true});else modalStack[modalStack.length-1]&&$(modalStack[modalStack.length-1].id).querySelector('[data-close]')?.focus({preventScroll:true});
}
function exploreAcademic(type,value){
 if(!$('academicModal').classList.contains('hidden'))closeModal('academicModal');
 if(!$('jobModal').classList.contains('hidden'))closeModal('jobModal');
 $('clearFilters').click();state[type]=value;$(type+'Select').value=value;state.pageNumber=1;showPage('explore');
}
const STUDY_IMAGES={"academic": {"スポーツ・体育": "academic-01.webp", "人文・歴史・哲学": "academic-02.webp", "医学・歯学": "academic-03.webp", "国際・語学・文化": "academic-04.webp", "建築・土木・都市": "academic-05.webp", "心理学": "academic-06.webp", "情報・コンピュータ": "academic-07.webp", "政治・行政・公共政策": "academic-08.webp", "教育・保育": "academic-09.webp", "数学・統計": "academic-10.webp", "機械・電気電子・工学": "academic-11.webp", "法学": "academic-12.webp", "物理・化学・地球科学": "academic-13.webp", "環境・エネルギー": "academic-14.webp", "生命・生物": "academic-15.webp", "看護・保健・リハビリ": "academic-16.webp", "社会学・人間科学": "academic-17.webp", "福祉・社会保障": "academic-18.webp", "経営・商・会計": "academic-19.webp", "経済・金融": "academic-20.webp", "芸術・デザイン・メディア": "academic-21.webp", "薬学": "academic-22.webp", "観光・サービス": "academic-23.webp", "農林水産・獣医": "academic-24.webp", "食・栄養・生活科学": "academic-25.webp"}, "faculty": {"文学・人文系": "faculty-01.webp", "外国語・国際系": "faculty-02.webp", "法・政治・政策系": "faculty-03.webp", "経済・経営・商系": "faculty-04.webp", "社会・心理・福祉系": "faculty-05.webp", "教育・保育系": "faculty-06.webp", "理学系": "faculty-07.webp", "工学系": "faculty-08.webp", "情報・データ系": "faculty-09.webp", "建築・都市系": "faculty-10.webp", "生命・環境系": "faculty-11.webp", "農学・水産・獣医系": "faculty-12.webp", "医学・歯学系": "faculty-13.webp", "薬学系": "faculty-14.webp", "看護・保健・リハビリ系": "faculty-15.webp", "生活・栄養・家政系": "faculty-16.webp", "体育・スポーツ系": "faculty-17.webp", "芸術・デザイン・メディア系": "faculty-18.webp", "観光・地域・総合系": "faculty-19.webp"}};
function studyImage(name,isFaculty,detail=false){const file=STUDY_IMAGES[isFaculty?"faculty":"academic"][name];return `<span class="study-image-frame ${detail?"study-image-detail":""}"><span class="study-image-placeholder" aria-hidden="true">◇</span>${file?`<img src="assets/study-images/${file}" alt="${esc(name)}の学びのイメージ" width="1600" height="900" loading="${detail?"eager":"lazy"}" decoding="async">`:""}</span>`;}
document.addEventListener("error",e=>{if(e.target.matches?.(".study-image-frame img"))e.target.hidden=true;},true);
function styleStudyDetail(field,count,isFaculty=false){
 const content=$('academicContent');
 const intro=content.querySelector('.info-item');
 const summary=intro?.querySelector('p')?.textContent||'';
 intro?.remove();
 const hero=document.createElement('section');hero.className='study-detail-hero';
 hero.innerHTML=`<div class="study-detail-kicker">${isFaculty?'学部・学科':'学問'} / EXPLORE STUDIES</div><h3>${esc(field)}</h3><p>${esc(summary)}</p><span class="study-detail-count">関連職業 ${count}件</span>${studyImage(field,isFaculty,true)}`;
 const grid=document.createElement('div');grid.className='study-detail-grid';
 const links=document.createElement('section');links.className='study-detail-links';
 const heading=document.createElement('h3');heading.textContent='学びを広げる';links.append(heading);
 const foot=document.createElement('div');foot.className='study-detail-foot';
 [...content.children].forEach(el=>{if(el.classList.contains('academic-disclaimer')||el.classList.contains('learning-options'))foot.append(el);else if(el.querySelector('.school-detail-chips'))links.append(el);else grid.append(el)});
 content.replaceChildren(hero,grid,links,foot);
 const cta=foot.querySelector('.learning-options');if(cta)foot.prepend(cta);
 const file=STUDY_IMAGES[isFaculty?"faculty":"academic"][field];if(file){const link=document.createElement("a");link.className="permalink";link.href=(isFaculty?"faculty/":"academic/")+file.match(/-(\d+)\.webp$/)[1]+"/";link.textContent="個別ページを開く ↗";foot.append(link);}
}
function openAcademic(field){
 const d=window.CAREER_ACADEMIC_FIELDS?.[field];if(!d)return;
 const jobs=JOBS.filter(j=>academicTerms(j.fields).includes(field));
 $('academicTitle').textContent=field;
 const labels=['どんな学問？','何を学ぶ？','どんな問いを探究する？','身につく力','高校での学びとのつながり','関連学部・学科の例'];
 $('academicContent').innerHTML=d.slice(0,6).map((v,i)=>`<div class="info-item ${i===2?'inquiry-note':''}"><strong>${labels[i]}</strong><p>${esc(v)}</p></div>`).join('')+`<div class="info-item"><strong>関連する学問</strong><div class="school-detail-chips">${academicTerms(d[6]).map(f=>`<button type="button" class="school-course-chip" data-academic-field="${esc(f)}">${esc(f)}</button>`).join('')}</div></div><div class="info-item learning-options"><button type="button" data-academic-search="${esc(field)}">関連職業をすべて見る（${jobs.length}職種） →</button></div><p class="academic-disclaimer">学問の内容や学部名は大学によって異なります。関連職業は進路探究の参考であり、就職や履修の必須条件ではありません。</p>`;
 const related=Object.entries(window.CAREER_FACULTY_FIELDS||{}).filter(([k,v])=>academicTerms(v[8]).includes(field)).map(([k])=>k);if(related.length)$('academicContent').insertAdjacentHTML('beforeend',`<div class="info-item"><strong>関連する学部系統</strong><div class="school-detail-chips">${facultyChips(related.join('、'),'faculty-field')}</div></div>`);
 styleStudyDetail(field,jobs.length);$('academicScroll').scrollTop=0;openModal('academicModal');
}
function facultyChips(values,attr){return academicTerms(values).map(f=>`<button type="button" class="school-course-chip" data-${attr}="${esc(f)}">${esc(f)}</button>`).join('')}
function openFaculty(field){
 const d=window.CAREER_FACULTY_FIELDS?.[field];if(!d)return;
 const jobs=JOBS.filter(j=>academicTerms(j.faculties).includes(field));
 const labels=['どんな学部？','代表的な学科・専攻','大学での学び方','卒業までの学び','高校での学びとのつながり','資格・免許','卒業後の進路','似ている学部との違い'];
 $('academicTitle').textContent=field;
 $('academicContent').innerHTML=d.slice(0,8).map((v,i)=>`<div class="info-item ${i===7?'inquiry-note':''}"><strong>${labels[i]}</strong><p>${esc(v)}</p></div>`).join('')+`<div class="info-item"><strong>関連する学問</strong><div class="school-detail-chips">${facultyChips(d[8],'academic-field')}</div></div><div class="info-item"><strong>比較したい学部系統</strong><div class="school-detail-chips">${facultyChips(d[9],'faculty-field')}</div></div><div class="info-item learning-options"><button type="button" data-faculty-search="${esc(field)}">関連職業をすべて見る（${jobs.length}件） →</button></div><p class="academic-disclaimer">学部系統は独自分類です。授業・資格取得要件は大学や課程により異なるため、志望大学の公式情報を確認してください。</p>`;
 styleStudyDetail(field,jobs.length,true);$('academicScroll').scrollTop=0;openModal('academicModal');
}
function boot(){
 if(window.CAREER_APP_READY)return;
 $('homeBtn').addEventListener('click',()=>showPage('entry'));
 document.querySelectorAll('[data-back]').forEach(b=>b.addEventListener('click',()=>showPage('entry')));
 $('toDiagnosis').addEventListener('click',()=>showPage('diagnosis'));
 $('toExplore').addEventListener('click',()=>showPage('explore'));
 let studyMode='field';
 function renderStudyCards(){
  const isField=studyMode==='field', data=isField?window.CAREER_ACADEMIC_FIELDS:window.CAREER_FACULTY_FIELDS, key=isField?'fields':'faculties', q=$('studySearch').value.trim().toLowerCase();
  $('studyFieldSection').hidden=!isField;$('studyFacultySection').hidden=isField;
  document.querySelectorAll('[data-study-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.studyMode===studyMode)));
  const counts=new Map();JOBS.forEach(j=>new Set(academicTerms(j[key])).forEach(v=>counts.set(v,(counts.get(v)||0)+1)));
  const entries=Object.entries(data||{}).filter(([name,d])=>!q||[name,...d].join(' ').toLowerCase().includes(q));
  $(isField?'learningFields':'learningFaculties').innerHTML=entries.map(([name,d])=>`<button class="study-card" type="button" data-learning-type="${studyMode}" data-learning-value="${esc(name)}">${studyImage(name,!isField)}<span class="study-card-copy"><strong>${esc(name)}</strong><span class="study-description">${esc(d[0])}</span><span class="study-topics">${esc(d[1])}</span><span class="study-card-footer"><span>関連職業 ${counts.get(name)||0}件</span><span class="study-arrow" aria-hidden="true">→</span></span></span></button>`).join('')||'<p>該当する分野がありません。</p>';
  $('studyCount').textContent=`${entries.length}件の${isField?'学問':'学部系統'}`;
 }
 $('toLearning').addEventListener('click',()=>{renderStudyCards();showPage('learning')});
 $('studySearch').addEventListener('input',renderStudyCards);
 document.querySelectorAll('[data-study-mode]').forEach(b=>b.addEventListener('click',()=>{studyMode=b.dataset.studyMode;renderStudyCards()}));
 $('learningPage').addEventListener('click',e=>{
  const b=e.target.closest('[data-learning-type]');if(!b)return;
  const type=b.dataset.learningType;if(!['field','faculty'].includes(type))return;
  if(type==='field')openAcademic(b.dataset.learningValue);else openFaculty(b.dataset.learningValue);
 });
 $('academicContent').addEventListener('click',e=>{const f=e.target.closest('[data-academic-field]');if(f){openAcademic(f.dataset.academicField);return}const g=e.target.closest('[data-faculty-field]');if(g){openFaculty(g.dataset.facultyField);return}const h=e.target.closest('[data-faculty-search]');if(h){exploreAcademic('faculty',h.dataset.facultySearch);return}const b=e.target.closest('[data-academic-search]');if(b)exploreAcademic('field',b.dataset.academicSearch)});
 $('detail').addEventListener('click',e=>{const b=e.target.closest('[data-academic-field]');if(b)openAcademic(b.dataset.academicField);const g=e.target.closest('[data-faculty-field]');if(g)openFaculty(g.dataset.facultyField)});
 if(!JOBS.length)throw new Error('職業データが読み込まれていません。');
 $('previousJob').addEventListener('click',()=>{
 const id=detailTrail.pop();if(!id)return;
 state.selected=id;state.tab='overview';renderDetail();renderRelated(BY_ID.get(id));$('previousJob').hidden=!detailTrail.length;$('jobModalScroll').scrollTop=0;$('jobModal').querySelector('[data-close]').focus({preventScroll:true});resetJobModalScroll(id);
});
$('relatedJobs').addEventListener('click',e=>{const b=e.target.closest('[data-related-job]');if(b)selectJob(b.dataset.relatedJob,true)});

$('schoolGroupSelect').addEventListener('change',e=>{state.schoolGroup=e.target.value;state.schoolCourse='';updateSchoolCourses();setFilters()});
 $('schoolCourseSelect').addEventListener('change',e=>{state.schoolCourse=e.target.value;updateSchoolCourses();setFilters()});
 $('trackSelect').addEventListener('change',e=>{state.track=e.target.value;setFilters()});
 $('detail').addEventListener('keydown',e=>{
  const tab=e.target.closest('[data-detail-tab]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();const tabs=[...$('detail').querySelectorAll('[data-detail-tab]')];let i=tabs.indexOf(tab);
  if(e.key==='Home')i=0;else if(e.key==='End')i=tabs.length-1;else i=(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
  tabs[i].click();
 });
 $('filterToggle').addEventListener('click',()=>setFilterPanel(!filtersOpen));
 $('closeFilters').addEventListener('click',()=>setFilterPanel(false,true));
 $('pageSize').addEventListener('change',e=>{
  const choice=e.target.value;
  if(!['20','50','100','all'].includes(choice)){e.target.value=pageSizeChoice;return}
  pageSizeChoice=choice;
  PAGE_SIZE=choice==='all'?Math.max(1,JOBS.length):Number(choice);
  state.pageNumber=1;
  renderJobs();
  scrollToResults();
 });
 setFilterPanel(false);
 $('srCategoryChips').addEventListener('click',e=>{const b=e.target.closest('[data-category]');if(!b)return;state.category=b.dataset.category;$('categorySelect').value=state.category;setFilters()});
 $('srCategoryPrev').addEventListener('click',()=>{const e=$('srCategoryChips');e.scrollBy({left:-Math.max(180,e.clientWidth*.75),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
 $('srCategoryNext').addEventListener('click',()=>{const e=$('srCategoryChips');e.scrollBy({left:Math.max(180,e.clientWidth*.75),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
 $('srCategoryChips').addEventListener('scroll',srCategoryArrows,{passive:true});
 window.addEventListener('resize',srCategoryArrows,{passive:true});
 $('srClearAll').addEventListener('click',()=>$('clearFilters').click());
 $('srApplyFilters').addEventListener('click',()=>setFilterPanel(false,true));
 $('srFilterBackdrop').addEventListener('click',()=>setFilterPanel(false,true));
 $('srCompareButton').addEventListener('click',openCompare);
 $('srSavedOnly').addEventListener('click',()=>{state.favoriteOnly=!state.favoriteOnly;$('onlyFavorites').checked=state.favoriteOnly;setFilters()});
 const srFilterResize=()=>{if(filtersOpen)setFilterPanel(false)};
 if(srMobileFilters.addEventListener)srMobileFilters.addEventListener('change',srFilterResize);else srMobileFilters.addListener(srFilterResize);
 document.addEventListener('keydown',e=>{
  if(!filtersOpen||!srMobileFilters.matches||state.page!=='explore')return;
  if(e.key==='Escape'){e.preventDefault();setFilterPanel(false,true)}
  if(e.key==='Tab'){
   const items=[...$('searchPanel').querySelectorAll('button,select,input')].filter(x=>!x.disabled&&x.getClientRects().length);
   const first=items[0],last=items[items.length-1];
   if(!items.includes(document.activeElement)||(e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last)){e.preventDefault();(e.shiftKey?last:first)?.focus()}
  }
 });
 $('topCompare').addEventListener('click',()=>showPage('saved'));$('searchInput').addEventListener('input',e=>{state.query=e.target.value;setFilters()});$('categorySelect').addEventListener('change',e=>{state.category=e.target.value;setFilters()});$('tagSelect').addEventListener('change',e=>{if(e.target.value&&!state.tags.includes(e.target.value))state.tags.push(e.target.value);e.target.value='';setFilters()});$('fieldSelect').addEventListener('change',e=>{state.field=e.target.value;setFilters()});$('facultySelect').addEventListener('change',e=>{state.faculty=e.target.value;setFilters()});$('onlyFavorites').addEventListener('change',e=>{state.favoriteOnly=e.target.checked;setFilters()});$('activeTags').addEventListener('click',e=>{const simple=e.target.closest('[data-clear-simple]');if(simple){const k=simple.dataset.clearSimple;if(k==='query'){state.query='';$('searchInput').value=''}else if(k==='category'){state.category='';$('categorySelect').value=''}else if(k==='favoriteOnly'){state.favoriteOnly=false;$('onlyFavorites').checked=false}setFilters();return}const school=e.target.closest('[data-clear-school]');if(school){const k=school.dataset.clearSchool;if(['schoolGroup','schoolCourse','track'].includes(k)){state[k]='';if(k==='schoolGroup')state.schoolCourse='';updateSchoolCourses();setFilters();}return}const a=e.target.closest('[data-clear-academic]');if(a){const type=a.dataset.clearAcademic;state[type]='';$(type==='field'?'fieldSelect':'facultySelect').value='';setFilters();return}const b=e.target.closest('[data-remove-tag]');if(b){state.tags=state.tags.filter(t=>t!==b.dataset.removeTag);setFilters()}});$('clearFilters').addEventListener('click',()=>{state.query='';state.category='';state.field='';state.faculty='';state.schoolGroup='';state.schoolCourse='';state.track='';updateSchoolCourses();state.tags=[];state.favoriteOnly=false;$('searchInput').value='';$('categorySelect').value='';$('fieldSelect').value='';$('facultySelect').value='';$('tagSelect').value='';$('onlyFavorites').checked=false;setFilters()});$('cardMode').addEventListener('click',()=>{state.view='card';state.pageNumber=1;renderJobs()});$('listMode').addEventListener('click',()=>{state.view='list';state.pageNumber=1;renderJobs()});$('jobList').addEventListener('click',e=>{const tag=e.target.closest('[data-filter-tag]');if(tag){e.stopPropagation();toggleTagFilter(tag.dataset.filterTag);return}const fav=e.target.closest('[data-fav]');if(fav){e.stopPropagation();const id=fav.dataset.fav;toggleFavorite(id);$('jobList').querySelector('[data-fav="'+id+'"]')?.focus({preventScroll:true});return}const item=e.target.closest('[data-job]');if(item)selectJob(item.dataset.job)});$('jobList').addEventListener('keydown',e=>{if(e.target.matches('[data-job]')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selectJob(e.target.dataset.job)}});$('pager').addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(!b)return;const max=pageCount(filtered().length);if(b.dataset.page==='prev')state.pageNumber=Math.max(1,state.pageNumber-1);else if(b.dataset.page==='next')state.pageNumber=Math.min(max,state.pageNumber+1);else{const n=Number($('pageInput')?.value);if(!Number.isInteger(n)||n<1||n>max){alert(`1〜${max}のページ番号を入力してください。`);return}state.pageNumber=n}renderJobs();scrollToResults()});$('detail').addEventListener('click',e=>{const course=e.target.closest('[data-school-course]');if(course){state.schoolCourse=course.dataset.schoolCourse;state.schoolGroup=COURSE_GROUP.get(state.schoolCourse)||'';updateSchoolCourses();closeModal('jobModal');if(state.page!=='explore')showPage('explore');setFilters();return}const tag=e.target.closest('[data-filter-tag]');if(tag){toggleTagFilter(tag.dataset.filterTag);return}const t=e.target.closest('[data-detail-tab]');if(t){state.tab=t.dataset.detailTab;renderDetail();$('detail').querySelector('[data-detail-tab].active')?.focus({preventScroll:true});return}const f=e.target.closest('[data-detail-fav]');if(f){toggleFavorite(f.dataset.detailFav);$('detail').querySelector('[data-detail-fav]')?.focus({preventScroll:true});return}if(e.target.closest('#detailCompare'))openCompare()});$('showDiagnosisResult').addEventListener('click',diagnosisResult);$('diagnosisOutput').addEventListener('click',e=>{const b=e.target.closest('[data-suggest]');if(!b)return;state.tags=[b.dataset.suggest];state.category='';state.query='';state.field='';state.faculty='';state.schoolGroup='';state.schoolCourse='';state.track='';$('fieldSelect').value='';$('facultySelect').value='';updateSchoolCourses();state.favoriteOnly=false;$('searchInput').value='';$('categorySelect').value='';$('onlyFavorites').checked=false;state.pageNumber=1;closeModal('diagnosisModal');showPage('explore')});$('comparePickers').addEventListener('change',e=>{const s=e.target.closest('[data-compare]');if(!s)return;const n=Number(s.dataset.compare);state.compare[n]=s.value;renderCompare()});document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeModal(b.dataset.close)));document.querySelectorAll('.modal').forEach(el=>el.addEventListener('click',e=>{if(e.target===el)closeModal(el.id)}));document.addEventListener('keydown',e=>{const top=modalStack[modalStack.length-1];if(!top)return;if(e.key==='Escape'){e.preventDefault();closeModal(top.id)}else if(e.key==='Tab'){const items=[...$(top.id).querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex="0"]')].filter(x=>x.getClientRects().length&&!x.hidden&&x.tabIndex>=0);if(!items.length)return;const first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
makeOptions();makeSchoolOptions();renderQuestions();initSavedPage();saveFavorites();showPage('entry');
// Deep links from static pages; all filters are validated against existing master options.
const params=new URLSearchParams(location.search);
if(params.get('page')==='learning'){studyMode=params.get('mode')==='faculty'?'faculty':'field';$('toLearning').click();}
else if(params.get('page')==='diagnosis')showPage('diagnosis');
else if(params.get('page')==='saved')showPage('saved');
else if(params.get('page')==='explore'||params.has('compare')){
 const field=params.get('field'),faculty=params.get('faculty'),group=params.get('schoolGroup'),course=params.get('schoolCourse');
 if(group&&Object.hasOwn(SCHOOL_COURSES,group)){state.schoolGroup=group;$('schoolGroupSelect').value=group;updateSchoolCourses();}
 if(course&&COURSE_GROUP.has(course)&&(!state.schoolGroup||COURSE_GROUP.get(course)===state.schoolGroup)){state.schoolCourse=course;state.schoolGroup=COURSE_GROUP.get(course);$('schoolGroupSelect').value=state.schoolGroup;updateSchoolCourses();$('schoolCourseSelect').value=course;}
 if(field&&window.CAREER_ACADEMIC_FIELDS?.[field]){state.field=field;$('fieldSelect').value=field;}
 if(faculty&&window.CAREER_FACULTY_FIELDS?.[faculty]){state.faculty=faculty;$('facultySelect').value=faculty;}
 if(params.get('favorites')==='1'){state.favoriteOnly=true;$('onlyFavorites').checked=true;}
 showPage('explore');
 if(params.get('compare')==='1'&&state.favorites.length>=2){
   const id=params.get('job');if(state.favorites.includes(id))state.compare=[id];
   openCompare();
 }
}
// Back/forward cache and another tab may have changed favorites on a standalone page.
function syncExternalFavorites(){
 const saved=readSaved();
 if(saved.join('|')===state.favorites.join('|'))return;
 state.favorites=saved;$('savedCount').textContent=String(saved.length);
 if(state.page==='explore')renderJobs(true);
 if(state.page==='saved')renderSavedPage();
 if(state.selected)renderDetail();
 if(!$('compareModal').classList.contains('hidden')){
   state.compare=state.compare.filter(id=>saved.includes(id));renderCompare();
 }
}
window.addEventListener('pageshow',syncExternalFavorites);
window.addEventListener('storage',e=>{if(e.key==='careerCompareSavedV1')syncExternalFavorites()});
window.CAREER_APP_READY=true;
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot,{once:true});}else{boot();}
