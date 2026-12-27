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
