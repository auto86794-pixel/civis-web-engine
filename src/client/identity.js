import {heads,feet,groups} from './edges.js';
import {fontCSS} from './manrope.js';
export const palettes=[
 ['Balaton','#12364b','#72dfdc','#eff8fa'],
 ['Terrakotta','#492820','#ec996e','#fff4eb'],
 ['Levendula','#34294f','#ceafff','#f7f3ff'],
 ['Bordó','#511c32','#efb3bf','#fff4f5'],
 ['Olívaliget','#283e2e','#d2dd85','#f6f7ed'],
 ['Grafit','#23262d','#ffcb52','#f4f4f5']
];
export const choices={
 pair:['Betűpárosítás',{base:'Eredeti címbetű és Arial',editorial:'Georgia és Manrope',modern:'Manrope és Arial',studio:'Manrope és Georgia',clean:'Manrope mindenhol',classic:'Palatino és Manrope'}],
 radius:['Sarkok',{base:'Sablon szerint',square:'Szögletes',soft:'Enyhén kerek',round:'Erősen kerek'}],
 shadow:['Árnyék',{base:'Sablon szerint',none:'Nincs',soft:'Finom',deep:'Határozott'}],
 button:['Gombok',{base:'Sablon szerint',pill:'Kapszula',outline:'Körvonalas',solid:'Szögletes',lift:'Kiemelt'}],
 header:['Fejléc',{base:'Klasszikus',light:'Világos',center:'Középre zárt',...heads}],
 footer:['Lábléc',{base:'Két hasáb',light:'Világos',center:'Középre zárt',...feet}],
 mobileSkin:['Mobilmenü',{base:'Klasszikus',pill:'Színes kapszula',card:'Kártyás menü'}],
 action:['Kiemelt gomb',{base:'Sablon szerint',contact:'Kapcsolat',booking:'Időpontfoglalás',both:'Kapcsolat és foglalás'}],
 socialMode:['Közösségi profilok',{base:'Szöveges',icons:'Ikonok',both:'Ikonok felirattal'}]
};
export const defaults=()=>({...Object.fromEntries(Object.keys(choices).map(k=>[k,'base'])),sticky:false,mobile:true});
export function appearance(input){
 const out=defaults();
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Érvénytelen arculat.');
 for(const k of Object.keys(out)){
  if(input[k]===undefined)continue;
  const v=input[k];
  if(choices[k]?typeof v!=='string'||!Object.hasOwn(choices[k][1],v):typeof v!=='boolean')throw Error('Érvénytelen arculati beállítás.');
  out[k]=v;
 }
 return out;
}
export function snapshot(site,name){
 if(typeof name!=='string'||!name.trim()||name.length>60||/[\0-\x1f]/.test(name))throw Error('Adj az arculatnak 1–60 karakteres nevet.');
 const {ink,paper,accent,font}=site;
 if(![ink,paper,accent].every(c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c))||!['sans','serif','human'].includes(font))throw Error('Hibás arculati színek vagy betűtípus.');
 return {name:name.trim(),ink,paper,accent,font,look:appearance(site.look??defaults())};
}
export function applyStyle(target,item){
 const {name,...style}=snapshot(item,item.name);
 Object.assign(target,style);
}
export function edgePreset(kind,name,look){
 if(!Object.hasOwn(groups,kind)||typeof name!=='string'||!name.trim()||name.length>60||/[\x00-\x1f]/.test(name))throw Error('Adj a sablonnak 1–60 karakteres nevet.');
 const clean=appearance(look);
 return {kind,name:name.trim(),look:Object.fromEntries(groups[kind].map(k=>[k,clean[k]]))};
}
export function identityData(s,out){
 if(s.edges!==undefined){
  if(!Array.isArray(s.edges)||s.edges.length>24)throw Error('Legfeljebb 24 fejléc- és láblécsablon menthető egy tervben.');
  out.edges=s.edges.map(x=>edgePreset(x?.kind,x?.name,x?.look));
 }
 if(s.look!==undefined)out.look=appearance(s.look);
 if(s.styles!==undefined){
  if(!Array.isArray(s.styles)||s.styles.length>12)throw Error('Tervenként legfeljebb 12 arculat menthető.');
  out.styles=s.styles.map(x=>snapshot(x,x.name));
 }
}
const man='"Manrope Variable",Arial,sans-serif',serif='Georgia,serif';
const pairs={editorial:[serif,man],modern:[man,'Arial,sans-serif'],studio:[man,serif],clean:[man,man],classic:['"Palatino Linotype",Palatino,Georgia,serif',man]};
export const hasWebfont=s=>Object.hasOwn(pairs,s.look?.pair);
export function identityCSS(s,preview,contrast){
 const look=appearance(s.look||{}),pair=pairs[look.pair];
 const r={square:0,soft:10,round:26}[look.radius];
 const sh={none:'none',soft:'0 6px 22px #12223215',deep:'0 15px 34px #1222322b'}[look.shadow];
 const button={base:'',pill:'border-radius:100px',solid:'border-radius:0',lift:'border-radius:12px;box-shadow:0 6px 0 #0003',outline:'border:2px solid currentColor;background:transparent;color:inherit'}[look.button];
 return `
 ${pair&&!preview?fontCSS:''}
 ${pair?'body,input,select,textarea,button,small{font-family:'+pair[1]+'}h1,h2,h3,.brand,.kit blockquote{font-family:'+pair[0]+'}':''}
 ${r!==undefined?'main.wrap article,.kit .piece,.split .photo,.story img,.thumb img,.request,.reading>a,.submenu>div,.cta:not(.callNow){border-radius:'+r+'px}':''}
 ${sh?'main.wrap article:not(.kit),.kit .piece,.kit.offer,.split .photo,.story img,.thumb img,.request{box-shadow:'+sh+'}':''}
 ${button?'body .cta:not(.callNow){'+button+'}':''}
 .cta:focus-visible,nav :focus-visible{outline:3px solid currentColor;outline-offset:4px}
 .hero .cta:after{content:"";display:inline-block;width:.46em;height:.46em;border-top:2px solid currentColor;border-right:2px solid currentColor;transform:rotate(45deg);margin:0 .2em .08em .55em}
 .cta:hover{text-decoration:underline;text-underline-offset:4px}
 ${s.theme==='A'&&contrast(s.accent)==='#071421'?'article small,.hero:not(.cover) small{color:inherit}.hero.graphic svg{color:color-mix(in srgb,'+s.accent+' 55%,'+s.ink+')}':''}
 ${look.header==='light'?'header{background:'+s.paper+';color:'+contrast(s.paper)+';border-bottom:1px solid #15273326}':''}
 ${look.header==='center'?'@media(min-width:781px){header nav.wrap{flex-direction:column;justify-content:center;gap:12px}nav .links{justify-content:center}}':''}
 ${look.footer==='light'?'footer{background:'+s.paper+';color:'+contrast(s.paper)+';border-top:1px solid #15273326}':''}
 ${look.footer==='center'?'footer .wrap.foot{grid-template-columns:1fr;text-align:center;justify-items:center}footer .endline,footer .social{justify-content:center}footer .reach{margin-inline:auto}footer .endline a:last-child{margin-left:0}':''}
 ${look.sticky?'header{position:sticky;top:0;z-index:4;box-shadow:0 3px 14px #0001}html{scroll-padding-top:var(--offset,120px)}':''}
 nav .brand{min-width:0;max-width:100%}nav .links{max-width:100%}
 .menuButton{display:none}
 .submenu>div{max-height:58dvh;overflow:auto}
 nav .submenu:first-child>div{right:auto;left:0}
 @media(max-width:780px){
  nav .submenu>div{position:static;max-width:100%;min-width:0;max-height:none}
  nav.enhanced.wrap{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 10px;padding-block:14px}
  nav.enhanced .brand{font-size:clamp(17px,5vw,23px)}
  nav.enhanced .brand img{width:38px;height:36px}
  nav.enhanced .menuButton{display:flex;align-items:center;gap:8px;min-height:44px;background:transparent;color:inherit;border:1px solid currentColor;border-radius:10px;font:inherit;font-size:14px;font-weight:bold;padding:10px 12px;cursor:pointer}
  .menuButton:before{content:"";width:17px;height:2px;background:currentColor;box-shadow:0 5px,0 -5px}
  .menuButton[aria-expanded=true]:before{content:"×";font-size:23px;background:none;height:auto;line-height:1;box-shadow:none}
  nav.enhanced .links{display:none;grid-column:1/-1;max-height:58dvh;overflow:auto;padding-top:12px;gap:0}
  nav.enhanced .menuButton[aria-expanded=true]+.links{display:grid}
  nav.enhanced .links>a,nav.enhanced summary{padding:12px 4px;min-height:44px;border-top:1px solid color-mix(in srgb,currentColor 18%,transparent)}
 }
 `;
}
