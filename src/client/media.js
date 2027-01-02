export const limit=3*1024*1024-1024;
export const maxAssets=40;
const invalid=()=>{throw Error('Ellenőrizd a médiatár képeit és hivatkozásait.')};
// Only photo fields participate. Text, links and captions are never interpreted as references.
function mapImages(s,convert){
  const image=x=>({...x,src:convert(x.src)});
  const withImage=b=>b.image?{...b,image:image(b.image)}:b;
  const page=p=>({...p,blocks:p.blocks.map(b=>b.kit?{...b,kit:{...b.kit,items:b.kit.items.map(withImage)}}:withImage(b))});
  const out=page(s);
  if(s.photo)out.photo=convert(s.photo);
  if(s.opening){
    out.opening={...s.opening};
    if(s.opening.mobile)out.opening.mobile=convert(s.opening.mobile);
    if(s.opening.slides)out.opening.slides=s.opening.slides.map(convert);
  }
  if(s.gallery)out.gallery=s.gallery.map(image);
  if(s.subpages)out.subpages=s.subpages.map(page);
  if(s.media)out.media=s.media.map(image);
  return out;
}
export function pack(s){
  if(!s.media||s.pool!==undefined)return s;
  const ids=new Map(),pool=[];
  const out=mapImages(s,src=>{
    if(!ids.has(src)){ids.set(src,'@'+pool.length);pool.push(src)}
    return ids.get(src);
  });
  return pool.length?{...out,pool}:out;
}
export function unpack(s){
  if(s?.pool===undefined)return s;
  if(!Array.isArray(s.pool)||!Array.isArray(s.media)||s.pool.length>1400||s.pool.some(src=>typeof src!=='string'||!src.startsWith('data:image/jpeg;base64,')))invalid();
  let count=0;
  const out=mapImages(s,ref=>{
    if(++count>1400||typeof ref!=='string'||!/^@(0|[1-9][0-9]{0,2})$/.test(ref))invalid();
    return s.pool[Number(ref.slice(1))]||invalid();
  });
  delete out.pool;
  return out;
}
export function mediaData(s){
  if(!Array.isArray(s.media)||s.media.length>maxAssets)invalid();
  const found=new Set();
  return s.media.map(({src,name,alt})=>{
    if(typeof src!=='string'||src.length>640000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(src)||(src.length-23)%4||found.has(src))invalid();
    if(typeof name!=='string'||!name.trim()||name.length>90||typeof alt!=='string'||alt.length>180||/[\0\r\n]/.test(name+alt))invalid();
    found.add(src);
    return {src,name,alt};
  });
}
export function usage(s){
  const saved=pack(s);
  let total=0;
  mapImages(s,src=>{total+=src.length;return src});
  const unique=(saved.pool||[]).reduce((sum,src)=>sum+src.length,0);
  return {bytes:new TextEncoder().encode(JSON.stringify(saved)).length,saved:Math.max(0,total-(saved.pool?unique:total)),images:saved.pool?.length||0};
}
export function catalog(s){
  const list=new Map();
  function add(src,name,alt,pinned=false){
    if(!src)return;
    if(!list.has(src))list.set(src,{src,name,alt:alt||'',uses:0,pinned});
    if(!pinned)list.get(src).uses++;
  }
  for(const item of s.media||[])add(item.src,item.name,item.alt,true);
  add(s.photo,'Nyitókép',s.alt);
  add(s.opening?.mobile,'Mobil nyitókép',s.alt);
  (s.opening?.slides||[]).forEach((src,i)=>add(src,'Nyitókép '+(i+2),s.alt));
  for(const [i,x] of (s.gallery||[]).entries())add(x.src,x.caption||'Galéria '+(i+1),x.alt);
  for(const page of [s,...s.subpages||[]])for(const b of page.blocks)if(b.image)add(b.image.src,b.title||'Blokkkép',b.image.alt);
  for(const page of [s,...s.subpages||[]])for(const b of page.blocks)for(const x of b.kit?.items||[])if(x.image)add(x.image.src,x.name,x.image.alt);
  return [...list.values()];
}
export function cropRect(w,h,ratio,zoom,x,y){
  const width=Math.min(w,h*(ratio||w/h))/zoom,height=width/(ratio||w/h);
  return {left:(w-width)*x,top:(h-height)*y,width,height};
}
