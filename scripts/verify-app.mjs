import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const nodes=new Map();
const el=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',style:'',setAttribute(k,v){this[k]=v},classList:{toggle(){},contains(){return true}},focus(){}});return nodes.get(id)};
const store=new Map();
const box={console,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},document:{readyState:'loading',addEventListener(){},getElementById:el}};
box.window=box;vm.createContext(box);
for(const n of ['categories','jobs-data','job-readings','academic-fields','faculty-fields'])vm.runInContext(fs.readFileSync('data/'+n+'.js','utf8'),box);
vm.runInContext(fs.readFileSync('js/app.js','utf8'),box);
const run=s=>vm.runInContext(s,box);
const jobs=run('JOBS'),colors=run('CAREER_CATEGORY_COLORS');
assert.equal(jobs.length,1000);assert.equal(Object.keys(colors).length,22);
for(const j of jobs){
 const id=JSON.stringify(j.id);const card=run('card(BY_ID.get('+id+'))');
 assert(card.includes(j.image));assert(card.includes('data-fav="'+j.id+'"'));
 for(const tab of ['overview','work','study','route']){
  run('state.selected='+id+';state.tab='+JSON.stringify(tab)+';renderDetail()');
  const markup=el('detail').innerHTML;
  assert(markup.includes('href="careers/'+j.id+'/"'));
  assert(markup.includes('data-detail-tab="'+tab+'" aria-pressed="true"'));
  assert(markup.includes(j.image));
  assert.equal(el('detail').style,'--category-color:'+colors[j.category].color+';--category-ink:'+colors[j.category].ink+';--category-bg:'+colors[j.category].bg);
 }
}
run('state.selected=null;state.favorites=["001","002"];saveFavorites()');assert.deepEqual(JSON.parse(store.get('careerCompareSavedV1')),['001','002']);
const handlers={};const status={};const button={setAttribute(k,v){this[k]=v},addEventListener(k,fn){handlers[k]=fn}};
const ind={console,window:{addEventListener(){}},document:{body:{dataset:{careerId:'003'}},querySelector:s=>s==='[data-save-career]'?button:s==='[data-action-status]'?status:null},localStorage:box.localStorage};
vm.runInNewContext(fs.readFileSync('js/individual.js','utf8'),ind);
handlers.click();assert.deepEqual(JSON.parse(store.get('careerCompareSavedV1')),['001','002','003']);assert.equal(button['aria-pressed'],'true');handlers.click();assert.deepEqual(JSON.parse(store.get('careerCompareSavedV1')),['001','002']);assert.equal(button['aria-pressed'],'false');
const select={addEventListener(k,fn){handlers.theme=fn},value:''};
const root={dataset:{},style:{}};
const theme={window:{matchMedia:()=>({matches:true,addEventListener(){}}),addEventListener(){}},localStorage:box.localStorage,document:{documentElement:root,querySelectorAll:()=>[select],querySelector:()=>null,readyState:'complete'}};
vm.runInNewContext(fs.readFileSync('js/theme.js','utf8'),theme);
assert.equal(root.dataset.theme,'dark');select.value='light';handlers.theme();assert.equal(root.dataset.theme,'light');assert.equal(store.get('shinroviaThemeV1'),'light');
console.log('1,000件カード・4,000タブ・22カテゴリ色・お気に入り共有・テーマ保存 OK');
