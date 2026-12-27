(function(){
 const key='careerCompareSavedV1', id=document.body.dataset.careerId, btn=document.querySelector('[data-save-career]'), count=document.querySelector('[data-favorite-count]'), status=document.querySelector('[data-action-status]');
 if(id){try{const k='shinroviaVisitedV1';const a=JSON.parse(localStorage.getItem(k)||'[]');localStorage.setItem(k,JSON.stringify([...new Set([...(Array.isArray(a)?a:[]),id])]))}catch{}}
 function read(){try{const a=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(a)?[...new Set(a.filter(x=>typeof x==='string'))]:[]}catch{return []}}
 function render(){const a=read();if(count)count.textContent=a.length;if(btn){btn.setAttribute('aria-pressed',String(a.includes(id)));btn.textContent=a.includes(id)?'★ 気になる職業に登録済み':'☆ 気になる職業に追加';}}
 btn?.addEventListener('click',()=>{const a=read();const next=a.includes(id)?a.filter(x=>x!==id):[...a,id];try{localStorage.setItem(key,JSON.stringify(next));render();if(status)status.textContent=next.includes(id)?'お気に入りに追加しました。':'お気に入りから外しました。'}catch{if(status)status.textContent='この端末ではお気に入りを保存できません。'}});
 document.querySelector('[data-copy-link]')?.addEventListener('click',async()=>{const url=document.querySelector('link[rel=canonical]').href;try{await navigator.clipboard.writeText(url);status.textContent='リンクをコピーしました。'}catch{window.prompt('リンクをコピーしてください。',url)}});
 document.querySelector('[data-compare-link]')?.addEventListener('click',e=>{if(read().length<2){e.preventDefault();status.textContent='比較するには気になる職業を2件以上登録してください。';}});
 window.addEventListener('storage',render);window.addEventListener('pageshow',render);render();
})();
