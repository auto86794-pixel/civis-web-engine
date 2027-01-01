// Plan data is JSON. Keep immutable strings (notably photos) shared between snapshots.
function clone(value){
 if(Array.isArray(value))return value.map(clone);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,clone(v)]));
 return value;
}
export function historyStack(limit=30){
 let items=[],pos=-1,previous=null,at=0;
 function step(dir){
  if(!items[pos+dir])return;
  previous=null;
  pos+=dir;return clone(items[pos]);
 }
 return {
  reset(site,route=''){items=[{site:clone(site),route}];pos=0;previous=null},
  record(site,route,field=null,time=Date.now()){
   const merge=field&&field===previous&&time-at<850&&pos>0&&pos===items.length-1;
   items.splice(pos+(merge?0:1),Infinity,{site:clone(site),route});
   if(items.length>limit+1)items.shift();
   pos=items.length-1;at=time;previous=field;
  },
  navigate(route){if(items[pos])items[pos].route=route;previous=null},
  get back(){return pos>0},get forward(){return pos>=0&&pos<items.length-1},
  undo:()=>step(-1),redo:()=>step(1)
 };
}
