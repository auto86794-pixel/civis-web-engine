export const heads={double:'Kétsoros · elválasztóval',reverse:'Jobb oldali márkajel',glass:'Áttetsző üveg',island:'Lebegő menüsáv',editorial:'Magazin · középen',stripe:'Kiemelt márkasáv'};
export const feet={directory:'Háromhasábos oldaltérkép',signature:'Nagyméretű márkajel',band:'Kiemelt kapcsolati sáv',frame:'Keretezett kártya',compact:'Tömör névjegy',reverse:'Fordított hasábok'};
export const groups={header:['header','sticky','mobile','mobileSkin','action'],footer:['footer','socialMode']};
const shapes={
 facebook:'M14 22V13H17L18 9H14V7Q14 5 16 5H18V2H15Q10 2 10 7V9H7V13H10V22Z',
 instagram:'M8 3H16Q21 3 21 8V16Q21 21 16 21H8Q3 21 3 16V8Q3 3 8 3ZM16 12A4 4 0 1 1 8 12A4 4 0 0 1 16 12M17.5 6.5h.2',
 linkedin:'M4 10V20M4 4v1M10 10V20M10 14C10 8 20 8 20 14V20',
 youtube:'M6 5H18Q22 5 22 12Q22 19 18 19H6Q2 19 2 12Q2 5 6 5ZM10 9L15 12L10 15Z',
 tiktok:'M15 3V16A5 5 0 1 1 10 11M15 3Q16 9 21 9'
};
export function socialIcon(key){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="'+shapes[key]+'"/></svg>';
}
export function edgeCSS(s,contrast){
 const {header:h,footer:f,mobileSkin:m,action:a,socialMode:t}=s.look||{};
 const ink=s.ink,paper=s.paper,accent=s.accent;
 const light='background:'+paper+';color:'+contrast(paper);
 const dark='background:'+ink+';color:'+contrast(ink);
 const gold='background:'+accent+';color:'+contrast(accent);
 const top={
  double:'header{'+light+'}@media(min-width:781px){header nav.wrap .links{flex-basis:100%;padding-top:14px;border-top:1px solid currentColor}}',
  reverse:'@media(min-width:781px){header nav.wrap{flex-direction:row-reverse}header .brand{border-inline-end:4px solid '+accent+';padding-right:16px}}',
  glass:'header{background:'+ink+'e6;backdrop-filter:blur(16px);border-bottom:1px solid #ffffff50;z-index:6}header nav.wrap{padding-block:16px}',
  island:'header{'+light+';padding:12px 0}header nav.wrap{'+dark+';border-radius:26px;box-shadow:0 6px 16px #0002;padding:12px clamp(14px,3vw,34px)}',
  editorial:'header{'+light+';border-block:3px double currentColor}@media(min-width:781px){header nav.wrap{flex-direction:column;gap:14px}header .brand{font: bold clamp(28px,4vw,48px) Georgia;letter-spacing:-.04em}header .links{justify-content:center}}',
  stripe:'header{'+light+';border-bottom:4px solid '+accent+'}header nav.wrap{padding-block:10px}header .brand{'+dark+';padding:10px 16px;border-radius:4px}'
 };
 const bottom={
  directory:'footer .footMap{display:grid;gap:9px}footer .footMap a{width:fit-content}@media(min-width:781px){footer .wrap.foot{grid-template-columns:1.3fr 1fr 1fr;gap:28px}}',
  signature:'footer .signature{grid-column:1/-1;font:bold clamp(36px,7vw,98px)/1.1 Georgia;letter-spacing:-.045em;border-bottom:1px solid currentColor;padding-bottom:24px}',
  band:'footer{'+gold+'}footer .wrap.foot{padding-block:42px}footer .foot h2{font-size:clamp(28px,4vw,54px)}footer .foot .cta{'+dark+'}',
  frame:'footer{'+light+'}footer .wrap.foot{'+dark+';border-radius:24px;padding:clamp(22px,4vw,60px);box-shadow:0 8px 26px #0002}',
  compact:'footer{'+light+';padding:8px 0;border-top:3px solid '+ink+'}footer .wrap.foot{gap:12px;grid-template-columns:1fr;padding-block:14px}footer .foot>div:first-child{display:flex;align-items:center;gap:8px 20px;flex-wrap:wrap}footer .foot :is(h2,p,.reach){margin:0}footer .endline{padding-top:12px;border-color:currentColor}',
  reverse:'@media(min-width:781px){footer .wrap.foot>div:first-child{grid-column:2;grid-row:1;text-align:right}footer .footSide{grid-column:1;grid-row:1}footer .reach{margin-left:auto}}footer{border-top:6px solid '+accent+'}'
 };
 let css=(Object.hasOwn(top,h)?top[h]:'')+(Object.hasOwn(bottom,f)?bottom[f]:'');
 if(a&&a!=='base')css+='header nav .links a.consult{'+gold+';padding:12px 19px;border-radius:24px;font-weight:bold;text-decoration:none}';
 if(t&&t!=='base')css+='.foot .social a{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px}.foot .social svg{width:20px;height:20px;color:inherit}'+(t==='icons'?'.foot .social a{width:44px;padding:0}.foot .social .platform{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}':'');
 if(m&&m!=='base')css+='@media(max-width:780px){header nav.enhanced .menuButton{'+gold+';border:0;border-radius:'+(m==='pill'?'30px':'9px')+'}header nav.enhanced .links{'+(m==='card'?light+';margin-top:12px;border-radius:14px;padding:12px 18px': 'padding-top:14px')+'}'+(m==='card'?'header nav .links a.consult{'+dark+'}':'')+'}';
 return css;
}
