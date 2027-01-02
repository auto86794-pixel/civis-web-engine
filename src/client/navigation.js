export function bindMenu(doc){
 const controls=doc?.querySelector('.controls43');
 if(controls){
  const win=doc.defaultView,box=doc.querySelector('.media43'),img=box.querySelector('img'),video=box.querySelector('video');
  const media=win.matchMedia('(max-width:700px)'),less=win.matchMedia('(prefers-reduced-motion: reduce)');
  const toggle=controls.querySelector('.play43'),count=controls.querySelector('output');
  const sources=[img.getAttribute('src'),...Array.from(controls.querySelectorAll('[data-slide]'),e=>e.dataset.slide)];
  let index=0,paused=less.matches,timer,failed=false,stopped=false;
  function show(n){
   index=(n+sources.length)%sources.length;
   img.src=sources[index];count.textContent=(index+1)+' / '+sources.length;
   if(!less.matches)img.animate?.([{opacity:.55},{opacity:1}],{duration:420});
  }
  function sync(){
   globalThis.clearInterval(timer);
   const disabled=stopped||failed||(media.matches&&box.querySelector('source'));
   controls.hidden=!!disabled;
   const active=!disabled&&!paused&&!doc.hidden;
   toggle.textContent=active?'Szünet':'Lejátszás';
   if(video){
    if(disabled)video.classList.remove('playing43');
    if(!active){video.pause();return}
    video.muted=true;
    video.play().catch(e=>{if(e.name!=='AbortError'&&!stopped){paused=true;sync()}});
   }else if(active)timer=globalThis.setInterval(()=>{
    // The preview document never needs permission to execute its own scripts.
    if(!doc.defaultView||doc.defaultView.document!==doc){globalThis.clearInterval(timer);return}
    show(index+1);
   },Number(controls.dataset.seconds)*1000);
  }
  if(video){
   video.onplaying=()=>video.classList.add('playing43');
   video.onerror=()=>{failed=true;sync()};
  }else{
   show(0);
   const buttons=controls.querySelectorAll('button');
   for(const i of [0,1])buttons[i].onclick=()=>{paused=true;sync();show(index+(i?1:-1))};
  }
  toggle.onclick=()=>{paused=!paused;sync()};
  less.addEventListener('change',()=>{paused=less.matches;sync()});
  media.addEventListener('change',sync);doc.addEventListener('visibilitychange',sync);
  win.addEventListener('pagehide',()=>{stopped=true;sync()});
  win.addEventListener('pageshow',()=>{stopped=false;sync()});
  sync();
 }
 const select=doc?.getElementById('mailTopic'),draft=doc?.getElementById('mailDraft');
 if(select&&draft?.hasAttribute('href')){
   const address=draft.getAttribute('href').split('?')[0];
   const update=()=>{draft.href=address+'?subject='+encodeURIComponent(select.value)+'&body='+encodeURIComponent('Üdvözlöm!\n\nÉrdeklődni szeretnék a következő témában – '+select.value+'.\n\nKöszönettel,\n')};
   select.onchange=update;update();
 }
 const bar=doc?.querySelector('header'),nav=bar?.querySelector('nav');
 if(!nav)return;
 const btn=nav.querySelector('.menuButton');
 const expanded=()=>btn?.getAttribute('aria-expanded')==='true';
 const close=()=>{
   btn?.setAttribute('aria-expanded','false');
   nav.querySelectorAll('details[open]').forEach(x=>x.open=false);
 };
 if(btn){
   nav.classList.add('enhanced');
   btn.onclick=()=>{if(expanded())close();else btn.setAttribute('aria-expanded','true')};
 }
 for(const item of nav.querySelectorAll('details'))item.addEventListener('toggle',()=>{
   if(item.open)for(const other of nav.querySelectorAll('details[open]'))if(other!==item)other.open=false;
 });
 doc.addEventListener('click',e=>{
   const a=e.target.closest('a');
   if(!nav.contains(e.target)||a)close();
   // Hash links inside srcdoc otherwise resolve against the parent application.
   const href=a?.getAttribute('href');
   if(doc.URL.startsWith('about:srcdoc')&&href?.startsWith('#')){
     e.preventDefault();
     const target=doc.getElementById(href.slice(1));
     if(!target)return;
     doc.querySelector('.slide.active')?.classList.remove('active');
     if(target.classList.contains('slide'))target.classList.add('active');
     else doc.defaultView.scrollTo({top:href==='#top'?0:target.getBoundingClientRect().top+doc.defaultView.scrollY-(doc.defaultView.getComputedStyle(bar).position==='sticky'?bar.offsetHeight+12:16)});
   }
 });
 doc.addEventListener('focusin',e=>{if(!nav.contains(e.target))close()});
 doc.addEventListener('keydown',e=>{
   const slide=doc.querySelector('.slide.active');
   if(slide){
     const key={Escape:'Bezárás',ArrowLeft:'Előző kép',ArrowRight:'Következő kép'}[e.key];
     if(key){e.preventDefault();slide.querySelector('[aria-label="'+key+'"]')?.click()}
     return;
   }
   if(e.key!=='Escape')return;
   const active=nav.querySelector('details[open]');
   if(active){active.open=false;active.querySelector('summary').focus()}
   else if(expanded()){close();btn.focus()}
 });
 const resize=()=>{if(!expanded())doc.documentElement.style.setProperty('--offset',(bar.offsetHeight+12)+'px')};
 resize();
 if(typeof ResizeObserver!=='undefined'){
   const observer=new ResizeObserver(resize);observer.observe(bar);
   doc.defaultView?.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
 }
}
