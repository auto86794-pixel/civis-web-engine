// Csak az ügyféloldal ZIP-jébe kerül. Az értesítés címzettjét kizárólag a szerver adja meg.
export function backend(kinds){
return "'use strict';\nconst enabled="+JSON.stringify(kinds)+";\n"+String.raw`
const kinds={message:'Kapcsolatfelvétel',callback:'Visszahíváskérés',meeting:'Időpontkérés'};
const email=v=>typeof v==='string'&&v.length<=200&&/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(v);
const limits=new Map();
function accept(ip){
  const now=Date.now();
  for(const [k,v] of limits)if(v.until<=now)limits.delete(k);
  if(limits.size>2000)return false;
  const item=limits.get(ip)||{until:now+600000,count:0};
  limits.set(ip,item);
  return ++item.count<=6;
}
function future(when){
  if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(when))return false;
  const time=Date.parse(when+'Z');
  if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,16)!==when)return false;
  const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Budapest',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  return [1,2].some(h=>{
    const stamp=time-3600000*h;
    return stamp>Date.now()&&fmt.format(stamp).replace(' ','T')===when;
  });
}
function validate(body){
  if(!body||!enabled.includes(body.kind)||body.website||body.consent!==true)return;
  const field=(k,n,multi=false)=>{
    const v=body[k]??'';
    if(typeof v!=='string'||v.length>n||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v)||(!multi&&/[\n\r]/.test(v)))throw Error();
    return v.trim();
  };
  const kind=body.kind,name=field('name',100),note=field('note',1800,true);
  const from=kind==='callback'?'':field('email',200);
  const phone=kind==='message'?'':field('phone',32);
  const when=kind==='meeting'?field('when',16):'';
  if(!name||(kind!=='callback'&&!email(from))||(kind==='message'&&!note))return;
  if(kind!=='message'&&(!/^\+?[\d ().-]+$/.test(phone)||!/^\d{5,15}$/.test(phone.replace(/\D/g,''))))return;
  if(kind==='meeting'&&!future(when))return;
  const rows=[kinds[kind], 'Név: '+name,from&&'E-mail: '+from,phone&&'Telefon: '+phone,
    when&&'Kért időpont (Budapest, visszaigazolásra vár): '+when.replace('T',' '),
    'Adatkezelési hozzájárulás megadva · '+new Date().toISOString(),note&&'Megjegyzés:\n'+note];
  return {subject:kinds[kind],textContent:rows.filter(Boolean).join('\n'),...(from?{replyTo:{email:from}}:{})};
}
module.exports=async function contact(req,res){
  res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');
  function send(code){res.statusCode=code;res.end(JSON.stringify({ok:code===200}))}
  const {SITE_ORIGIN,BREVO_API_KEY,CONTACT_FROM,CONTACT_TO}=process.env;
  if(req.method!=='POST')return send(405);
  if(!SITE_ORIGIN||!BREVO_API_KEY||!email(CONTACT_FROM)||!email(CONTACT_TO))return send(503);
  if(req.headers.origin!==SITE_ORIGIN)return send(403);
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return send(415);
  if(Number(req.headers['content-length'])>16000)return send(413);
  let message;
  try{
    let raw=req.body;
    if(raw===undefined){
      let bytes=0;const chunks=[];
      for await(const part of req){bytes+=part.length;if(bytes>16000)return send(413);chunks.push(part)}
      raw=Buffer.concat(chunks).toString('utf8');
    }
    if(typeof raw==='string'||Buffer.isBuffer(raw))raw=JSON.parse(String(raw));
    if(Buffer.byteLength(JSON.stringify(raw))>16000)return send(413);
    message=validate(raw);
  }catch{return send(400)}
  if(!message)return send(400);
  const ip=(process.env.VERCEL&&req.headers['x-vercel-forwarded-for'])||req.socket?.remoteAddress||'unknown';
  if(!accept(ip))return send(429);
  try{
    const response=await fetch('https://api.brevo.com/v3/smtp/email',{
      method:'POST',headers:{'api-key':BREVO_API_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({...message,sender:{email:CONTACT_FROM},to:[{email:CONTACT_TO}]}),
      signal:AbortSignal.timeout(10000)
    });
    if(!response.ok||!(await response.json()).messageId)return send(502);
    return send(200);
  }catch{return send(502)}
};
`;
}
export const server=String.raw`
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const contact=require('./api/contact.js');
const types={'/images/nyito.mp4':'video/mp4','/images/nyito.webm':'video/webm','/robots.txt':'text/plain','/sitemap.xml':'application/xml','/favicon.png':'image/png','/megosztas.jpg':'image/jpeg','/':'text/html','/index.html':'text/html','/style.css':'text/css','/site.js':'text/javascript'};
http.createServer(async(req,res)=>{
  const name=req.url.split('?')[0];
  if(name==='/api/contact')return contact(req,res);
  const type=Object.hasOwn(types,name)?types[name]:/^\/[a-z0-9-]+\.html$/.test(name)?'text/html':/^\/images\/(?:[a-z0-9-]+-)?csapat-[1-9]-[1-6]\.jpg$/.test(name)?'image/jpeg':/^\/images\/[a-z0-9-]+-blokk-[1-9]\.jpg$/.test(name)?'image/jpeg':/^\/images\/(nyitokep|nyito-(mobil|[1-3])|blokk-[1-9]|galeria-[1-9])\.jpg$/.test(name)?'image/jpeg':null;
  if(!type||req.method!=='GET'){res.writeHead(404);res.end();return}
  fs.readFile(path.join(__dirname,name==='/'?'index.html':name.slice(1)),(err,data)=>{
    if(err){res.writeHead(404);res.end();return}
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Type',type);res.end(data);
  });
}).listen(Number(process.env.PORT||3000),'127.0.0.1');
`;
export const setup=`Űrlapok üzembe helyezése – Node.js 22+ vagy Vercel

A statikus előnézetben nincs levélküldés. Az export gyökérdomainre készült.
A szerveren, az ügyféloldal saját környezetében add meg a négy változót.
SITE_ORIGIN = az oldal pontos eredete, például https://www.pelda.hu (záró perjel nélkül)
BREVO_API_KEY = Brevo API-kulcs, kizárólag titkos szerverváltozóként
CONTACT_FROM = a Brevóban hitelesített feladó e-mail-címe
CONTACT_TO = az értesítést fogadó ügyfél e-mail-címe

Vercel esetén a teljes mappát külön projektként, statikus oldalként és az api/contact.js függvénnyel telepítsd. A változók megadása után telepítsd újra.
Saját szerveren a node server.cjs parancs indítja a kiszolgálót. HTTPS reverse proxy mögött irányítsd a kéréseket a 127.0.0.1:3000 címre vagy a PORT változóban beállított portra. Nem kell npm install.
Az API-t a /api/contact útvonalon kell elérni az oldallal azonos eredetről. Csak statikus vagy kizárólag PHP-t futtató tárhelyen külön szerveroldali illesztés kell.
A folyamatonkénti alapkorlát 6 kérés / 10 perc / hálózati cím. Proxy mögött ez közös lehet. Nagyobb forgalomnál használj a tárhelyen központi korlátozást.
Az űrlap az üzemeltetőt értesíti, ügyféladatot a weboldal adatbázisba nem ment. A levelezés és a Brevo dolgozza fel a beküldést. Ellenőrizd a tájékoztatót, a hozzájárulás szövegét és a kézbesítést próbaüzenettel. Az időpont külön visszaigazolást igényel.
`;
