export const templates={
 services:['Szolgáltatások','Miben segíthetünk?','Válaszd ki, hol szeretnél elindulni.',[
 ['Felmérés','Átbeszéljük a céljaidat és a jelenlegi helyzetet.','search'],
 ['Tervezés','Sorrendbe állítjuk a teendőket.','plan'],
 ['Támogatás','Végigkísérünk a megvalósítás során.','heart']]],
 quotes:['Vélemények','Ügyfeleink mondták','Tapasztalatok a közös munkáról.',[
 ['Ügyfél neve','Ide illeszd a jóváhagyott véleményt.',''],['Ügyfél neve','Ide illeszd a jóváhagyott véleményt.','']]],
 stats:['Számokban','Eredményeink','Mutasd be a legfontosabb mérőszámokat.',[
 ['év tapasztalat','','5'],['lezárt projekt','','120'],['település','','12']]],
 prices:['Csomagok','Válassz csomagot','A részleteket közösen pontosítjuk.',[
 ['Alap','Egyszeri konzultáció','Egyedi ár'],['Plusz','Konzultáció és részletes terv','Egyedi ár'],['Prémium','Tervezés és folyamatos támogatás','Egyedi ár']]],
 steps:['Folyamat','Hogyan dolgozunk?','Az első beszélgetéstől az átadásig.',[
 ['Egyeztetés','Elmondod, mit szeretnél elérni.',''],['Javaslat','Megtervezzük a következő lépéseket.',''],['Megvalósítás','Elkészítjük és együtt átnézzük az eredményt.','']]],
 offer:['Ajánlat','Beszéljük át az elképzelésedet!','Írd meg, mire van szükséged, és egyeztetünk egy időpontot.',[]],
 team:['Csapat','Ismerj meg minket','Akikkel együtt dolgozhatsz.',[
 ['Munkatárs neve','Szakterület',''],['Munkatárs neve','Szakterület','']]]
};
export const icons={search:'Keresés',plan:'Terv',heart:'Szív',check:'Pipa',home:'Otthon',star:'Csillag'};
const paths={search:'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',plan:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',heart:'M12 21 3 12C-2 4 8 0 12 7c4-7 14-3 9 5z',check:'M3 12l6 6L21 5',home:'M2 11 12 2l10 9M5 9v12h14V9M10 21v-7h4v7',star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'};
export function preset(kind){
 const [menu,title,body,items]=templates[kind];
 return {menu,title,body,kit:{kind,items:items.map(([name,text,value])=>({name,text,value})),button:kind==='prices'?'Ajánlatot kérek':kind==='offer'?'Kapcsolatfelvétel':'',sample:true}};
}
export function kitData(kit,read,picture,check){
 const {kind,items}=kit;
 check(typeof kind==='string'&&Object.hasOwn(templates,kind)&&Array.isArray(items));
 check(kind==='offer'?items.length===0:items.length>=1&&items.length<=6);
 const button=read(kit,'button',60,['prices','offer'].includes(kind));
 return {kind,button,sample:kit.sample!==false,items:items.map(x=>{
   const name=read(x,'name',90,true),text=read(x,'text',500),value=read(x,'value',80);
   if(kind==='stats'&&!/^(0|[1-9][0-9]{0,8})$/.test(value))throw Error('A számlálóhoz legfeljebb 9 jegyű egész számot írj.');
   if(kind==='services')check(Object.hasOwn(icons,value));
   if(kind==='prices')check(value.trim());
   const item={name,text,value};
   if(kind==='team'&&x.image)item.image=picture(x.image);
   return item;
 })};
}
export function kitHTML(b,esc,photo){
 const {kind,items,button}=b.kit;
 const cta=button?'<a class="cta" href="#contact">'+esc(button)+'</a>':'';
 const cards=items.map((item,j)=>{
   const name='<h3>'+esc(item.name)+'</h3>',text='<div class="detail">'+esc(item.text)+'</div>',v=esc(item.value);
   let inner=name+text;
   if(kind==='services')inner='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[item.value]+'"/></svg>'+inner;
   if(kind==='steps')inner='<b class="stepNo">0'+(j+1)+'</b>'+inner;
   if(kind==='quotes')inner='<span aria-hidden="true">“</span><blockquote>'+esc(item.text)+'</blockquote>'+name;
   if(kind==='stats')inner='<strong data-count="'+v+'">'+v+'</strong>'+name;
   if(kind==='prices')inner=name+'<strong>'+v+'</strong>'+text+cta;
   if(kind==='team')inner=(item.image?photo(item.image,j):'<span class="monogram">'+esc(item.name.trim().slice(0,1).toUpperCase())+'</span>')+inner;
   return '<div class="piece">'+inner+'</div>';
 }).join('');
 const notice=b.kit.sample&&['quotes','stats','team','prices'].includes(kind)?'<small class="sampleTag">Mintaadatok</small>':'';
 return notice+(cards?'<div class="pieces">'+cards+'</div>':cta);
}
export const kitCSS=`
main.wrap>article.kit{display:block;grid-column:1/-1;min-width:0}
.kit .pieces{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));gap:16px;margin-top:24px}
.kit .piece{display:flex;flex-direction:column;align-items:flex-start;min-width:0;padding:clamp(16px,2.4vw,28px);border:1px solid color-mix(in srgb,currentColor 18%,transparent);border-radius:14px}
.kit h3{margin:12px 0 8px;line-height:1.25;font-size:1.25em}
.kit .detail,.kit blockquote{white-space:pre-line}
.kit svg{width:34px;height:34px;margin:0;color:inherit}
.kit blockquote{margin:0 0 18px;font:italic 1.16em/1.5 Georgia;flex:1}
.kit.quotes span{font:64px/0.85 Georgia}
.kit .stepNo{border-bottom:2px solid currentColor;padding-bottom:5px;font-weight:bold}
.kit strong{display:block;font-size:1.55em;line-height:1.15;margin:8px 0 16px}
.kit.stats strong{font-size:clamp(24px,3vw,38px);font-variant-numeric:tabular-nums;margin:0}
.kit.prices .detail{flex:1;margin-bottom:16px}
.kit.prices .cta{font-size:15px}
.kit.team .piece{padding:0 0 22px;overflow:hidden;align-items:center;text-align:center}
.kit.team h3,.kit.team .detail{padding-inline:14px}
.kit.team img{width:100%;aspect-ratio:4/3;object-fit:cover}
.kit .monogram{display:grid;place-items:center;aspect-ratio:1;width:84px;border-radius:50%;border:1px solid;margin:24px auto 10px;font:38px Georgia}
.kit.offer{text-align:center}.kit.offer p{margin-inline:auto}
.hero.centered .wrap{display:flex;flex-direction:column;text-align:center;align-items:center}
.hero.centered .wrap>div{align-self:center;max-width:800px}
.hero.centered p{margin-inline:auto}.hero.centered svg{display:none}
.hero.centered.split .photo{margin-top:24px}
.hero.centered.cover:after{background:rgba(3,14,24,.66)}
`;

export function animateStats(doc){
  if(!doc||typeof IntersectionObserver==='undefined'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const el=entry.target;
      observer.unobserve(el);
      const n=Number(el.dataset.count),start=performance.now();
      function tick(now){
        if(!el.isConnected)return;
        const t=Math.max(0,Math.min(1,(now-start)/1050));
        el.textContent=String(Math.round(n*(1-(1-t)**3)));
        if(t<1)requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
  });
  doc.querySelectorAll('[data-count]').forEach(el=>observer.observe(el));
}
