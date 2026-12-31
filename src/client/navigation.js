export function bindMenu(doc){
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
