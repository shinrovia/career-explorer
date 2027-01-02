/* SHINROVIA — image-focused, user-controlled coverflow. Existing HTML anchors remain intact. */
(()=>{
 'use strict';
 const create=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
 const arrows={left:'M15 18l-6-6 6-6',right:'M9 6l6 6-6 6'};
 const arrow=dir=>'<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+arrows[dir]+'"/></svg>';
 function init(grid){
  if(grid.dataset.sr6Ready)return;
  grid.dataset.sr6Ready='1';
  const label=grid.dataset.sr6Carousel;
  const region=create('section','sr6-carousel');region.setAttribute('aria-label',label+'の表示');region.setAttribute('aria-roledescription','カルーセル');
  const toolbar=create('div','sr6-toolbar');
  const toggle=create('button','sr6-toggle','一覧表示');toggle.type='button';toggle.setAttribute('aria-pressed','false');
  toolbar.append(toggle);
  const frame=create('div','sr6-frame');
  const prev=create('button','sr6-arrow sr6-prev'),next=create('button','sr6-arrow sr6-next');
  prev.type=next.type='button';prev.setAttribute('aria-label',label+'：前のカード');next.setAttribute('aria-label',label+'：次のカード');prev.innerHTML=arrow('left');next.innerHTML=arrow('right');
  const info=create('div','sr6-info'),number=create('p','sr6-counter'),meta=create('p','sr6-meta'),title=create('h3','sr6-title'),description=create('p','sr6-desc');
  const details=create('a','sr6-details',grid.id?'この仕事を知る':'詳しく見る');details.append(' ',document.createRange().createContextualFragment(arrow('right')));
  const live=create('p','sr6-live');live.setAttribute('role','status');live.setAttribute('aria-live','polite');live.setAttribute('aria-atomic','true');
  info.append(number,meta,title,description,details);
  grid.before(region);region.append(toolbar,frame,info,live);frame.append(grid,prev,next);
  let cards=[],index=0,listMode=false,gesture=null,suppress=0;
  const original=new WeakMap();
  const text=(node,selector)=>node.querySelector(selector)?.textContent.trim()||'';
  function data(card){
   const date=text(card,'.sr-history-date'),cat=text(card,'.sr-discover-cat');
   const desc=card.querySelector('p')||[...card.querySelectorAll('.sr-discover-cardbody small')].find(x=>!x.matches('.sr-history-date,.sr-discover-cat'));
   return {title:text(card,'h2,strong'),description:desc?.textContent.trim()||'',meta:[date,cat].filter(Boolean).join(' · ')};
  }
  function reset(card){
   card.classList.remove('sr6-item');
   for(const key of ['--sr6-x','--sr6-angle','--sr6-scale','--sr6-depth','--sr6-layer'])card.style.removeProperty(key);
   for(const attr of ['data-sr6-offset','data-sr6-visible','data-sr6-active'])card.removeAttribute(attr);
   const saved=original.get(card);if(!saved)return;
   for(const [key,value] of Object.entries(saved)){if(value===null)card.removeAttribute(key);else card.setAttribute(key,value)}
  }
  function distance(i){
   const n=cards.length;let d=i-index;
   if(d>n/2)d-=n;if(d< -n/2)d+=n;
   return d;
  }
  function render(announce=false){
   grid.classList.toggle('sr6-stage',!listMode);
   region.classList.toggle('sr6-is-list',listMode);
   toggle.textContent=listMode?'カルーセル表示':'一覧表示';toggle.setAttribute('aria-pressed',String(listMode));
   toggle.hidden=cards.length<2;prev.hidden=next.hidden=listMode||cards.length<2;info.hidden=listMode||!cards.length;
   frame.hidden=!cards.length;toolbar.hidden=cards.length<2;
   if(!cards.length){live.textContent='';return}
   if(listMode){cards.forEach(reset);return}
   cards.forEach((card,i)=>{
    if(!original.has(card))original.set(card,Object.fromEntries(['tabindex','aria-hidden','aria-label','aria-current'].map(k=>[k,card.getAttribute(k)])));
    const d=distance(i),abs=Math.abs(d),active=i===index;
    card.classList.add('sr6-item');card.dataset.sr6Offset=String(d);card.dataset.sr6Visible=String(abs<=2);card.dataset.sr6Active=String(active);
    card.style.setProperty('--sr6-x',(Math.sign(d)*(abs===1?67:abs===2?106:164))+'%');
    card.style.setProperty('--sr6-angle',(Math.sign(d)*(abs===1?-17:abs===2?-24:0))+'deg');
    card.style.setProperty('--sr6-scale',String(abs===0?1:abs===1?.86:abs===2?.71:.62));
    card.style.setProperty('--sr6-depth',String(abs));card.style.setProperty('--sr6-layer',String(10-Math.min(abs,9)));
    card.tabIndex=active?0:-1;
    card.setAttribute('aria-hidden',String(!active));card.setAttribute('aria-label',data(card).title+'：詳細を見る');
    if(active)card.setAttribute('aria-current','true');else card.removeAttribute('aria-current');
    const img=card.querySelector('img');if(img){img.draggable=false;if(abs<=2)img.loading='eager'}
   });
   const selected=cards[index],d=data(selected);
   number.textContent=(index+1)+' / '+cards.length;meta.textContent=d.meta;meta.hidden=!d.meta;
   title.textContent=d.title;description.textContent=d.description;description.hidden=!d.description;
   details.href=selected.href;details.setAttribute('aria-label',d.title+'：'+(grid.id?'この仕事を知る':'詳しく見る'));
   if(announce)live.textContent=(index+1)+' / '+cards.length+' '+d.title;
  }
  function move(to,focus=false){
   if(!cards.length||listMode)return;
   index=(to%cards.length+cards.length)%cards.length;render(true);
   if(focus)cards[index].focus({preventScroll:true});
  }
  function refresh(){
   cards=[...grid.children].filter(x=>x.matches('a[href]'));index=0;render(false);
  }
  prev.addEventListener('click',()=>move(index-1));next.addEventListener('click',()=>move(index+1));
  toggle.addEventListener('click',()=>{listMode=!listMode;render(false)});
  region.addEventListener('keydown',e=>{
   if(listMode||e.ctrlKey||e.metaKey||e.altKey||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();const focus=grid.contains(document.activeElement);
   move(e.key==='Home'?0:e.key==='End'?cards.length-1:index+(e.key==='ArrowRight'?1:-1),focus);
  });
  grid.addEventListener('click',e=>{
   if(listMode)return;
   const a=e.target.closest('a[href]');if(!a||!cards.includes(a))return;
   if(Date.now()<suppress){e.preventDefault();return}
   if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button!==0)return;
   const i=cards.indexOf(a);if(i!==index){e.preventDefault();move(i)}
  });
  grid.addEventListener('pointerdown',e=>{if(listMode||!e.isPrimary||e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY};});
  grid.addEventListener('pointerup',e=>{
   if(!gesture||gesture.id!==e.pointerId)return;
   const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;
   if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.25){suppress=Date.now()+300;move(index+(dx<0?1:-1))}
  });
  grid.addEventListener('pointercancel',()=>{gesture=null});
  grid.addEventListener('dragstart',e=>{if(!listMode)e.preventDefault()});
  // Random refresh and each day's history replace only the original grid children.
  new MutationObserver(refresh).observe(grid,{childList:true});refresh();
 }
 function boot(){document.querySelectorAll('[data-sr6-carousel]').forEach(init)}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
