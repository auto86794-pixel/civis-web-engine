import {openingData} from './opening.js';
import {compositionData} from './composition.js';
import {premiumData} from './premium.js';
import {artKeys} from './industryArt.js';
import {identityData} from './identity.js';
import {kitData} from './kits.js';
import {mediaData,pack,unpack,limit} from './media.js';
import {layoutData} from './layout.js';
import {pageData} from './pages.js';
import {assets} from './publish.js';
import {validateInbox} from './inquiries.js';
import {checkLinks} from './links.js';
import {defaults,heroData} from './hero.js';
export const themes={A:{ink:'#102e52',accent:'#1661d6',paper:'#eef5ff',font:'sans'},B:{ink:'#103d34',accent:'#ebc487',paper:'#faf5eb',font:'serif'}};
export const block=()=>({menu:'Új rész',title:'Új fejezet',body:''});
export function sample(demo=false){
  return {...defaults,theme:'A',...themes.A,logo:'',brand:demo?'PénzRadar':'',email:'',
    label:demo?'Pénzügyi iránytű':'Bemutatkozás',title:demo?'Láss tisztábban a pénzügyeidben!':'Miért érdemes minket választanod?',
    intro:demo?'Hová tűnik a fizetésed hónap végére? Nézzük meg együtt, hogyan követheted a kiadásaidat, és hogyan tervezhetsz a következő hónapra.':'Mutasd be röviden, kinek és miben segítesz.',
    button:demo?'Megnézem a tippeket':'Tovább', contact:'Kapcsolat',message:demo?'Melyik témáról olvasnál szívesen?':'Írj nekünk, ha kérdésed van!',
    blocks:(demo?[
      ['Kiadások','Kis tételek, nagy összeg','Nézd át az elmúlt hónap előfizetéseit. Melyiket használtad utoljára, és melyikért fizetsz még mindig?'],
      ['Tervezés','A következő hónap','Írd fel egy naptárba a számlák esedékességét. Jelöld külön az évente egyszer érkező kiadásokat is.'],
      ['Megtakarítás','Egy konkrét cél','Adj nevet annak, amire gyűjtesz. A célösszeg mellé írd oda, mennyi van már meg belőle.']
    ]:[['Rólunk','Történetünk','Hogyan indult a vállalkozás?'],['Szolgáltatások','Amiben segítünk','Mutasd be a legfontosabb szolgáltatásaidat.'],['Munkáink','Referenciák','Mutass be egy elkészült munkát.']]).map(([menu,title,body])=>({menu,title,body}))};
}
export function validate(s){
  s=unpack(s);
  function check(ok){if(!ok)throw Error('Ellenőrizd a sablont, a logót és a kitöltött mezőket.')}
  function read(o,key,n,required=false){
    const v=o?.[key];check(typeof v==='string'&&v.length<=n&&(!required||v.trim())&&!v.includes('\0'));return v;
  }
  check(['A','B'].includes(s?.theme)&&['sans','serif','human'].includes(s.font));
  const out={...heroData(s),theme:s.theme,font:s.font};
  for(const k of ['ink','accent','paper']){check(/^#[a-f0-9]{6}$/i.test(read(s,k,7)));out[k]=s[k]}
  for(const [k,n] of Object.entries({brand:80,label:90,title:180,intro:1200,button:60,email:200,contact:50,message:600,logo:140000}))
    out[k]=read(s,k,n,['brand','title','button','contact'].includes(k));
  check(!s.logo||/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(s.logo));
  check(!s.email||/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(s.email));
  check(Array.isArray(s.blocks)&&s.blocks.length>0&&s.blocks.length<=9);
  out.blocks=s.blocks.map(b=>({menu:read(b,'menu',40,true),title:read(b,'title',120,true),body:read(b,'body',2000)}));
  layoutData(s,out);
  compositionData(s,out,true);
  premiumData(s,out);
  identityData(s,out);openingData(s,out);
  if(s.industry!==undefined){check(artKeys.includes(s.industry));out.industry=s.industry}
  if(s.catalogArt===true&&out.industry)out.catalogArt=true;
  if(s.heroCenter===true)out.heroCenter=true;
  function picture(image){
    const src=read(image,'src',106000,true);
    if(!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(src)||(src.length-23)%4)throw Error('Érvénytelen kép.');
    return {src,alt:read(image,'alt',180),caption:read(image,'caption',120)};
  }
  s.blocks.forEach((b,i)=>{
    if(b.kit!==undefined){
      check(!b.image);
      out.blocks[i].kit=kitData(b.kit,read,picture,check);
    }
    if(b.image!==undefined){
      check(['auto','left','right'].includes(b.image.side));
      out.blocks[i].image={...picture(b.image),side:b.image.side};
    }
  });
  if(s.gallery!==undefined){
    check(Array.isArray(s.gallery)&&s.gallery.length<=9);
    out.gallery=s.gallery.map(picture);
    out.galleryTitle=read(s,'galleryTitle',60,out.gallery.length>0);
  }
  assets(s,out);
  checkLinks(s,out);
  if(s.booking!==undefined){
    check(typeof s.booking==='string'&&s.booking.length<400&&/^(?:https:\/\/[a-z\d.-]+|http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?)\/foglalas\.html\?p=[a-f\d-]{36}$/i.test(s.booking));
    out.booking=s.booking;
  }
  if(s.inbox!==undefined)out.inbox=validateInbox(s);
  if(s.subpages!==undefined)out.subpages=pageData(s.subpages,read,picture,check);
  for(const page of [out,...out.subpages||[]]){
    const photos=page.blocks.flatMap(b=>b.kit?.items||[]).reduce((n,x)=>n+(x.image?.src.length||0),0);
    if(photos>1100000)throw Error('Egy oldalon túl sok a portré. Oszd el a csapatot több oldalra.');
  }
  if(s.media!==undefined)out.media=mediaData(s);
  if(new TextEncoder().encode(JSON.stringify(pack(out))).length>limit)throw Error('A terv túl nagy a 3 MB-os mentéshez. Csökkentsd a képek számát.');
  return out;
}
