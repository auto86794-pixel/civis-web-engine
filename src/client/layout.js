import {compositionData} from './composition.js';
export function layoutData(page,out){
  if(page.columns!==undefined){
    if(![1,2,3].includes(page.columns))throw Error('Válassz 1–3 oszlopot.');
    out.columns=page.columns;
  }
  page.blocks.forEach((b,i)=>{
    const dest=out.blocks[i];
    compositionData(b,dest);
    for(const [key,allowed] of Object.entries({hidden:[true,false],mobileSize:[14,16,18,20,22],mobileSpace:[8,12,16,24,32],mobileAlign:['left','center','right'],size:[14,16,18,20,22],space:[12,20,30,40,52]})){
      if(b[key]===undefined)continue;
      if(!allowed.includes(b[key]))throw Error('Érvénytelen blokkbeállítás.');
      dest[key]=b[key];
    }
    if(b.background!==undefined){
      if(typeof b.background!=='string'||!/^#[0-9a-f]{6}$/i.test(b.background))throw Error('Hibás háttérszín.');
      dest.background=b.background;
    }
  });
}
export function layoutCSS(site,contrast){
  let css=`
  :is(.hero,.chapter,article) [role=button]{cursor:text;outline:1px dashed currentColor;outline-offset:3px;min-height:1em}
  :is(.hero,.chapter,article) [role=button]:is(:focus,:hover){outline:2px solid currentColor}
  main.wrap>article{min-width:0}
  main.wrap>article small{display:block;overflow-wrap:break-word;word-break:normal;letter-spacing:.11em}
  @media(min-width:701px){
    main.wrap:not(.prose)>article:not(.story){grid-template-columns:minmax(178px,1fr) 2fr 3fr}
  }
  main.wrap[data-cols]{display:grid;grid-template-columns:minmax(0,1fr)}
  main.wrap[data-cols]>article{grid-column:auto;display:block;padding:clamp(16px,2.4vw,30px)}
  main.wrap[data-cols] .story h2{font-size:clamp(25px,2.4vw,36px)}
  main.wrap[data-cols] figure{margin-bottom:18px}
  @media(min-width:720px){main.wrap:is([data-cols="2"],[data-cols="3"]){grid-template-columns:repeat(2,minmax(0,1fr))}}
  @media(min-width:980px){main.wrap[data-cols="3"]{grid-template-columns:repeat(3,minmax(0,1fr))}}
  @media(max-width:850px){main.wrap:not([data-cols])>article:not(.story){display:block}}
  `;
  [site,...site.subpages||[]].forEach((page,n)=>page.blocks.forEach((b,i)=>{
    if(b.hidden)return;
    const sel='main[data-layout="'+n+'"] #b'+i;
    if(/^#[a-f0-9]{6}$/i.test(b.background))css+=sel+'{background:'+b.background+';color:'+contrast(b.background)+'}'+sel+' small{color:inherit}';
    if(Number.isInteger(b.space))css+=sel+'{padding:min('+b.space+'px,6vw)}';
    if(Number.isInteger(b.size))css+=sel+' p{font-size:'+b.size+'px}'+sel+' .piece{font-size:'+b.size+'px}'+sel+' h2{font-size:'+Math.round(b.size*1.72)+'px}';
  }));
  return css;
}
export function mobileCSS(site){
 let css='';
 [site,...site.subpages||[]].forEach((page,n)=>page.blocks.forEach((b,i)=>{
  if(b.hidden)return;
  const sel='main[data-layout="'+n+'"] article#b'+i;
  if(Number.isInteger(b.mobileSpace))css+=sel+'{padding:'+b.mobileSpace+'px}';
  if(Number.isInteger(b.mobileSize))css+=sel+' p,'+sel+' .piece{font-size:'+b.mobileSize+'px}'+sel+' h2{font-size:'+Math.round(b.mobileSize*1.6)+'px}';
  if(['left','center','right'].includes(b.mobileAlign))css+=sel+','+sel+' .piece{text-align:'+b.mobileAlign+'}';
 }));
 return css?'@media(max-width:700px){'+css+'}':'';
}
