import {sectors,industrySite} from './industries.js';
import {snapshot} from './identity.js';
import {validate} from './site.js';

const styles={
 finance:[['Iránytű','#102f49','#1461a1','#edf5fb','Mire gyűjt most a család?'],['Aranymetszés','#103d34','#edc586','#faf6eb','Mi legyen a következő közös cél?']],
 estate:[['Panoráma','#173955','#125797','#edf4fa','Hol kezdődik a következő otthonod?'],['Nagyerdő','#123f34','#e4c087','#fbf7ef','Egy jó címnél többet keresel?']],
 auto:[['Útvonal','#182735','#b03620','#f7f4ed','Városi utak vagy hosszú hétvégék?'],['Gran Turismo','#1e2631','#d8bc91','#f1f0eb','Találd meg a hozzád illő autót.']],
 office:[['Kódex','#182f51','#29599c','#eff3f9','Milyen ügyben kérsz konzultációt?'],['Fólió','#481c30','#efd2a3','#fcf7ed','Egy beszélgetés a következő lépésről.']],
 health:[['Forrás','#123d43','#006e68','#eaf7f5','Mikor lenne jó eljönnöd hozzánk?'],['Harmónia','#19384d','#abdfcc','#f6f7f1','Időpont a saját napirended szerint.']],
 beauty:[['Szirom','#603949','#97345c','#fff0f4','Ma milyen színt választanál?'],['Bársony','#482839','#f1c0ae','#fff6ed','Egy kis idő, ami csak a tiéd.']],
 build:[['Alaprajz','#22313c','#a74514','#fff3e5','Felújítás vagy új otthon?'],['Metszet','#233433','#f0b37b','#f8f3ea','A tervektől a kulcsátadásig.']],
 dining:[['Terasz','#433222','#9b3b20','#fff3dd','Van kedvetek egy közös ebédhez?'],['Esti kert','#263e30','#edcc8f','#fbf6e8','Ma este ki ül melléd?']]
};
const names={office:'Ügyvédi iroda',estate:'Ingatlaniroda',build:'Építőipari vállalkozás'};
export const catalog=Object.keys(styles).map(key=>{
 const d=sectors.find(x=>x.key===key);
 return {...d,name:names[key]||d.name,brand:key==='office'?'Fólió Ügyvédi Iroda':d.brand};
});
export function variant(key,theme){
 if(!Object.hasOwn(styles,key)||!['A','B'].includes(theme))throw Error('Ismeretlen sablon.');
 const [name,ink,accent,paper,title]=styles[key][theme==='A'?0:1];
 return {name,ink,accent,paper,title};
}
function law(s){
 s.intro='Írd meg röviden az ügy típusát. Az első egyeztetésen áttekintjük a kérdéseidet és a közös munka lehetséges kereteit.';
 const about=s.blocks[1],overview=s.subpages[0],service=s.subpages[2];
 about.title='Személyes egyeztetés az irodában';
 about.body='Az első találkozó előtt megbeszéljük a konzultáció időpontját, helyszínét és az iratok átadásának módját.';
 const name='Szerződések',text='Egyeztessünk a tervezett megállapodás céljáról és ütemezéséről.';
 Object.assign(s.blocks[0].kit.items[1],{name,text});
 Object.assign(overview,{title:'Ügyvédi szolgáltatások',intro:s.intro});
 Object.assign(overview.blocks[1],{title:name,body:text});
 Object.assign(service,{slug:'szerzodesek',menu:name,title:name,intro:text});
 service.blocks[0].body='Elsőként a szerződés típusát és a tervezett időzítést beszéljük meg.';
 Object.assign(s.subpages[4],{title:about.title,intro:about.body});
 s.subpages[4].blocks[0].body=s.intro;
 for(const p of s.subpages){p.seoTitle=p.title+' | '+s.brand;p.description=p.intro}
}
export function design(key,theme,brand,email=''){
 const d=catalog.find(x=>x.key===key),v=variant(key,theme);
 const s=industrySite(key,brand?.trim()||d.brand,email),light=theme==='A';
 if(key==='office')law(s);
 if(key==='finance'&&!light){
  s.intro='Új otthon, családi utazás vagy több mozgástér a hónap végén. Beszéljük át, melyik tervednek szeretnél először helyet adni.';
  s.button='Egyeztetést kérek';
 }
 Object.assign(s,{catalogArt:true,theme,label:d.name,ink:v.ink,accent:v.accent,paper:v.paper,title:v.title,font:light?'sans':'serif'});
 Object.assign(s.look,{pair:light?'clean':'editorial',radius:light?'round':'square',button:light?'pill':'solid',header:light?'light':'base',shadow:light?'soft':'none',footer:light?'light':'center'});
 s.premium={header:true,arch:!light,gradient:light?'soft':'rings',cards:light,label:key==='dining'?'Asztalfoglalás':key==='health'?'Időpontkérés':'Kapcsolat',topics:[]};
 if(!light)s.blocks=[s.blocks[1],s.blocks[0],s.blocks[3],s.blocks[2]];
 if(key==='dining'){
  const menu=s.blocks.find(b=>b.kit?.kind==='services');
  Object.assign(menu,{menu:'Vendégeinknek',title:'Mihez lenne kedvetek?',body:'Nézzétek meg az étlapot, vagy egyeztessünk az asztalról.'});
  const steps=s.blocks.find(b=>b.kit?.kind==='steps');
  Object.assign(steps,{menu:'Foglalás',title:'Hogyan foglalhatsz asztalt?'});
  steps.kit.items=[['Időpont',s.message],['Asztal','Egyeztetjük, hogy a teraszon vagy az étteremben ülnétek.'],['Visszaigazolás','Visszajelzünk az asztalról és a pontos időpontról.']].map(([name,text])=>({name,text,value:''}));
 }
 s.styles=[snapshot(s,theme+' · '+v.name)];
 return validate(s);
}
