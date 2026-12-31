import {quality} from './delivery.js';
const $=key=>document.getElementById('delivery'+key);
function tag(name,value){
 const el=document.createElement(name);el.textContent=value;return el;
}
function download(name,data,type){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
export function documentHTML(report,stamp){
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const lines=items=>'<ul>'+items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
 return '<!doctype html><html lang="hu"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Átadás · '+esc(report.brand)+'</title>'+
 '<style>body{margin:5% auto;padding:0 6%;max-width:820px;color:#152e27;font:16px/1.6 system-ui;overflow-wrap:anywhere}header{border-bottom:3px solid #bb9459;padding-bottom:18px}h1{font:40px Georgia}li{margin:7px 0}pre{white-space:pre-wrap;font:inherit}h2{break-after:avoid}li{break-inside:avoid}</style>'+
 '<header>CÍVIS WEB STÚDIÓ &nbsp; / &nbsp; '+(report.ready?'Átadási dokumentáció':'Ellenőrzési tervezet – nem végleges')+'<h1>'+esc(report.brand)+'</h1>'+esc(report.domain)+' · '+esc(report.name)+' · '+esc(stamp)+'</header>'+
 '<h2>Helyi ellenőrzés · '+report.score+'%</h2>'+lines(report.issues.map(x=>(x.errors.length?'Javítandó · ':'Rendben · ')+x.title+' – '+(x.errors.join(' / ')||x.detail)))+
 '<h2>Oldaljegyzék</h2>'+lines(report.pages.map(x=>x.file+' · '+x.title+' · '+(x.index?'indexelhető':'noindex')))+
 '<h2>Telepítés után</h2>'+lines([...report.tips,'Ellenőrizd az éles HTTPS-címet, a külső linkeket és az elérhetőségeket.','A dokumentációt tartsd a nyilvános webmappán kívül.'])+
 '<h2>A csomag fájljai</h2>'+lines(report.files)+(report.ready?'<h2>Telepítési útmutató</h2><pre>'+esc(report.instructions.replace('a BEALLITAS.txt alapján','az alábbi beállítások alapján'))+'</pre>':'')+'</html>';
}
export function deliveryDesk(context,manage){
 const dialog=$('Dialog');
 let run=0,snapshot,result,stamp;
 function message(text){
   $('Status').hidden=!text;$('Status').textContent=text;
 }
 function reset(){
   run++;snapshot=null;result=null;$('Body').hidden=true;
   $('Allow').disabled=false;$('Allow').checked=false;$('Zip').disabled=true;
 }
 function draw(){
   const a=result;
   $('Brand').textContent=a.brand;
   $('Plan').textContent=a.domain+' · '+a.name;
   $('Score').textContent=a.score+'%';
   $('Total').textContent=a.passed+' / '+a.issues.length+' pont rendben';
   $('Checks').replaceChildren();
   for(const issue of [...a.issues].sort((x,y)=>Number(!!y.errors.length)-Number(!!x.errors.length))){
     const box=tag('div',''),bad=issue.errors.length>0;
     box.className=bad?'deliveryBad':'deliveryGood';
     box.append(tag('b',(bad?'!  ':'✓  ')+issue.title));
     for(const text of bad?issue.errors:[issue.detail])box.append(tag('span',text));
     $('Checks').append(box);
   }
   $('Verdict').textContent=a.ready?'Átadásra kész':'Még '+(a.issues.length-a.passed)+' pont javítandó';
   $('Detail').textContent=(snapshot.accepted?'A jóváhagyott '+a.name+' tervet ellenőriztük a jelenlegi főoldali SEO-adatokkal.':'A mentett tervet ellenőriztük. A végleges ZIP-hez ügyféljóváhagyás szükséges.')+' A vizsgálat helyi, a tárhelyet és a külső szolgáltatásokat külön ellenőrizd.';
   $('Pages').textContent=a.pages.length+' oldal · '+a.files.length+' fájl';
   $('Map').replaceChildren(...a.pages.map(p=>tag('li',p.file+' · '+(p.index?'indexelhető':'noindex'))));
   $('Tips').replaceChildren();
   if(a.tips.length)$('Tips').append(tag('b','Javaslatok'),...a.tips.map(x=>tag('p',x)));
   $('Consent').hidden=!a.ready;
   $('Doc').textContent=a.ready?'Átadási dokumentáció · HTML':'Hibajegyzék · HTML';
   $('Body').hidden=false;message('');dialog.scrollTop=0;
 }
 function fetchSnapshot(){
   const {p,ready}=context();
   if(!ready)throw Error('Előbb mentsd a tervet, vagy várd meg a betöltés végét.');
   return manage({cmd:'delivery',id:p.id,revision:p.revision});
 }
 async function check(){
   reset();const token=run;
   message('A mentett terv és a weboldal fájljainak ellenőrzése…');
   try{
     const fresh=await fetchSnapshot();
     if(token!==run||!dialog.open)return;
     if(!fresh.plan)throw Error('Mentsd el az első tervet az Építőben.');
     snapshot=fresh;result=quality(fresh);stamp=new Date().toLocaleString('hu-HU');draw();
   }catch(e){if(token===run)message(e.message)}
 }
 $('Open').onclick=()=>{dialog.showModal();check()};
 $('Close').onclick=()=>dialog.close();
 dialog.onclose=reset;
 $('Again').onclick=check;
 $('Allow').onchange=()=>{$('Zip').disabled=!result?.ready||!$('Allow').checked};
 $('Doc').onclick=()=>download((result.ready?'atadas-':'ellenorzes-')+result.domain+'.html',documentHTML(result,stamp),'text/html;charset=utf-8');
 $('Zip').onclick=async()=>{
   if(!result?.ready||!$('Allow').checked)return;
   const token=run;$('Zip').disabled=true;$('Allow').disabled=true;message('A jóváhagyás és a SEO-adatok újbóli ellenőrzése…');
   try{
     const fresh=await fetchSnapshot();
     if(token!==run||!dialog.open)return;
     if(!fresh.accepted||JSON.stringify(fresh)!==JSON.stringify(snapshot))throw Error('A terv, a jóváhagyás vagy a SEO megváltozott. Nyisd meg újra az átadási központot.');
     download(result.domain+'-'+fresh.review.theme+'-v'+fresh.review.rev+'.zip',result.zip,'application/zip');
     message('A ZIP letöltését elindítottuk. Mentsd el külön az átadási dokumentációt is.');
   }catch(e){if(token===run){reset();message(e.message)}}
   finally{if(token===run){$('Allow').checked=false;$('Allow').disabled=false}}
 };
}
