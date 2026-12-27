/* Shared theme: no dependency, applies before first paint. */
(function(){
 const key='shinroviaThemeV1', media=window.matchMedia('(prefers-color-scheme: dark)');
 let mode='system';
 try{const stored=localStorage.getItem(key);if(['system','light','dark'].includes(stored))mode=stored}catch{}
 function apply(){
  const dark=mode==='dark'||(mode==='system'&&media.matches);
  document.documentElement.dataset.theme=dark?'dark':'light';
  document.documentElement.style.colorScheme=dark?'dark':'light';
  document.querySelectorAll('[data-theme-select]').forEach(el=>el.value=mode);
  const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=dark?'#101827':'#15223c';
 }
 apply();
 function bind(){apply();document.querySelectorAll('[data-theme-select]').forEach(el=>el.addEventListener('change',()=>{if(!['system','light','dark'].includes(el.value))return;mode=el.value;try{localStorage.setItem(key,mode)}catch{}apply()}));}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
 if(media.addEventListener)media.addEventListener('change',apply);else media.addListener(apply);
 window.addEventListener('storage',e=>{if(e.key===key){mode=['system','light','dark'].includes(e.newValue)?e.newValue:'system';apply()}});
})();

/* Phase 11 — shared navigation, section identity, and footer. */
(function(){
 const script=document.currentScript;
 if(!script?.src)return;
 const base=new URL('../',script.src);
 const links=[
  {key:'interest',title:'興味診断から探す',short:'興味診断',url:'?page=diagnosis',button:'toDiagnosis'},
  {key:'learning',title:'学びから探す',short:'学び',url:'?page=learning',button:'toLearning'},
  {key:'career',title:'職業を探す',short:'職業',url:'?page=explore',button:'toExplore'},
  {key:'subject',title:'教科から探す',short:'教科',url:'subjects/'},
  {key:'challenge',title:'社会課題から探す',short:'社会課題',url:'challenges/'},
  {key:'discover',title:'知らない職業に出会う',short:'知らない職業',url:'discover/'},
  {key:'story',title:'社会を支える職業の特集',short:'職業特集',url:'stories/'}
 ];
 const sections={subjects:'subject',challenges:'challenge',discover:'discover',stories:'story',careers:'career',academic:'learning',faculty:'learning'};
 const spa=[['entry','home'],['diagnosis','interest'],['learning','learning'],['explore','career']];
 const url=path=>{
  if(base.protocol==='file:'&&(path===''||path.startsWith('?')))path='index.html'+path;
  else if(base.protocol==='file:'&&path.endsWith('/'))path+='index.html';
  return new URL(path,base).href;
 };
 function init(){
  const header=document.querySelector('.topbar'), main=document.querySelector('main'), footer=document.querySelector('footer');
  if(!header||!main||!footer||document.querySelector('.site-navigation'))return;
  const rootApp=!!document.getElementById('entryPage');
  const relative=location.pathname.startsWith(base.pathname)?location.pathname.slice(base.pathname.length):'';
  const kind=relative.split('/')[0];
  const staticSection=sections[kind]||'home';
  const detailCareer=!rootApp&&kind==='careers'&&relative.replace(/index\.html$/,'').split('/').filter(Boolean).length>1;
  const make=(tag,cls,label)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(label)el.textContent=label;return el;};
  const slogan=header.querySelector('.brand small');if(slogan)slogan.textContent='仕事を知る、学びを見つける。';
  const nav=make('nav','site-navigation');nav.classList.toggle('site-nav-compact',detailCareer);nav.hidden=true;nav.setAttribute('aria-label','サイト内の探し方');
  const toggle=make('button','site-nav-toggle',detailCareer?'探し方メニュー':'メニュー');toggle.type='button';toggle.setAttribute('aria-controls','siteNavLinks');toggle.setAttribute('aria-expanded','false');
  const menu=make('div','site-nav-links');menu.id='siteNavLinks';
  const title=make('span','site-nav-current','ホーム');
  const bar=make('div','site-nav-mobile');bar.append(title,toggle);
  const navItems=[];
  function makeLink(item,short=false){
   const a=make('a','',short?item.short:item.title);a.href=url(item.url);a.dataset.siteRoute=item.key;
   if(short)a.setAttribute('aria-label',item.title);
   if(rootApp&&item.button)a.addEventListener('click',e=>{
    if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!window.CAREER_APP_READY)return;
    const button=document.getElementById(item.button);if(!button)return;
    e.preventDefault();button.click();setOpen(false);
   });
   return a;
  }
  const navOrder=[...links.filter(item=>item.key!=='career'),links.find(item=>item.key==='career')];
  for(const item of navOrder){const a=makeLink(item,true);menu.append(a);navItems.push([item.key,a]);}
  nav.append(bar,menu);header.after(nav);
  function setOpen(open){nav.classList.toggle('is-open',open);toggle.setAttribute('aria-expanded',String(open));}
  toggle.addEventListener('click',()=>setOpen(!nav.classList.contains('is-open')));
  nav.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('is-open')){setOpen(false);toggle.focus();}});
  document.addEventListener('click',e=>{if(!nav.contains(e.target))setOpen(false);});
  document.addEventListener('focusin',e=>{if(!nav.contains(e.target))setOpen(false);});
  // Retain existing standalone breadcrumbs and provide the same current-page cue in the app.
  let crumb;
  if(rootApp){
   crumb=make('nav','site-app-breadcrumb');crumb.setAttribute('aria-label','パンくずリスト');
   const home=make('a','','ホーム');home.href=url('');home.addEventListener('click',e=>{
    if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!window.CAREER_APP_READY)return;
    e.preventDefault();document.getElementById('homeBtn')?.click();
   });
   const separator=make('span','','›');separator.setAttribute('aria-hidden','true');
   const current=make('span','');current.setAttribute('aria-current','page');crumb.append(home,separator,current);main.prepend(crumb);
  }else{
   const last=main.querySelector('.breadcrumb > :last-child');if(last)last.setAttribute('aria-current','page');
  }
  // Build a common footer while keeping the original static fallback available without JavaScript.
  footer.classList.add('site-footer');
  const layout=make('div','site-footer-layout'), brand=make('div','site-footer-brand');
  const brandLink=make('a','','SHINROVIA');brandLink.href=url('');
  brand.append(brandLink,make('p','','仕事を知る、学びを見つける。'),make('small','','高校生のための進路探究サイト'));
  const group=(label,items)=>{const box=make('div','site-footer-group'), heading=make('p','site-footer-heading',label);box.append(heading);for(const item of items)box.append(makeLink(item));return box;};
  layout.append(brand,group('自分に合った探し方',links.slice(0,3)),group('視野を広げる',links.slice(3)),group('一覧から探す',[
   {key:'directory-careers',title:'職業一覧',url:'careers/'},
   {key:'directory-academic',title:'学問一覧',url:'academic/'},
   {key:'directory-faculty',title:'学部・学科一覧',url:'faculty/'}
  ]));
  footer.replaceChildren(layout,make('p','site-footer-note','掲載情報は進路探究の参考です。募集要件・資格制度等は最新の公式情報を確認してください。'));
  document.querySelector('.static-directory-links')?.remove();
  if(staticSection==='story'&&!main.querySelector('.story-example-note')){
   const note=make('p','story-example-note','※紹介している職業は一例です');
   const anchor=main.querySelector('.individual-hero, .exploration-banner');
   if(anchor)anchor.after(note);else main.append(note);
  }
  function sync(){
   const current=rootApp?(spa.find(([id])=>!document.getElementById(id+'Page')?.classList.contains('hidden'))?.[1]||'home'):staticSection;
   document.body.dataset.siteSection=current;
   nav.hidden=current==='home';if(nav.hidden)setOpen(false);
   const item=links.find(x=>x.key===current);
   title.textContent=item?.title||'ホーム';
   for(const [key,a] of navItems){if(key===current)a.setAttribute('aria-current',rootApp||relative.replace(/index\.html$/,'').split('/').filter(Boolean).length<2?'page':'location');else a.removeAttribute('aria-current');}
   if(crumb){crumb.hidden=current==='home';crumb.lastElementChild.textContent=item?.title||'';}
  }
  sync();
  if(rootApp){const observer=new MutationObserver(sync);for(const [id] of spa){const page=document.getElementById(id+'Page');if(page)observer.observe(page,{attributes:true,attributeFilter:['class']});}}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
