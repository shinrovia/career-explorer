import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
process.chdir(root);
const base='https://shinrovia.github.io/career-explorer/';
const ctx=vm.createContext({window:{},localStorage:{getItem:()=>null}});
for(const f of ['categories','jobs-data','job-readings','academic-fields','faculty-fields'])vm.runInContext(fs.readFileSync('data/'+f+'.js','utf8'),ctx);
const app=fs.readFileSync('js/app.js','utf8');
vm.runInContext(app.slice(0,app.indexOf('function renderRelated(j)')),ctx);
const {JOBS,SORTED_JOBS,jobReading,relatedFor,categoryStyle}=vm.runInContext('({JOBS,SORTED_JOBS,jobReading,relatedFor,categoryStyle})',ctx);
const academic=ctx.window.CAREER_ACADEMIC_FIELDS,faculty=ctx.window.CAREER_FACULTY_FIELDS;
const files=JSON.parse(app.match(/const STUDY_IMAGES=(\{[^\n]+\});/)[1]);
const term=x=>String(x||'').split(/[、,，;；\n]+/).map(s=>s.trim()).filter(Boolean);
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const idOf=(kind,name)=>files[kind][name]?.match(/-(\d+)\.webp$/)?.[1];
const validUrl=x=>{try{return ['http:','https:'].includes(new URL(x).protocol)}catch{return false}};
const sitemap=[base];let generated=0;
const theme='<label class="theme-control"><select data-theme-select aria-label="画面の配色"><option value="system">端末設定</option><option value="light">ライト</option><option value="dark">ダーク</option></select></label>';
const labels={careers:'職業一覧',academic:'学問一覧',faculty:'学部・学科一覧'};
function page({kind,id='',title,description,image,body,careerId=''}){
 const rel=kind+'/'+(id?id+'/':'');
 const prefix=id?'../../':'../',canonical=base+rel;
 const name=title+'｜SHINROVIA';
 const desc=String(description||title).replace(/\s+/g,' ').slice(0,160);
 const og=validUrl(image)?image:image?base+image:base+'assets/job-map-logo.png';
 const ld={'@context':'https://schema.org','@type':'WebPage',name,description:desc,url:canonical,inLanguage:'ja',isPartOf:{'@type':'WebSite',name:'SHINROVIA',url:base}};
 const html=`<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${e(name)}</title><meta name="description" content="${e(desc)}"><link rel="canonical" href="${e(canonical)}"><meta property="og:title" content="${e(name)}"><meta property="og:description" content="${e(desc)}"><meta property="og:url" content="${e(canonical)}"><meta property="og:image" content="${e(og)}"><meta property="og:type" content="website"><meta name="theme-color" content="#15223c"><link rel="icon" href="${prefix}assets/favicon.png"><link rel="apple-touch-icon" href="${prefix}assets/apple-touch-icon.png"><script src="${prefix}js/theme.js?v=phase12"></script><link rel="stylesheet" href="${prefix}css/style.css?v=phase12"><link rel="stylesheet" href="${prefix}css/theme.css?v=phase12"><link rel="stylesheet" href="${prefix}css/individual.css?v=phase12"><script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script></head><body${careerId?' data-career-id="'+e(careerId)+'"':''}><div class="shell individual-shell"><header class="topbar"><a class="brand" href="${prefix}"><img class="brand-logo" src="${prefix}assets/job-map-logo.png" alt="" width="40" height="40"><span><b>SHINROVIA</b><small>高校生のための進路探究サイト</small></span></a><div class="topright">${theme}<a class="header-link" href="${prefix}?page=explore&favorites=1">☆ 気になる職業 <span data-favorite-count>0</span></a></div></header><main class="individual-main"><nav class="breadcrumb" aria-label="パンくず"><a href="${prefix}">ホーム</a><span>›</span>${id?'<a href="../">'+labels[kind]+'</a><span>›</span>':''}<span>${e(title)}</span></nav>${body}</main><nav class="static-directory-links" aria-label="個別ページ一覧"><a href="${prefix}careers/">職業一覧</a><a href="${prefix}academic/">学問一覧</a><a href="${prefix}faculty/">学部・学科一覧</a></nav><footer>SHINROVIA · 掲載情報は進路探究の参考です。募集要件・資格制度等は最新の公式情報を確認してください。</footer></div><script defer src="${prefix}js/individual.js?v=phase12"></script></body></html>`;
 fs.mkdirSync(rel,{recursive:true});fs.writeFileSync(rel+'index.html',html);sitemap.push(canonical);generated++;
}
const item=(label,value)=>value?'<div class="individual-item"><h3>'+e(label)+'</h3><p>'+e(value)+'</p></div>':'';
const section=(id,title,inner)=>inner?'<section class="individual-section" id="'+id+'"><h2>'+e(title)+'</h2>'+inner+'</section>':'';
const grid=(...items)=>'<div class="individual-grid">'+items.join('')+'</div>';
const chips=(values,kind)=>'<div class="individual-chips">'+(Array.isArray(values)?values:term(values)).map(v=>kind&&idOf(kind,v)?'<a href="../../'+kind+'/'+idOf(kind,v)+'/">'+e(v)+'</a>':'<span>'+e(v)+'</span>').join('')+'</div>';
const hero=(title,kicker,desc,img,reading='',extra='')=>'<div class="individual-hero"><div><span class="individual-category">'+e(kicker)+'</span>'+(reading?'<p class="individual-reading">'+e(reading)+'</p>':'')+'<h1>'+e(title)+'</h1><p>'+e(desc)+'</p>'+extra+'</div><img src="'+e(img)+'" alt="'+e(title)+'のイメージ" width="900" height="506" decoding="async"></div>';
const related=(rows)=>'<div class="individual-related">'+rows.map(({job:j,reasons=[]})=>'<a href="../../careers/'+e(j.id)+'/" style="'+e(categoryStyle(j.category))+'"><img src="'+e(j.image)+'" alt="" loading="lazy" decoding="async" width="320" height="180"><strong>'+e(j.name)+'</strong><small>'+e(j.category)+'</small>'+reasons.map(r=>'<small>'+e(r)+'</small>').join('')+'</a>').join('')+'</div>';
const nav=entries=>'<nav class="individual-nav" aria-label="ページ内の項目">'+entries.map(([id,name])=>'<a href="#'+id+'">'+name+'</a>').join('')+'</nav>';
if(JOBS.length!==1000||new Set(JOBS.map(j=>j.id)).size!==1000||Object.keys(academic).length!==25||Object.keys(faculty).length!==19)throw Error('Unexpected master counts');
for(const j of JOBS){
 if(!/^\d{3,4}$/.test(j.id))throw Error('Invalid ID: '+j.id);
 const o=j.overview||j.workDescription||j.intro;
 const {similar,connected}=relatedFor(j);
 const action='<div class="individual-actions"><button type="button" data-save-career aria-pressed="false">☆ 気になる職業に追加</button><a href="../../?page=explore&compare=1&job='+e(j.id)+'" data-compare-link>候補を比較する</a><button type="button" data-copy-link>リンクをコピー</button></div><p class="individual-note" role="status" data-action-status></p>';
 const study=grid(item('文理区分（目安）',j.track),'<div class="individual-item"><h3>関連する高校科目</h3>'+chips(j.schoolSubjects||[])+'</div>','<div class="individual-item"><h3>関連学問</h3>'+chips(j.fields,'academic')+'</div>','<div class="individual-item"><h3>関連学部・学科</h3>'+chips(j.faculties,'faculty')+'</div>',j.originalFields!==j.fields?item('具体的な学問の例',j.originalFields):'',j.originalFaculties!==j.faculties?item('具体的な学部・学科の例',j.originalFaculties):'',item('大学などで学ぶ意味',j.studyConnection||j.studyValue));
 const body='<article style="'+e(categoryStyle(j.category))+'">'+hero(j.name,j.category,j.intro||o,j.image,jobReading(j),chips(j.tags||[]))+action+nav([['work','仕事内容'],['study','学び'],['route','進路・資格'],['related','関連職業']])+section('work','仕事内容',grid(item('仕事の概要',o),j.workDescription!==o?item('仕事内容の詳細',j.workDescription):'',item('具体的な業務・活動',j.dailyTasks),item('社会の中での役割',j.socialRole),item('役立つ知識・技能',j.requiredSkills)))+section('study','学びとのつながり',study+'<p class="individual-note">学問・学部・科目は進路探究の参考分類で、履修や進学の必須条件ではありません。</p>')+section('route','進路・資格',grid(item('主な進路ルート',j.routeDetails||j.pathway),item('資格・免許',j.qualificationDetail||j.qualification),item('参照情報',j.source))+(validUrl(j.sourceUrl)?'<p><a href="'+e(j.sourceUrl)+'" target="_blank" rel="noopener noreferrer">参照元のページを開く ↗</a></p>':''))+section('related','関連する職業・似ている職業','<h3>仕事内容が近い職業</h3>'+related(similar)+'<h3>興味や学びがつながる職業</h3>'+related(connected)+'<p class="individual-note">仕事内容・学問・タグなど、登録情報の共通点に基づく候補です。</p>')+'</article>';
 page({kind:'careers',id:j.id,title:j.name,description:j.intro||o,image:j.image,body,careerId:j.id});
 if(generated%200===0)console.log('Generated',generated);
}
for(const [kind,data,masterKey] of [['academic',academic,'fields'],['faculty',faculty,'faculties']]){
 for(const [name,d] of Object.entries(data)){
  const id=idOf(kind,name),file='assets/study-images/'+files[kind][name];
  if(!id||!fs.existsSync(file))throw Error('Missing study image '+name);
  const jobs=SORTED_JOBS.filter(j=>term(j[masterKey]).includes(name));
  const isA=kind==='academic';
  const ls=isA?['学ぶ内容','どんな問いを探究する？','身につく力','高校での学びとのつながり','関連学部・学科の例']:['代表的な学科・専攻','大学での学び方','卒業までの学び','高校での学びとのつながり','資格・免許','卒業後の進路','似ている学部との違い'];
  const relatedStudy=isA?chips(d[6],'academic')+chips(Object.entries(faculty).filter(([k,v])=>term(v[8]).includes(name)).map(([k])=>k),'faculty'):chips(d[8],'academic')+chips(d[9],'faculty');
  const body=hero(name,isA?'学問':'学部・学科',d[0],'../../'+file,'','<p class="individual-note">関連職業 '+jobs.length+'件</p>')+section('study','学びの内容',grid(...ls.map((l,i)=>item(l,d[i+1]))))+section('related','学びを広げる',relatedStudy)+section('careers','関連する職業（'+jobs.length+'件）','<a class="individual-cta primary" href="../../?page=explore&'+(isA?'field':'faculty')+'='+encodeURIComponent(name)+'">職業一覧で絞り込む →</a><ul class="individual-directory">'+jobs.map(j=>'<li><a href="../../careers/'+e(j.id)+'/">'+e(j.name)+'</a></li>').join('')+'</ul><p class="individual-note">学部名や授業・資格取得条件は大学により異なります。志望大学の公式情報を確認してください。</p>');
  page({kind,id,title:name,description:d[0],image:file,body});
 }
}
for(const kind of Object.keys(labels)){
 let body='<h1>'+labels[kind]+'</h1>';
 if(kind==='careers'){
  for(const c of [...new Set(SORTED_JOBS.map(j=>j.category))])body+='<section class="individual-section" style="'+e(categoryStyle(c))+'"><h2 class="individual-directory-heading">'+e(c)+'</h2><ul class="individual-directory">'+SORTED_JOBS.filter(j=>j.category===c).map(j=>'<li><a href="'+e(j.id)+'/">'+e(j.name)+'</a></li>').join('')+'</ul></section>';
 }else body+='<ul class="individual-directory">'+Object.keys(kind==='academic'?academic:faculty).map(n=>'<li><a href="'+idOf(kind,n)+'/">'+e(n)+'</a></li>').join('')+'</ul>';
 page({kind,title:labels[kind],description:'SHINROVIAの'+labels[kind]+'。高校生の進路探究に役立つ情報を掲載しています。',body});
}
fs.writeFileSync('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+sitemap.map(u=>'<url><loc>'+e(u)+'</loc></url>').join('\n')+'\n</urlset>\n');
console.log('Finished:',generated,'generated HTML pages,',sitemap.length,'sitemap entries');
