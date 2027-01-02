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
 const spa=[['entry','home'],['diagnosis','interest'],['learning','learning'],['explore','career'],['saved','saved']];
 const url=path=>{
  if(base.protocol==='file:'&&(path===''||path.startsWith('?')))path='index.html'+path;
  else if(base.protocol==='file:'&&path.endsWith('/'))path+='index.html';
  return new URL(path,base).href;
 };
 function init(){
  const header=document.querySelector('.topbar'), main=document.querySelector('main'), footer=document.querySelector('footer');
  if(!header||!main||!footer||document.querySelector('.site-navigation'))return;
  const rootApp=!!document.getElementById('entryPage');
  const iconPaths={home:'<path d="M3 10 12 3l9 7v10h-6v-6H9v6H3Z"/>',interest:'<path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3"/><circle cx="12" cy="12" r="3"/>',learning:'<path d="M3 5h5a4 4 0 0 1 4 4v11a4 4 0 0 0-4-4H3ZM21 5h-5a4 4 0 0 0-4 4v11a4 4 0 0 1 4-4h5Z"/>',career:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5h8v2M3 13h18"/>',subject:'<path d="M4 5h16v14H4zM8 9h8m-8 4h5"/>',challenge:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/>',discover:'<circle cx="12" cy="12" r="9"/><path d="m15 9-2 4-4 2 2-4Z"/>',story:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',saved:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>'};
  const icon=key=>'<svg class="sr5-icon" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+(iconPaths[key]||'')+'</svg>';
  const saveLink=header.querySelector('.header-link');
  if(saveLink){
   if(saveLink.tagName==='A')saveLink.href=url('?page=saved');
   const count=saveLink.querySelector('[data-favorite-count],#savedCount');
   const label=document.createElement('span');label.className='sr5-header-label';label.textContent='気になる職業';
   saveLink.innerHTML=icon('saved');saveLink.append(label);if(count)saveLink.append(count);
   saveLink.setAttribute('aria-label','気になる職業を整理する');
  }
  const relative=location.pathname.startsWith(base.pathname)?location.pathname.slice(base.pathname.length):'';
  const kind=relative.split('/')[0];
  const staticSection=sections[kind]||'home';
  const detailCareer=!rootApp&&kind==='careers'&&relative.replace(/index\.html$/,'').split('/').filter(Boolean).length>1;
  const make=(tag,cls,label)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(label)el.textContent=label;return el;};
  const slogan=header.querySelector('.brand small');if(slogan)slogan.textContent='仕事を知る、未来を見つける。';
  const nav=make('nav','site-navigation');nav.classList.toggle('site-nav-compact',detailCareer);nav.hidden=true;nav.setAttribute('aria-label','サイト内の探し方');
  const toggle=make('button','site-nav-toggle',detailCareer?'探し方メニュー':'メニュー');toggle.type='button';toggle.setAttribute('aria-controls','siteNavLinks');toggle.setAttribute('aria-expanded','false');
  const menu=make('div','site-nav-links');menu.id='siteNavLinks';
  const title=make('span','site-nav-current','ホーム');
  const bar=make('div','site-nav-mobile');bar.append(title,toggle);
  const navItems=[];
  function makeLink(item,short=false){
   const a=make('a','',short?item.short:item.title);a.href=url(item.url);a.dataset.siteRoute=item.key;
   if(short){a.setAttribute('aria-label',item.title);a.insertAdjacentHTML('afterbegin',icon(item.key));}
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
  const brandLink=make('a','sr7-footer-brand-link');brandLink.href=url('');
  const logo=make('img','sr7-footer-logo');logo.src=url('assets/job-map-logo.png');logo.alt='';logo.width=48;logo.height=48;logo.decoding='async';
  brandLink.append(logo,make('span','','SHINROVIA'));
  brand.append(brandLink,make('p','','仕事を知る、未来を見つける。'),make('small','','高校生のための進路探究サイト'));
  const group=(label,items)=>{const box=make('div','site-footer-group'), heading=make('p','site-footer-heading',label);box.append(heading);for(const item of items)box.append(makeLink(item));return box;};
  const linkByKey=key=>links.find(x=>x.key===key);
  layout.append(brand,group('職業を知る',[linkByKey('career'),linkByKey('discover'),linkByKey('story'),
   {key:'directory-careers',title:'職業一覧',url:'careers/'}]),
   group('学びを知る',[linkByKey('learning'),linkByKey('subject'),
   {key:'directory-academic',title:'学問一覧',url:'academic/'},{key:'directory-faculty',title:'学部・学科一覧',url:'faculty/'}]),
   group('未来を考える',[linkByKey('interest'),linkByKey('challenge'),
   {key:'saved',title:'気になる職業',url:'?page=saved',button:'topCompare'}]));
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
   const item=current==='saved'?{title:'気になる職業'}:links.find(x=>x.key===current);
   if(saveLink){if(current==='saved')saveLink.setAttribute('aria-current','page');else saveLink.removeAttribute('aria-current');}
   title.textContent=item?.title||'ホーム';
   for(const [key,a] of navItems){if(key===current)a.setAttribute('aria-current',rootApp||relative.replace(/index\.html$/,'').split('/').filter(Boolean).length<2?'page':'location');else a.removeAttribute('aria-current');}
   if(crumb){crumb.hidden=current==='home';crumb.lastElementChild.textContent=item?.title||'';}
  }
  sync();
  if(detailCareer){
   const syncHash=()=>main.querySelectorAll('.individual-nav a[href^="#"]').forEach(a=>{
    if(a.hash===location.hash&&location.hash)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
   });
   syncHash();window.addEventListener('hashchange',syncHash);
  }
  if(rootApp){const observer=new MutationObserver(sync);for(const [id] of spa){const page=document.getElementById(id+'Page');if(page)observer.observe(page,{attributes:true,attributeFilter:['class']});}}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
