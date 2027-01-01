const photos={
 finance:['Pár a laptop előtt, közös pénzügyi tervezés közben','Apa és kislánya az aprópénzes üveggel','Család a vitorláskikötőben','Idősebb pár kerékpárral a tóparton'],
 estate:['Pár a városra néző erkélyen','Napfényes nappali natúr bútorokkal','Fákkal szegélyezett társasház','Lakáskulcsok egy faházmodell mellett'],
 auto:['Pár autót választ a bemutatóterem előtt','Bőrülés és kormánykerék','Autókulcs átadása','Ezüstszínű autó vidéki úton'],
 office:['Ügyvédi konzultáció az irodában','Rézmérleg a könyvespolc előtt','Töltőtoll az íróasztalon','Világos tárgyaló városi kilátással'],
 health:['Orvosi vizsgálat a rendelőben','A rendelő világos recepciója','Fonendoszkóp az asztalon','Egészségügyi munkatárs a rendelőben'],
 beauty:['Sminkelés a szalonban','Púderrózsaszín manikűr','Sminkecsetek és pirosító','A szalon tükörvilágítású sminkasztalai'],
 build:['Két szakember tervrajzot egyeztet az építkezésen','Fa tetőszerkezet','Modern családi ház kerttel','Tervrajz mérőszalaggal és anyagmintákkal'],
 dining:['Baráti vacsora a kerthelyiségben','Sült csirke rozmaringos burgonyával','Almatorta és kávé','Virágos terasz terített asztalokkal']
};
export function photoSet(key){
 if(!Object.hasOwn(photos,key))throw Error('Ismeretlen képsorozat.');
 return photos[key].map((alt,i)=>({src:'/sablonkepek/'+key+'-'+i+'.jpg',alt,caption:''}));
}
export function illustrated(site,layout,index,set=photoSet(site.industry)){
 if(layout==='graphic')return site;
 const premium=layout==='cover'?{...site.premium,gradient:'off'}:site.premium;
 return {...site,premium,layout,photo:set[index].src,alt:set[index].alt,focus:'center',
  galleryTitle:'Galéria',gallery:set.filter((_,i)=>i!==index)};
}
