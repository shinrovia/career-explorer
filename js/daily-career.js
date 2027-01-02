/* Identical local-calendar selection for home and the discovery page. */
(()=>{
 'use strict';
 const jobs=window.SHINROVIA_DISCOVERY||[];
 const dayNow=()=>{const now=new Date();return Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000)};
 const dateFormat=new Intl.DateTimeFormat('ja-JP',{year:'numeric',month:'long',day:'numeric',weekday:'long',timeZone:'UTC'});
 const jobForDay=day=>jobs[((day*137)%jobs.length+jobs.length)%jobs.length];
 window.SHINROVIA_DAILY={dayNow,dateFormat,jobForDay};
 const card=document.getElementById('sr7Today');if(!card||!jobs.length)return;
 let last;
 function render(){
  const day=dayNow();if(day===last)return;last=day;
  const job=jobForDay(day),date=dateFormat.format(new Date(day*86400000));
  card.href='careers/'+encodeURIComponent(job.id)+'/';card.dataset.careerId=job.id;
  card.style.cssText=job.style;
  const img=card.querySelector('img');img.onerror=()=>{img.onerror=null;img.src='assets/discovery-images/entry.webp'};img.src=job.image;
  document.getElementById('sr7TodayDate').textContent=date;
  document.getElementById('sr7TodayName').textContent=job.name;
  document.getElementById('sr7TodayDescription').textContent=job.intro||job.category;
 }
 render();addEventListener('pageshow',render);document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
 setInterval(()=>{if(!document.hidden)render()},60000);
})();
