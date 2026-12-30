import {preparePhoto} from './hero.js';
const $=id=>document.getElementById(id);
function el(name,text=''){
  const node=document.createElement(name);
  if(text)node.textContent=text;
  return node;
}
function button(text,action,disabled=false){
  const node=el('button',text);
  node.type='button';node.className='linkBtn';node.onclick=action;node.disabled=disabled;
  return node;
}
export async function uploadImages(files,site,block,progress){
  if(!block&&files.length+site.gallery.length>9)
    throw Error('A galériába még '+(9-site.gallery.length)+' kép fér. Jelölj ki kevesebbet.');
  const result=[];
  for(const file of files){
    progress('Optimalizálás · '+(result.length+1)+' / '+files.length);
    result.push({src:await preparePhoto(file,true),alt:'',caption:''});
  }
  if(block)block.image={...result[0],side:block.image?.side||'auto'};
  else site.gallery.push(...result);
}
function details(image){
  const panel=el('div');panel.className='picFields';
  const thumbnail=el('img');thumbnail.alt='';thumbnail.src=image.src;panel.append(thumbnail);
  for(const [key,title,limit] of [['alt','Képleírás',180],['caption','Képaláírás',120]]){
    const label=el('label',title),input=el('input');
    input.maxLength=limit;input.value=image[key];input.oninput=()=>image[key]=input.value;
    label.append(input);panel.append(label);
  }
  return panel;
}
export function blockTools(box,b,upload,redraw){
  const label=el('label',b.image?'Blokkkép cseréje':'Blokkkép hozzáadása');
  const input=el('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';
  input.onchange=()=>{const files=Array.from(input.files);input.value='';upload(files,b)};
  label.append(input);box.append(label);
  const pick=button('Kép a médiatárból',()=>{});pick.mediaBlock=b;pick.classList.add('chooseBlockPhoto');box.append(pick);
  if(!b.image)return;
  const panel=details(b.image),side=el('label','Kép helye'),select=el('select');
  for(const [value,title] of [['auto','Váltakozó'],['left','Bal oldal'],['right','Jobb oldal']])select.add(new Option(title,value));
  select.value=b.image.side;select.oninput=()=>b.image.side=select.value;
  side.append(select);panel.append(side,button('Kép eltávolítása',()=>{delete b.image;redraw()}));box.append(panel);
}
export function galleryTools(s,redraw){
  const list=$('galleryList');list.replaceChildren();
  $('galleryCount').textContent='· '+s.gallery.length+'/9';
  $('galleryUpload').disabled=s.gallery.length>=9;
  document.querySelector('#galleryPanel input[name=galleryTitle]').required=!!s.gallery.length;
  s.gallery.forEach((image,i)=>{
    const box=el('fieldset');box.append(el('legend',(i+1)+'. kép'),details(image));
    const pick=button('Csere a médiatárból',()=>{});pick.mediaIndex=i;pick.classList.add('changeGalleryPhoto');box.append(pick);
    const shift=j=>{[s.gallery[i],s.gallery[j]]=[s.gallery[j],image];redraw()};
    box.append(button('Fel',()=>shift(i-1),i===0),button('Le',()=>shift(i+1),i===s.gallery.length-1),
      button('Törlés',()=>{if(confirm('Eltávolítod a képet a galériából?')){s.gallery.splice(i,1);redraw()}}));
    list.append(box);
  });
}
