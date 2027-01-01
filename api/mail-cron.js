import {timingSafeEqual} from 'node:crypto';
import {drain} from '../server/mail.mjs';
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const key=process.env.CRON_SECRET;
 const auth=Buffer.from(req.headers.authorization||''),expected=Buffer.from('Bearer '+key);
 if(req.method!=='GET'||!key||key.length<32||auth.length!==expected.length||!timingSafeEqual(auth,expected)){
  res.statusCode=401;return res.end();
 }
 res.setHeader('Content-Type','application/json');
 try{res.end(JSON.stringify(await drain()))}
 catch{res.statusCode=503;res.end('{"error":"Feldolgozási hiba"}')}
}
