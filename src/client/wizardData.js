import {starter,sectors} from './industries.js';
import {validate} from './site.js';
import {socials} from './links.js';
import {palettes,snapshot} from './identity.js';

function slug(text){
 return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  .replace(/[^a-z0-9]+/g,'-').slice(0,40).replace(/^-|-$/g,'')||'minta';
}
export function defaultIntro(d){return d.key==='estate'?'Eladnád az ingatlanodat, vagy új otthont keresel? Kezdjük azzal, hol és mikor tervezed a költözést.':d.intro}
export function generate(input,id){
 const {key,brand,activity,city,area,services,phone='',email='',logo=''}=input;
 const d=sectors.find(x=>x.key===key);
 if(!d||![brand,activity,city].every(x=>x?.trim()))throw Error('Ellenőrizd az alapadatokat és az iparágat.');
 if(!services.length||services.length>6||services.some(v=>!v.name.trim()||!v.text.trim()))throw Error('Adj meg 1–6 szolgáltatást leírással.');
 const data=starter(key,brand,input.domain||slug(brand)+'.test',email,id);
 const project=data.projects[0],s=project.details.site;
 const region=[...new Set([city,area].filter(Boolean))].join(' és ');
 const names=services.map(v=>v.name).join(', ');
 const topic=activity+' · '+city;
 const lead=defaultIntro(d);
 Object.assign(s,{phone,logo,label:topic,address:city,footnote:area?'Szolgáltatási terület – '+area:'',
   intro:input.intro||lead,title:input.headline||d.title});
 for(const k of Object.keys(socials))s[k]=input[k]||'';
 const colors=palettes.find(p=>p[0]===input.palette);
 if(colors)[,s.ink,s.accent,s.paper]=colors;
 s.styles=[snapshot(s,colors?.[0]||d.name)];
 const overview=s.subpages[0],about=s.subpages.at(-2),guide=s.subpages.at(-1);
 const info=brand+' – '+activity+'. '+region+' területén a következőkkel fordulhatsz hozzánk: '+names+'.';
 s.blocks[0].kit.items=services.map(({name,text},i)=>({name,text,value:['search','plan','check'][i%3]}));
 s.blocks[0].body='Válassz a szolgáltatások közül, és nézd meg a részleteket.';
 s.blocks[1].body=brand+' · '+region+'\n'+d.story;
 const block=(title,body,i)=>({menu:String(i),title,body});
 Object.assign(overview,{title:activity+' – szolgáltatások',intro:info,description:info,seoTitle:'Szolgáltatások · '+city+' | '+brand,
  blocks:services.map(({name,text},i)=>block(name,text,i+1))});
 const pages=services.map(({name,text},i)=>{
   const original=d.services.find(v=>v[1]===name&&v[2]===text);
   const blocks=original?[block('Részletek',original[3],1)]:[];
   blocks.push(block('Első egyeztetés',d.reply,blocks.length+1));
   return {kind:'page',slug:'szolgaltatas-'+(i+1)+'-'+slug(name),menu:name,parent:overview.slug,title:name,intro:text,
    seoTitle:name+' · '+city+' | '+brand,description:brand+' – '+name+' · '+region+'. '+text,indexable:false,blocks};
 });
 Object.assign(about,{intro:s.blocks[1].body,description:info,seoTitle:'Rólunk · '+city+' | '+brand});
 about.blocks[0].body=s.intro;
 s.subpages=[overview,...pages,about,guide];
 Object.assign(project.details,{company:brand,phone,email,requirements:info,site:validate(s)});
 Object.assign(data.pages[0],{title:topic+' | '+brand,description:info});
 return data;
}
