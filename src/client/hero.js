export const defaults={layout:'graphic',photo:'',alt:'',focus:'center'};
export const maxPhoto=640000;
export function heroData(site){
  const h={...defaults};
  for(const key of Object.keys(h))if(site[key]!==undefined)h[key]=site[key];
  if(!['graphic','split','cover'].includes(h.layout)||!['left','center','right','top','bottom'].includes(h.focus)||
    typeof h.alt!=='string'||h.alt.length>180||/[\0\n\r]/.test(h.alt))
    throw Error('Ellenőrizd a nyitókép beállításait.');
  if(typeof h.photo!=='string'||h.photo.length>maxPhoto||
    (h.photo&&(!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(h.photo)||h.photo.slice(23).length%4!==0)))
    throw Error('Érvénytelen nyitókép. Töltsd fel újra.');
  if(h.layout!=='graphic'&&!h.photo)throw Error('Tölts fel egy nyitóképet, vagy válaszd a grafikus elrendezést.');
  return h;
}

export async function preparePhoto(file,compact=false){
  if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>12*1024*1024)
    throw Error('JPG-, PNG- vagy WebP-képet válassz, legfeljebb 12 MB méretben.');
  const picture=await createImageBitmap(file);
  try{
    const c=document.createElement('canvas');
    const ctx=c.getContext('2d',{alpha:false});
    for(const edge of (compact?[1280,1024,840,720,560,420,320]:[1920,1600,1280,960,720])){
      const scale=Math.min(1,edge/Math.max(picture.width,picture.height));
      c.width=Math.max(1,Math.round(picture.width*scale));c.height=Math.max(1,Math.round(picture.height*scale));
      ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.imageSmoothingQuality='high';
      ctx.drawImage(picture,0,0,c.width,c.height);
      for(const q of [.86,.76,.64]){
        const data=c.toDataURL('image/jpeg',q);
        if(data.length<=(compact?106000:maxPhoto)&&data.startsWith('data:image/jpeg;base64,'))return data;
      }
    }
    throw Error('Próbáld meg kisebb képpel.');
  }finally{picture.close()}
}
