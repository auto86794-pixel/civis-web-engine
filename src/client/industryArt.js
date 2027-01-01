// Fixed vector illustrations. The saved plan contains only an identifier.
const motifs={
 estate:'M44 293h313M77 293V171l83-60 83 60v122M56 185l104-76 104 76M110 293v-72h49v72M185 204h30v35h-30zM214 144V79h85v214M239 99h10v13h-10zM268 99h10v13h-10zM268 141h10v13h-10zM268 183h10v13h-10zM268 225h10v13h-10zM324 293v-82M324 257c-46-1-12-114 0-114s46 113 0 114z',
 finance:'M52 298h302M81 298v-64h40v64M147 298V196h40v102M213 298V163h40v135M279 298V129h40v169M67 184l89-64 61 8 93-72M268 57l42-1-10 42M56 323h196M265 323h54',
 auto:'M47 246h20m62 0h137m61 0h28l-3-39-29-20-62-12-59-44h-81l-52 51-25 12L47 246M83 183l46-39h64l50 36zM159 144v39M168 193h19M146 216h103M48 204h22M319 207h30M41 288h320M67 245a31 31 0 1 0 62 0 31 31 0 1 0-62 0M87 245a11 11 0 1 0 22 0 11 11 0 1 0-22 0M266 245a31 31 0 1 0 62 0 31 31 0 1 0-62 0M286 245a11 11 0 1 0 22 0 11 11 0 1 0-22 0',
 build:'M46 303h308M85 303V122h25v181M85 122l25 45-25 45 25 45-25 46M48 102h277v20H48zM56 102l41-45 140 45M97 57v45M272 122v54c0 12 18 12 18 0M281 186l-42 29h84zM236 215h90v26h-90zM135 303v-88h61v88M196 265h118v38M158 238h16v16h-16z',
 beauty:'M200 301C188 211 81 206 95 114c72 14 114 92 105 187zM200 301c12-90 119-95 105-187-72 14-114 92-105 187zM200 301C104 292 57 252 54 187c38 3 65 19 89 43M200 301c96-9 143-49 146-114-38 3-65 19-89 43M159 147q0-42 41-89 41 47 41 89M200 301v34M99 315q50 15 101 0 51 15 101 0',
 office:'M200 68v228M127 319h146M151 296h98v23H151zM77 123q58-31 123-8 65-23 123 8M102 114l-48 103h96zM54 217c8 53 88 53 96 0M298 114l-48 103h96zM250 217c8 53 88 53 96 0M191 60a9 9 0 1 0 18 0 9 9 0 1 0-18 0',
 health:'M160 65H240V155H330V235H240V325H160V235H70V155H160Z M37 198H123L150 171L185 240L216 126L248 198H364',
 dining:'M95 250A105 102 0 0 1 305 250M60 250H340L310 277H90L60 250M185 149V136Q200 111 215 136V149M122 228Q127 194 157 180M112 300H288M138 119Q119 102 139 77M263 119Q244 102 264 77'
};
export const artKeys=Object.keys(motifs);
export function industryArt(key,style){
 if(!artKeys.includes(key))return '';
 if(style==='A'||style==='B'){
  const arch=style==='B';
  const frame=arch?
   '<path d="M37 360V185a163 163 0 0 1 326 0v175Z" fill="currentColor" fill-opacity=".06"/><path d="M51 360V185a149 149 0 0 1 298 0v175M13 360h374M66 376h268" opacity=".55"/><path d="M200 45l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" fill="currentColor"/>':
   '<rect x="38" y="38" width="324" height="324" rx="98" transform="rotate(-12 200 200)" fill="currentColor" fill-opacity=".08" stroke="none"/><circle cx="200" cy="200" r="151" fill="white" fill-opacity=".67" stroke-opacity=".22"/><circle cx="321" cy="99" r="17" fill="currentColor"/><circle cx="61" cy="289" r="9" fill="currentColor"/><path d="M49 85h34M66 68v34M320 310h30M335 295v30" stroke-width="3"/>';
  return `<svg viewBox="0 0 400 400" fill="none" stroke="currentColor" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${frame}<path transform="${arch?'translate(43 67) scale(.785)':'translate(42 42) scale(.79)'}" d="${motifs[key]}" stroke-width="${arch?3:6}"/></svg>`;
 }
 return `<svg viewBox="0 0 400 400" fill="none" stroke="currentColor" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
 <circle cx="200" cy="200" r="184" opacity=".34"/><circle cx="200" cy="200" r="165" stroke-dasharray="2 9" opacity=".5"/>
 <circle cx="200" cy="200" r="146" stroke="none" fill="currentColor" opacity=".07"/>
 <path d="${motifs[key]}" stroke-width="3.3"/><circle cx="70" cy="70" r="5" fill="currentColor"/><circle cx="330" cy="330" r="5" fill="currentColor"/></svg>`;
}
