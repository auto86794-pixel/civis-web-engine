// Production build kipróbálása a Vercellel egyező fejlécekkel és az éles API kódjával.
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import engine from '../api/engine.js';
const dist=fileURLToPath(new URL('../dist/',import.meta.url));
const config=JSON.parse(await readFile(new URL('../vercel.json',import.meta.url),'utf8'));
const allowed=new Set((await readdir(dist,{recursive:true})).map(file=>file.replaceAll('\\','/')));
const types={'.jpg':'image/jpeg','.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2'};
const port=Number(process.env.PORT||4321);
createServer(async(req,res)=>{
  try {
    const path=new URL(req.url,'http://127.0.0.1').pathname;
    for(const entry of config.headers)if(entry.source==='/(.*)'||path===entry.source)
      for(const {key,value} of entry.headers)res.setHeader(key,value);
    if(path==='/api/engine')return await engine(req,res);
    const file=path==='/'?'index.html':path.slice(1);
    const mime=types[extname(file)];
    if(!['GET','HEAD'].includes(req.method)||!allowed.has(file)||!mime) {res.writeHead(404);res.end();return;}
    res.setHeader('Content-Type',mime);
    res.end(await readFile(join(dist,file)));
  } catch {res.statusCode=500;res.end();}
}).listen(port,'127.0.0.1',()=>console.log('Cívis Web Engine · http://127.0.0.1:'+port));
