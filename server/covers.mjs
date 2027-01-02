import {db} from './database.mjs';
import {Problem,uuid,revision} from './records.mjs';
// Return only the visible saved opening picture. A packed plan keeps its JPEG in pool.
export function coverSource(site){
 if(!site||!['split','cover'].includes(site.layout))return '';
 let src=site.photo;
 if(typeof src==='string'&&/^@\d{1,3}$/.test(src))src=site.pool?.[Number(src.slice(1))];
 return typeof src==='string'&&src.length<=640000&&src.startsWith('data:image/jpeg;base64,/9j/')?src:'';
}
export async function covers(input){
 if(!Array.isArray(input?.projects)||!input.projects.length||input.projects.length>3)throw new Problem(400,'Legfeljebb három borítókép kérhető.');
 const args=input.projects.flatMap(p=>[uuid(p?.id),revision(p?.revision)]);
 const filters=input.projects.map((_,i)=>'(id=$'+(2*i+1)+' AND revision=$'+(2*i+2)+')');
 const {rows}=await db().query(`SELECT id,details->'site'->>'layout' AS layout,details->'site'->>'photo' AS photo,
 CASE WHEN details->'site'->>'photo' ~ '^@[0-9]{1,3}$' THEN details->'site'->'pool'->>((substr(details->'site'->>'photo',2))::int) END AS pooled
 FROM cwe.projects WHERE NOT details ? 'archivedAt' AND (${filters.join(' OR ')})`,args);
 return rows.map(({id,layout,photo,pooled})=>({id,src:coverSource({layout,photo:pooled||photo})}));
}
