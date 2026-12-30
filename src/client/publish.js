import {active} from './inquiries.js';

export function assets(s,out){
  for(const [key,max,format] of [
    ['favicon',32000,/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/],
    ['share',128000,/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/]
  ]){
    if(s[key]===undefined)continue;
    const value=s[key];
    if(typeof value!=='string'||value.length>max||value&&(!format.test(value)||value.split(',')[1].length%4!==0))
      throw Error('A megosztási kép vagy a favicon hibás. Töltsd fel újra.');
    out[key]=value;
  }
}
export function info(s,seo={}){
  seo??={};
  const domain=seo.domain||'';
  const base=/^(?:[a-z0-9][a-z0-9-]{0,62}\.)+[a-z0-9-]{2,63}$/i.test(domain)?'https://'+domain+'/':'';
  const title=seo.title?.trim()||[s.brand,s.title].filter(Boolean).join(' – ');
  const desc=seo.description?.trim()||s.intro||'';
  const image=s.share?'megosztas.jpg':s.photo&&s.layout!=='graphic'?'images/nyitokep.jpg':'';
  const ready=!!(base&&seo.path==='/'&&seo.indexable===true&&seo.title?.trim()&&seo.description?.trim());
  const live=ready&&seo.approved===true;
  return {title,desc,base,image,ready,live};
}
export function checks(s,seo){
  const {ready,live,base,image}=info(s,seo);
  const pictures=[...s.blocks.map(b=>b.image).filter(Boolean),...s.gallery||[]];
  if(s.layout==='split'&&s.photo)pictures.push(s);
  const missing=pictures.filter(x=>!x.alt?.trim()).length;
  const items=[
    [!!base,'Domain',base||'Ellenőrizd a projekt domainjét.'],
    [!!seo?.title?.trim()&&!!seo?.description?.trim(),'Főoldali SEO',seo?.title?seo.title:'A SEO-oldalaknál vedd fel a / útvonalat.'],
    [ready,'Indexelési beállítás',ready?'A főoldal engedélyezett.':'A / SEO-oldal hiányzik vagy noindex.'],
    [live,'Export',live?'Nyilvános · sitemap.xml készül':'Tervezet · noindex, webhelytérkép nélkül'],
    [!!image,'Megosztási kép',image||'Tölts fel képet.'],
    [!!s.favicon,'Favicon',s.favicon?'Egyedi ikon':'Nincs feltöltve.'],
    [!missing,'Képleírások',missing?missing+' képnél hiányzik.':'Nincs hiányzó leírás.'],
    [!!(s.email||s.phone),'Kapcsolat',s.email||s.phone||'Adj meg nyilvános elérhetőséget.'],
    [!s.blocks.some(b=>/Mutass be egy|Mutasd be a|Hogyan indult a vállalkozás/.test(b.body))&&!/Mutasd be röviden/.test(s.intro),'Mintaszöveg','Ellenőrizd a végleges szöveget.']
  ];
  if(active(s).length)items.push([false,'Űrlapok','A fogadó szervert és a levélküldést élesben is próbáld ki.']);
  return items;
}
export function metadata(s,seo,esc){
  const {base,title,desc,image}=info(s,seo);
  const faq=s.inbox?.faq||[];
  const graph=[{'@type':'WebSite',name:s.brand,inLanguage:'hu-HU',...(base?{url:base}:{})}];
  const page={'@type':faq.length?'FAQPage':'WebPage',name:title,description:desc,inLanguage:'hu-HU',...(base?{url:base}:{})};
  if(faq.length)page.mainEntity=faq.map(({q,a})=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}));
  graph.push(page);
  const data=JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c');
  const tags={'og:type':'website','og:locale':'hu_HU','og:site_name':s.brand,'og:title':title,'og:description':desc};
  if(base)tags['og:url']=base;
  if(base&&image)tags['og:image']=base+image;
  if(base&&s.share)Object.assign(tags,{'og:image:width':'1200','og:image:height':'630'});
  return (base?'<link rel="canonical" href="'+esc(base)+'">':'')+
    (s.favicon?'<link rel="icon" type="image/png" sizes="64x64" href="favicon.png">':'')+
    Object.entries(tags).map(([k,v])=>'<meta property="'+k+'" content="'+esc(v)+'">').join('')+
    '<script type="application/ld+json">'+data+'</script>';
}
export function deliver(s,seo,put){
  const {base,live}=info(s,seo);
  put('robots.txt','User-agent: *\nAllow: /\n'+(live?'Sitemap: '+base+'sitemap.xml\n':''));
  if(live)put('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+base+'</loc></url></urlset>');
  put('ATADAS.txt',[
    s.brand+' • Ügyféloldal',base,
    live?'Nyilvános export • indexelés engedélyezve':'TERVEZET • noindex • nem hozzáférés-védelem',
    'Az útmutatót tartsd meg külön, ne másold nyilvános mappába.',
    '1. Mentsd a korábbi weboldalt, majd a megfelelő domain gyökerébe telepítsd az index.html, style.css, site.js és robots.txt fájlokat.',
    '2. A mellékelt képfájlok és az images mappa neve maradjon változatlan. Az oldal HTTPS-címét ellenőrizd.',
    active(s).length?'3. Az űrlapokhoz a BEALLITAS.txt alapján telepítsd az api/contact.js végpontot. Saját Node-kiszolgáló esetén a server.cjs is kell. Titkos kulcsot ne tölts fel publikus fájlban.':'3. Az oldal statikus tárhelyen futtatható.',
    live?'4. Töltsd fel a sitemap.xml fájlt is. A Search Console-ban a '+base+'sitemap.xml címet használd.':'4. Ne maradjon korábbi sitemap.xml ezen a tárhelyen. Bizalmas tervezethez használj hozzáférés-védelmet. Közzétételhez kérj új, nyilvános exportot.',
    '5. Próbáld ki mobilon és számítógépen a menüt, gombokat, telefonszámokat, a megosztást és a bekapcsolt űrlapokat.',
    '', 'Átadási ellenőrzés',...checks(s,seo).map(([ok,label,detail])=>(ok?'[OK] ':'[Ellenőrizd] ')+label+' – '+detail)
  ].join('\n'));
}
