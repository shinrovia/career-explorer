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
 const html=`<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${e(name)}</title><meta name="description" content="${e(desc)}"><link rel="canonical" href="${e(canonical)}"><meta property="og:title" content="${e(name)}"><meta property="og:description" content="${e(desc)}"><meta property="og:url" content="${e(canonical)}"><meta property="og:image" content="${e(og)}"><meta property="og:type" content="website"><meta name="theme-color" content="#15223c"><link rel="icon" href="${prefix}assets/favicon.png"><link rel="apple-touch-icon" href="${prefix}assets/apple-touch-icon.png"><script src="${prefix}js/theme.js?v=phase3"></script><link rel="stylesheet" href="${prefix}css/style.css?v=phase3"><link rel="stylesheet" href="${prefix}css/theme.css?v=phase3"><link rel="stylesheet" href="${prefix}css/individual.css?v=phase3"><link rel="stylesheet" href="${prefix}css/subjects.css?v=phase3"><script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script></head><body${careerId?' data-career-id="'+e(careerId)+'"':''}><div class="shell individual-shell"><header class="topbar"><a class="brand" href="${prefix}"><img class="brand-logo" src="${prefix}assets/job-map-logo.png" alt="" width="40" height="40"><span><b>SHINROVIA</b><small>高校生のための進路探究サイト</small></span></a><div class="topright">${theme}<a class="header-link" href="${prefix}?page=explore&favorites=1">☆ 気になる職業 <span data-favorite-count>0</span></a></div></header><main class="individual-main"><nav class="breadcrumb" aria-label="パンくず"><a href="${prefix}">ホーム</a><span>›</span>${id?'<a href="../">'+(labels[kind]||(kind==='challenges'?'社会課題一覧':'教科一覧'))+'</a><span>›</span>':''}<span>${e(title)}</span></nav>${id&&kind!=='subjects'&&kind!=='challenges'?'<div class="individual-actions"><a class="individual-cta" href="'+prefix+(kind==='careers'?'?page=explore':'?page=learning&mode='+(kind==='faculty'?'faculty':'field'))+'">← '+labels[kind]+'のカードに戻る</a></div>':''}${body}${id&&kind!=='subjects'&&kind!=='challenges'?'<div class="individual-actions"><a class="individual-cta" href="'+prefix+(kind==='careers'?'?page=explore':'?page=learning&mode='+(kind==='faculty'?'faculty':'field'))+'">← '+labels[kind]+'のカードに戻る</a></div>':''}</main><nav class="static-directory-links" aria-label="個別ページ一覧"><a href="${prefix}careers/">職業一覧</a><a href="${prefix}academic/">学問一覧</a><a href="${prefix}faculty/">学部・学科一覧</a></nav><footer>SHINROVIA · 掲載情報は進路探究の参考です。募集要件・資格制度等は最新の公式情報を確認してください。</footer></div><script defer src="${prefix}js/individual.js?v=phase3"></script></body></html>`;
 fs.mkdirSync(rel,{recursive:true});fs.writeFileSync(rel+'index.html',html);sitemap.push(canonical);generated++;
}
const item=(label,value)=>value?'<div class="individual-item"><h3>'+e(label)+'</h3><p>'+e(value)+'</p></div>':'';
const section=(id,title,inner)=>inner?'<section class="individual-section" id="'+id+'"><h2>'+e(title)+'</h2>'+inner+'</section>':'';
const grid=(...items)=>'<div class="individual-grid">'+items.join('')+'</div>';
const chips=(values,kind)=>'<div class="individual-chips">'+(Array.isArray(values)?values:term(values)).map(v=>kind&&idOf(kind,v)?'<a href="../../'+kind+'/'+idOf(kind,v)+'/">'+e(v)+'</a>':'<span>'+e(v)+'</span>').join('')+'</div>';
const hero=(title,kicker,desc,img,reading='',extra='')=>'<div class="individual-hero"><div><span class="individual-category">'+e(kicker)+'</span>'+(reading?'<p class="individual-reading">'+e(reading)+'</p>':'')+'<h1>'+e(title)+'</h1><p>'+e(desc)+'</p>'+extra+'</div><div class="individual-image-frame"><img src="'+e(img)+'" alt="'+e(title)+'のイメージ" width="900" height="506" decoding="async"></div></div>';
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
const subjectInfo=[['japanese','言葉を読み解き、考えを伝える。','読解・表現・論証'],['history','地域と歴史から社会の成り立ちを考える。','資料分析・比較・空間認識'],['civics','社会の制度と人間の生き方を考える。','判断・議論・制度理解'],['math','数量や構造から問題を解く。','論理・数理モデル・分析'],['science','自然の仕組みを観察と実験で解明する。','観察・実験・仮説検証'],['languages','言語を通して異なる文化とつながる。','伝達・異文化理解'],['information','情報を扱い、技術で課題を解決する。','情報活用・プログラミング'],['health','身体と健康、運動について考える。','健康管理・協働'],['arts','表現を通して感性と創造性を育てる。','創造・鑑賞・表現'],['home','生活を科学的に考え、暮らしを支える。','生活設計・実践'],['inquiry','数学と科学を用いて問いを探究する。','研究計画・検証']];
const subjectGroups=ctx.window.CAREER_SCHOOL_COURSES;
const subjectRows=Object.entries(subjectGroups).map(([name,courses],i)=>({name,courses,slug:subjectInfo[i][0],desc:subjectInfo[i][1],skills:subjectInfo[i][2]}));
const subjectImage=(slug,prefix)=>`<img src="${prefix}assets/subject-images/${slug}.webp" onerror="this.onerror=null;this.src='${prefix}assets/entry-learning.webp'" alt="" width="900" height="506">`;
const subjectLinks=(rows,key,kind)=>{const counts=new Map();for(const j of rows)for(const n of new Set(term(j[key])))counts.set(n,(counts.get(n)||0)+1);return '<div class="individual-chips">'+[...counts].sort((a,b)=>b[1]-a[1]).filter(([n])=>idOf(kind,n)).map(([n,c])=>`<a href="../../${kind}/${idOf(kind,n)}/">${e(n)} (${c})</a>`).join('')+'</div>'};
for(const g of subjectRows){const rows=SORTED_JOBS.filter(j=>g.courses.some(c=>j.schoolSubjects?.includes(c)));const url='../../?page=explore&schoolGroup='+encodeURIComponent(g.name);const body=`<a class="individual-cta" href="../">← 教科一覧へ</a><div class="individual-hero"><div><span class="individual-category">EXPLORE SUBJECTS</span><h1>${e(g.name)}</h1><p>${e(g.desc)}</p><p>身につく力：${e(g.skills)}</p></div><div class="individual-image-frame">${subjectImage(g.slug,'../../')}</div></div><section class="individual-section"><h2>科目から職業を探す</h2>${g.courses.map(c=>`<a class="subject-course" href="${url}&amp;schoolCourse=${encodeURIComponent(c)}">${e(c)} →<small>関連職業 ${rows.filter(j=>j.schoolSubjects?.includes(c)).length}件</small></a>`).join('')}</section><section class="individual-section"><h2>関連学問</h2>${subjectLinks(rows,'fields','academic')}<h2>関連学部・学科</h2>${subjectLinks(rows,'faculties','faculty')}</section><section class="individual-section"><h2>関連職業（${rows.length}件）</h2><a class="individual-cta primary" href="${url}">職業カード一覧で見る →</a>${related(rows.slice(0,9).map(job=>({job})))}</section><p class="individual-note">既存の高校科目タグと職業・学問の関連データに基づく参考情報です。履修必須条件ではありません。</p>`;page({kind:'subjects',id:g.slug,title:g.name,description:g.desc,image:'assets/entry-learning.webp',body});}
page({kind:'subjects',title:'教科から探す',description:'高校の教科・科目から職業や大学の学びを探す。',body:'<h1>教科から探す</h1><p>好きな授業の、その先へ。</p><div class="subject-grid">'+subjectRows.map(g=>`<a class="subject-card" href="${g.slug}/">${subjectImage(g.slug,'../')}<div><h2>${e(g.name)}</h2><p>${e(g.desc)}</p></div></a>`).join('')+'</div>'});

const challengeRows=[["climate", "気候変動・環境", "温暖化を抑え、自然環境を守る。", "環境|再生可能|太陽光|風力|省エネ|気象|森林|廃棄物", "science"], ["aging", "少子高齢化", "世代を超えて安心して暮らせる社会をつくる。", "介護|高齢|保育|福祉|年金|リハビリ", "home"], ["health", "医療・健康", "病気の予防と治療、健康な暮らしを支える。", "医師|看護|薬剤|医療|保健|栄養|臨床", "health"], ["education", "教育格差", "誰もが学ぶ機会を得られる社会を目指す。", "教員|教育|学習支援|図書館|児童|教材", "japanese"], ["regional", "地域活性化", "地域の産業や文化、暮らしを持続させる。", "地域|観光|地方|農業|まちづくり|商店", "history"], ["disaster", "防災・減災", "災害への備えと復旧を支える。", "防災|災害|消防|救急|地質|気象|耐震", "science"], ["poverty", "貧困・格差", "生活の安定と公平な機会を支える。", "生活支援|福祉|社会保障|労働|就労|法律相談", "civics"], ["food", "食料・農業", "安定した食料供給と持続可能な生産を考える。", "農業|農産|食品|水産|畜産|栄養|農作", "home"], ["digital", "AI・デジタル社会", "技術を活用し、安全で便利な社会をつくる。", "AI|人工知能|データ|情報セキュリティ|ソフトウェア|プログラ", "information"], ["peace", "国際平和・人権", "国境を越えた協力と人権の保障を支える。", "国際|外交|人権|難民|通訳|弁護士", "languages"], ["inclusion", "共生社会", "多様な人が参加できる社会をつくる。", "障害|福祉|手話|特別支援|バリアフリー|多文化", "civics"], ["urban", "都市・交通", "安全で移動しやすい都市と交通を整える。", "都市|交通|鉄道|道路|土木|建築|物流", "math"]];
const challengeImage=(slug,prefix)=>`<img src="${prefix}assets/challenge-images/${slug}.webp" alt="" width="900" height="506">`;
for(const [slug,name,desc,pattern] of challengeRows){
 const re=new RegExp(pattern,'i');const rows=SORTED_JOBS.filter(j=>re.test(j.name+' '+(j.socialRole||'')+' '+(j.workDescription||j.overview||'')));
 const body=`<a class="individual-cta" href="../">← 社会課題一覧へ</a><div class="individual-hero"><div><span class="individual-category">EXPLORE SOCIAL ISSUES</span><h1>${e(name)}</h1><p>${e(desc)}</p></div><div class="individual-image-frame">${challengeImage(slug,'../../')}</div></div><section class="individual-section"><h2>解決へのアプローチ</h2><div class="individual-grid">${item('研究・技術','原因を調べ、解決のための技術や仕組みを開発する。')}${item('制度・経済','制度や資金、組織の仕組みを整える。')}${item('現場・支援','人や地域に直接関わり、実践を支える。')}${item('情報・教育','知識を伝え、理解と行動を広げる。')}</div></section><section class="individual-section"><h2>関連学問</h2>${subjectLinks(rows,'fields','academic')}<h2>関連学部・学科</h2>${subjectLinks(rows,'faculties','faculty')}</section><section class="individual-section"><h2>関連職業（${rows.length}件）</h2>${related(rows.map(job=>({job})))}</section><p class="individual-note">職業名・仕事内容・社会的役割のキーワードから抽出した参考候補です。課題への関わり方は職場や専門分野によって異なります。</p>`;
 page({kind:'challenges',id:slug,title:name,description:desc,image:'assets/challenge-images/'+slug+'.webp',body});console.log(name,rows.length);
}
page({kind:'challenges',title:'社会課題から探す',description:'社会課題から解決に関わる職業や大学の学びを探す。',image:'assets/challenge-images/entry.webp',body:'<h1>社会課題から探す</h1><p>変えたい社会から、未来の仕事を考える。</p><div class="subject-grid">'+challengeRows.map(([slug,name,desc])=>`<a class="subject-card" href="${slug}/">${challengeImage(slug,'../')}<div><h2>${e(name)}</h2><p>${e(desc)}</p></div></a>`).join('')+'</div>'});

fs.writeFileSync('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+sitemap.map(u=>'<url><loc>'+e(u)+'</loc></url>').join('\n')+'\n</urlset>\n');
console.log('Finished:',generated,'generated HTML pages,',sitemap.length,'sitemap entries');
