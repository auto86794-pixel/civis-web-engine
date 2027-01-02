import {openingEditor,uploadOpening} from './openingEditor.js';
import {edgeEditor} from './edgeEditor.js';
import {designer,designerCSS} from './designer.js';
import {compositionEditor} from './compositionEditor.js';
import {premiumEditor} from './premiumEditor.js';
import {draftSession} from './drafts.js';
import {deliveryDesk} from './deliveryDesk.js';
import {identityEditor} from './identityEditor.js';
import {bindMenu} from './navigation.js';
import {kitDesk,kitEditor} from './kitEditor.js';
import {animateStats} from './kits.js';
import {unpack} from './media.js';
import {mediaDesk,meter} from './mediaDesk.js';
import {historyStack} from './history.js';
import {studio,studioCSS} from './studio.js';
import {formatPanel,orderPanel} from './visual.js';
import {pageEditor} from './pageEditor.js';
import {versionsPanel} from './versions.js';
import {makeAsset,report} from './preflight.js';
import {info} from './publish.js';
import {editInbox} from './inquiries.js';
import {blockLink,moveLinks,destinations} from './links.js';
import {blockTools,galleryTools,uploadImages} from './pictures.js';
import {defaults,preparePhoto} from './hero.js';
import {sample,block,themes,validate} from './site.js';
import {archive,files} from './render.js';
const $=id=>document.getElementById(id);
export function builder(save,notice,hydrate,manage,copied,request,vault){
  const form=$('design'), frame=$('canvas'), picker=$('chooseSite');
  $('quickCancel').onclick=()=>$('quickEdit').close();
  let s,p,seo,url,timer,dirty=false,projects,pages,loading=false;
  let draft,recovery;
  const history=historyStack();
  const showSteps=()=>{$('stepBack').disabled=!history.back;$('stepAhead').disabled=!history.forward};
  function restore(forward){
    if(loading||processing||recovery||!s)return;
    const entry=forward?history.redo():history.undo();
    if(!entry)return;
    clearTimeout(timer);
    s=entry.site;route=entry.route;seo.approved=false;$('approveSite').checked=false;
    inputs();showSteps();dirty=true;draft?.change();preview();
  }
  function shortcut(e){
    if(!(e.ctrlKey||e.metaKey)||e.altKey||!form.isConnected||$('builderPanel').hidden||document.querySelector('dialog[open]')||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
    const key=e.key.toLowerCase();
    if(key!=='z'&&key!=='y')return;
    e.preventDefault();restore(key==='y'||e.shiftKey);
  }
  $('stepBack').onclick=()=>restore(false);
  $('stepAhead').onclick=()=>restore(true);
  const surface=studio(request,()=>redraw(),shortcut);

  const showDraft=(msg,bad=false)=>{
    if(!form.isConnected)return;
    $('draft').textContent=bad?'Nincs mentve':msg;
    $('workError').hidden=!bad;
    $('workError').querySelector('span').textContent=bad?msg:'';
  };
  $('workRetry').onclick=()=>draft?.retry();
  $('workRestore').onclick=()=>{
    if(!recovery||processing)return;
    s={...defaults,...unpack(structuredClone(recovery.plan))};
    recovery=null;route='';dirty=true;seo.approved=false;
    $('workNotice').hidden=true;$('editor').inert=false;
    inputs();history.reset(s);showSteps();preview();draft.restored();
  };
  $('workDrop').onclick=async()=>{
    if(!recovery||processing||!confirm('Végleg elveted ezt a felhővázlatot? A korábbi mentett terv megmarad.'))return;
    processing=true;picker.disabled=true;
    try{
      await draft.drop();
      if(form.isConnected){recovery=null;$('workNotice').hidden=true;$('editor').inert=false;showDraft(p.details?.site?'Mentett terv':'Új terv')}
    }catch(e){notice(e.message,true)}
    finally{processing=false;picker.disabled=false}
  };
  let processing=false,serial=0,route='',resetScroll=false;
  function selectPage(key,edited=false){
    resetScroll=route!==key;route=key;inputs();
    if(edited)change();else{history.navigate(route);preview()}
  }
  deliveryDesk(()=>({p,ready:!recovery&&!processing&&!loading&&!!s&&!dirty}),manage);
  versionsPanel(()=>p,manage,()=>!recovery&&!processing&&!loading&&!!s&&!dirty,(plan,rev)=>{
    route='';s={...defaults,...unpack(structuredClone(plan))};
    seo.approved=false;inputs();preview();change();
    $('draft').textContent='Betöltve · '+s.theme+' / v'+rev+' · mentésre vár';
  },copied);
  $('approveSite').onchange=e=>{seo.approved=e.target.checked;report(s,seo)};
  for(const [key,id,clear] of [['share','shareFile','clearShare'],['favicon','iconFile','clearIcon']]){
    $(id).onchange=async e=>{
      const file=e.target.files[0],target=s;
      e.target.value='';
      if(!file||processing)return;
      const editor=$('editor');
      processing=true;editor.inert=true;picker.disabled=true;
      try{
        const data=await makeAsset(file,key);
        if(s===target&&form.isConnected){s[key]=data;change()}
      }catch(err){alert(err instanceof DOMException?'Nem olvasható kép.':err.message)}
      finally{processing=false;editor.inert=false;picker.disabled=false}
    };
    $(clear).onclick=()=>{delete s[key];change()};
  }
  async function upload(files,block){
    if(processing||!files.length)return;
    const target=s;
    processing=true;
    const editor=$('editor');
    editor.inert=true;picker.disabled=true;
    try{
      await uploadImages(files,target,block,text=>$('draft').textContent=text);
      if(form.isConnected&&s===target){inputs();change()}
    }catch(error){
      if(form.isConnected){
        $('draft').textContent=dirty?'Nem mentett módosítások':'A képek nem változtak';
        alert(error instanceof DOMException?'Nem olvasható kép. Válassz másik fájlt.':error.message);
      }
    }finally{processing=false;editor.inert=false;picker.disabled=false}
  }
  $('galleryUpload').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';upload(files)};
  const redraw=()=>{inputs();change()};
  const layoutDesk=designer(redraw);
  async function addOpening(key,files){
    if(processing||!files.length)return;
    const target=s;processing=true;$('editor').inert=true;picker.disabled=true;
    $('assetMsg43').textContent='Feldolgozás…';
    try{
      await uploadOpening(target,key,files);
      if(form.isConnected&&s===target){redraw();$('assetMsg43').textContent='Hozzáadva. A mentéshez mentsd a tervet.'}
    }catch(err){if(form.isConnected)$('assetMsg43').textContent=err.message}
    finally{processing=false;$('editor').inert=false;picker.disabled=false}
  }
  function showPhoto(){
    compositionEditor($('heroCompose'),s,true);
    const exists=!!s.photo;
    $('photoOptions').hidden=!exists;
    $('altField').hidden=s.layout!=='split';
    if(exists)$('photoThumb').src=s.photo;
    else $('photoThumb').removeAttribute('src');
    $('imageInfo').textContent=exists?
      Math.round(s.photo.length*.75/1024)+' KB · '+(s.layout==='graphic'?'Mentve a tervvel, a ZIP-ben kimarad.':'Optimalizált JPEG'):
      (s.layout==='graphic'?'JPG, PNG, WebP · legfeljebb 12 MB':'Tölts fel képet a grafika helyére.');
  }
  $('heroFile').onchange=async e=>{
    const file=e.target.files[0],target=s;
    e.target.value='';
    if(!file)return;
    processing=true;
    $('imageInfo').textContent='Kép optimalizálása…';
    $('editor').inert=true;picker.disabled=true;
    try{
      const data=await preparePhoto(file);
      if(target!==s||!form.isConnected)return;
      s.photo=data;s.alt='';
      if(s.layout==='graphic')s.layout='split';
      inputs();change();
    }catch(error){
      if(form.isConnected)$('imageInfo').textContent=error instanceof DOMException?'Nem olvasható kép. Válassz másik fájlt.':error.message;
    }finally{processing=false;form.closest('#editor').inert=false;picker.disabled=false}
  };
  $('removePhoto').onclick=()=>{Object.assign(s,defaults);if(s.opening)delete s.opening.variant;inputs();change()};
  const warn=()=>!processing&&!loading&&(!dirty||draft?.safe||confirm('Az utolsó módosítások mentése még nem igazolt. Biztosan kilépsz a szerkesztésből?'));
  function preview(){
    clearTimeout(timer);
    const f=files(s,seo,true,route);
    meter(s);
    if(url)URL.revokeObjectURL(url);
    url=URL.createObjectURL(new Blob([f['style.css'],studioCSS,designerCSS],{type:'text/css'}));
    const scroll=resetScroll?0:frame.contentWindow?.scrollY||0;resetScroll=false;
    const activePage=route?s.subpages?.find(p=>p.slug===route):s;
    frame.onload=()=>{
      frame.inert=false;bindMenu(frame.contentDocument);
      animateStats(frame.contentDocument);
      if(frame.contentDocument)surface.bind(frame.contentDocument,s,activePage);
      frame.contentWindow?.scrollTo({top:scroll,behavior:'instant'});
      layoutDesk.bind(frame.contentDocument);
      frame.contentDocument?.addEventListener('click',e=>{
        const link=e.target.closest('a[data-route]');
        if(link){e.preventDefault();if(!processing&&!loading)selectPage(link.dataset.route)}
      });
    };
    frame.srcdoc=f['index.html'].replace('href="style.css"','href="'+url+'"');
    report(s,seo);
  }
  function change(field=null){
    history.record(s,route,field);showSteps();
    dirty=true;draft?.change();layoutDesk.live();
    if(layoutDesk.inline){meter(s);report(s,seo);return}
    frame.inert=true;$('sectionsOpen').disabled=true;
    clearTimeout(timer);timer=setTimeout(preview,field?.type==='range'?45:160);
  }
  function inputs(){
    pageEditor(s,route,selectPage,redraw,upload,pages.filter(x=>x.project===p.id));
    showPhoto();
    $('centerHero').checked=!!s.heroCenter;
    $('centerHero').oninput=e=>{s.heroCenter=e.target.checked;showPhoto()};
    s.gallery??=[];s.galleryTitle??='Galéria';
    s.galleryMenu??=s.galleryTitle.length>20?'Galéria':s.galleryTitle;
    const url=location.origin+'/foglalas.html?p='+p.id;
    if(s.booking&&s.booking!==url)delete s.booking;
    $('bookPublic').href=url;
    $('bookOn').checked=s.booking===url;
    $('bookOn').oninput=e=>{
      if(e.target.checked)s.booking=url;else delete s.booking;
    };
    editInbox(s,redraw,change);
    destinations(s);
    galleryTools(s,redraw);
    s.media??=[];
    for(const el of form.querySelectorAll('[name]'))el.value=s[el.name]??'';
    $('removeLogo').hidden=!s.logo;
    const list=$('blocks');list.replaceChildren();orderPanel(list,s,redraw);
    s.blocks.forEach((b,i)=>{
      const box=document.createElement('fieldset');
      box.innerHTML='<legend>Blokk '+(i+1)+'</legend><label>Menüpont<input maxlength="40" required></label><label>Cím<input maxlength="120" required></label><label>Szöveg<textarea rows="4" maxlength="2000"></textarea></label>';
      box.querySelectorAll('input,textarea').forEach((el,j)=>{
        const k=['menu','title','body'][j];el.value=b[k];el.oninput=()=>{b[k]=el.value;if(k==='menu')destinations(s)};
      });
      formatPanel(box,s,i,redraw);
      if(b.kit)kitEditor(box,b,redraw,upload);
      else{blockLink(box,b);blockTools(box,b,upload,redraw)}
      for(const [text,step] of [['Fel',-1],['Le',1],['Törlés',0]]){
        const btn=document.createElement('button');btn.type='button';btn.className='linkBtn';btn.textContent=text;
        btn.disabled=step? !s.blocks[i+step]:s.blocks.length===1;
        btn.onclick=()=>{
          const previous=[...s.blocks];
          if(step)[s.blocks[i],s.blocks[i+step]]=[s.blocks[i+step],b];
          else if(confirm('Törlöd ezt a blokkot?'))s.blocks.splice(i,1);
          moveLinks(s,previous);inputs();change();
        };box.append(btn);
      }
      list.append(box);
    });
    $('addBlock').disabled=s.blocks.length>=9;
    premiumEditor(s,redraw);
    $('optionsHeader').replaceChildren();$('optionsFooter').replaceChildren();
    identityEditor(s,projects,p.id,redraw);
    edgeEditor(s,projects,p.id,redraw);
    $('assetMsg43').textContent='';openingEditor(s,projects,p.id,redraw,addOpening);
    kitDesk(s,route,redraw);
    mediaDesk(s,redraw,change,vault);
    layoutDesk.update(s,route);
  }
  async function open(id){
    document.addEventListener('keydown',shortcut);
    frame.inert=true;$('sectionsOpen').disabled=true;
    draft?.close();recovery=null;$('workNotice').hidden=true;$('workError').hidden=true;$('editor').inert=false;
    route='';p=projects.find(x=>x.id===id)||projects[0];picker.value=p.id;
    $('bookDesk').href='/foglalas.html?p='+p.id+'&view=admin';
    seo={...pages.find(x=>x.project===p.id&&x.path==='/'),domain:p.domain,approved:false};
    clearTimeout(timer);
    const seq=++serial;
    dirty=false;s=null;
    frame.removeAttribute('srcdoc');
    if(p.hasPhoto&&!p.details.site.blocks){
      $('editor').hidden=true;$('draft').textContent='Terv betöltése…';
      try{await hydrate(p)}
      catch(err){if(seq===serial&&form.isConnected){notice(err.message,true);$('draft').textContent='Frissítsd az adatokat.'}return}
      if(seq!==serial||!form.isConnected)return;
    }
    draft=draftSession(p,request,()=>s,showDraft);
    if(p.hasDraft){
      $('editor').hidden=true;$('draft').textContent='Vázlat keresése…';
      try{
        const found=await draft.read();
        if(seq!==serial||!form.isConnected)return;
        recovery=found;
      }catch(e){if(seq===serial&&form.isConnected){notice(e.message,true);$('draft').textContent='Frissítsd az adatokat.'}return}
    }
    $('editor').hidden=false;
    s={...defaults,...unpack(structuredClone(p.details?.site||sample()))};
    dirty=false;$('draft').textContent=p.details?.site?'Mentett terv':'Új terv';
    inputs();history.reset(s);showSteps();preview();
    if(recovery){
      $('editor').inert=true;$('workNotice').hidden=false;
      $('workTime').textContent=new Date(recovery.savedAt).toLocaleString('hu-HU')+' · '+recovery.plan.brand;
      showDraft('A mentett terv látható. Válassz a vázlat lehetőségei közül.');
    }
  }
  picker.onchange=()=>{if(warn())open(picker.value);else picker.value=p.id};
  form.oninput=e=>{
    if(e.target.closest('#lookLibrary,.preset42,#presets43')||e.target.type==='file'||['approveSite','pageChoice'].includes(e.target.id))return;
    const k=e.target.name;
    if(k==='theme'){s.theme=e.target.value;Object.assign(s,themes[s.theme]);inputs()}
    else if(k)s[k]=e.target.value;
    if(['ink','accent','paper'].includes(k))for(const b of $('paletteGrid').children)b.setAttribute('aria-pressed','false');
    if(k==='font'){s.look.pair='base';$('look-pair').value='base'}
    if(k==='focus'){if(s.visual){delete s.visual.x;delete s.visual.y}showPhoto()}
    if(k==='layout'){if(s.opening)delete s.opening.variant;$('opening-variant').value='base';$('centerHero').checked=false;s.heroCenter=false;$('centerHero').checked=false;showPhoto()}
    change(e.target.matches('textarea,input:not([type=checkbox])')?e.target:null);
  };
  $('demo').onclick=()=>{
    if(!confirm('A PénzRadar minta lecseréli az aktuális tervet a szerkesztőben. Folytatod?'))return;
    route='';s=sample(true);inputs();change();
  };
  $('addBlock').onclick=()=>{if(s.blocks.length<9){s.blocks.push(block());inputs();change();$('blocks').lastChild.querySelector('input').focus()}};
  $('removeLogo').onclick=()=>{s.logo='';inputs();change()};
  $('logoFile').onchange=async e=>{
    const file=e.target.files[0],target=s;e.target.value='';
    if(!file)return;
    try{
      if(file.size>4000000)throw Error();
      const img=await createImageBitmap(file);
      const canvas=document.createElement('canvas'),scale=Math.min(1,180/img.width,120/img.height);
      canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close();
      if(s===target){s.logo=canvas.toDataURL();inputs();change()}
    }catch{alert('Válassz legfeljebb 4 MB-os PNG-, JPG- vagy WebP-képet.')}
  };
  $('viewMode').onchange=e=>{
    frame.className=e.target.value;
    for(const root of form.querySelectorAll('.composition>div'))root.refreshTune?.();
  };
  const stage=$('stage');
  function wide(yes){
    stage.classList.toggle('wide',yes);
    $('expand').textContent=yes?'Kilépés':'Teljes képernyő';
    $('expand').setAttribute('aria-pressed',String(yes));
  }
  $('expand').onclick=async()=>{
    if(document.fullscreenElement===stage){await document.exitFullscreen();return}
    if(stage.classList.contains('wide')){wide(false);return}
    wide(true);
    try{await stage.requestFullscreen?.()}catch{/* A böngészőablak méretét használjuk. */}
  };
  stage.onfullscreenchange=()=>wide(document.fullscreenElement===stage);
  stage.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.fullscreenElement&&!stage.querySelector('dialog[open]'))wide(false)});
  
  form.addEventListener('invalid',e=>{layoutDesk.invalid();if(document.fullscreenElement===stage)document.exitFullscreen();wide(false);if(e.target.closest('#homeFields')){$('homeFields').hidden=false;route='';$('pageChoice').value='';$('pageFields').replaceChildren()}for(let d=e.target.closest('details');d;d=d.parentElement?.closest('details'))d.open=true},true);
  form.onsubmit=e=>{
    e.preventDefault();
    try{
      if(recovery)throw Error('Előbb folytasd vagy vesd el a vázlatot.');
      if(processing||!s)throw Error('Várd meg a kép betöltését.');
      const site=validate(s);
      if(e.submitter?.id==='downloadSite'){
        const {live,base}=info(site,seo);
        if(live&&!confirm('Indexelhető ügyféloldal készül ehhez a címhez: '+base+' Folytatod?'))return;
        const link=document.createElement('a');
        link.href=URL.createObjectURL(new Blob([archive(site,seo)],{type:'application/zip'}));
        link.download='weboldal-'+s.theme+(live?'-nyilvanos':'-tervezet')+'.zip';
        seo.approved=false;report(s,seo);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000);
      }else if(!loading)save({id:p.id,revision:p.revision,site},draft);
    }catch(err){alert(err.message)}
  };
  return {warn,lock(v){loading=v;$('editor').inert=v;picker.disabled=v},
    render(state,id){
      projects=state.projects;pages=state.pages;
      picker.replaceChildren(...projects.map(x=>new Option(x.name+' · '+x.domain,x.id)));
      open(id);
    },get id(){return p?.id},get dirty(){return dirty},get unsafe(){return dirty&&!draft?.safe},discard(){document.removeEventListener('keydown',shortcut);wide(false);draft?.close();serial++;dirty=false;clearTimeout(timer);if(url)URL.revokeObjectURL(url);frame.removeAttribute('srcdoc')}};
}
