import {sample,validate} from './site.js';
import {preset} from './kits.js';
import {blank} from './inquiries.js';
import {defaults,snapshot} from './identity.js';

export const sectors=[
 {key:'estate',name:'Ingatlanközvetítő',brand:'Ligetsor Ingatlan',theme:'B',colors:['#0d4035','#e7c181','#faf6ed'],pair:'editorial',
 title:'Mi lesz a következő otthonod?',intro:'Debrecenben és környékén segítünk eladni a jelenlegi lakásod vagy megtalálni azt, amelyikben már a következő éveidet tervezed.',
 cta:'Egyeztetek az ingatlanomról',about:'A környéket is megmutatjuk',story:'Egy lakás megtekintésénél az alaprajz mellett azt is megnézzük, mennyi idő eljutni a munkahelyedre, hol lehet parkolni, és milyen a környék este.',
 services:[
 ['eladas','Ingatlaneladás','Átbeszéljük az irányárat, a bemutatást és a költözés időzítését.','A helyszíni bejárás után külön listára kerülnek a fotózás előtti teendők és a vevőktől várható kérdések. A megtekintéseket a napirendedhez igazítjuk.'],
 ['kereses','Otthonkeresés','A keresést a napi útvonalaidhoz és a valódi helyigényedhez igazítjuk.','Válassz három nélkülözhetetlen szempontot. A bejárások után ugyanazon a lapon értékeljük a tárolást, a tájolást és a szobák használhatóságát.'],
 ['arazas','Piaci összehasonlítás','Hasonló elhelyezkedésű és állapotú ingatlanokat vetünk össze.','A hirdetési árakat külön kezeljük az ismert eladási áraktól. Megmutatjuk, melyik összehasonlítást befolyásolja a terasz, a parkoló vagy a felújítás.']],
 guide:['lakasfotozas','Felkészülés a lakásfotózásra','Egy világos fotósorozat segít elképzelni a szobák kapcsolatát.','A bejárattól indulj','Járd végig a lakást a bejárattól az ablakokig. Pakold el a személyes iratokat és a családi képeket, majd ellenőrizd a tükrökben látható részleteket is.','Figyeld a természetes fényt','Nézd meg délelőtt és délután is a nappalit. A fotóssal olyan időpontot keress, amikor a fő helyiségekben egyenletes a fény.'],
 ask:'Mit írjak az első üzenetbe?',reply:'A városrészt, az alapterületet és azt, hogy eladnál vagy vásárolnál. Pontos címre elsőre nincs szükség.'},
 {key:'finance',name:'Pénzügyi tanácsadó',brand:'PénzRadar',theme:'B',colors:['#112f50','#f3d9a6','#faf7ef'],pair:'classic',
 title:'Mire szeretnél több pénzt félretenni?',intro:'Egy otthon, egy családi utazás vagy több mozgástér a hónap végén. A beszélgetést azzal kezdjük, ami neked fontos.',
 cta:'Beszéljünk a céljaimról',about:'A családod ritmusához igazodunk',story:'A havi összesítés mellett helyet kapnak az évszakokhoz kötött kiadások, a gyerekek programjai és a költözéshez hasonló nagyobb változások is.',
 services:[
 ['havi-terv','Családi költségvetés','Egy helyen látod a rendszeres és a változó kiadások kategóriáit.','Közösen kialakítunk egy egyszerű havi áttekintőt. Te választod ki, mely kategóriákat szeretnéd külön követni.'],
 ['celok','Megtakarítási célok','Időrendi sorrendbe tesszük a rövid és hosszabb távú terveidet.','Minden célhoz felírjuk a tervezett dátumot, az eddigi eredményt és a következő egyeztetés témáját.'],
 ['eves-attekintes','Éves áttekintés','Összegyűjtjük a ritkábban jelentkező családi kiadásokat.','A tanévkezdés, a családi ünnepek és az éves előfizetések külön soron jelenhetnek meg a naptáradban.']],
 guide:['csaladi-naptar','Mi kerüljön a családi kiadási naptárba?','Az évente egyszer érkező tételekre könnyű csak az utolsó héten emlékezni.','Idézd fel az előző évet','A családi naptárban keresd meg a táborokat, az utazásokat és az iskolai eseményeket. Jelöld, melyik ismétlődhet meg.','Legyen hely az új terveknek','A következő beszélgetésre hozz egy olyan célt is, amelynek még nincs pontos időpontja.'],
 ask:'Kell bankszámlakivonat az első egyeztetéshez?',reply:'Elég röviden leírnod a célodat. Ne küldj számlaadatot, belépési kódot vagy bizalmas dokumentumot.'},
 {key:'auto',name:'Autókereskedés',brand:'Ívmű Autó',theme:'A',colors:['#222933','#b8c5d1','#f0f3f6'],pair:'modern',
 title:'Milyen autó illik a hétköznapjaidhoz?',intro:'Városi utak, családi hétvégék vagy hosszú ingázás? A használati szokásaidból indulunk ki, amikor összeállítjuk a megtekintésre érdemes autók listáját.',
 cta:'Próbaútról érdeklődöm',about:'Az első kérdésünk az útvonalad',story:'Beszéljünk arról, hová jársz naponta, hányan utaztok együtt, és mit viszel rendszeresen a csomagtartóban. Ezekből indulunk ki az autók összehasonlításakor.',
 services:[
 ['kinalat','Autókínálat','Elmondjuk, mely elérhető autók felelhetnek meg az elképzelésednek.','Kérj listát a kiszemelt karosszériatípusból. Az egyeztetésen sorra vesszük a felszereltséget, a futást és a rendelkezésre álló dokumentumokat.'],
 ['probaut','Próbaút','Időpontot keresünk a kiválasztott autó megtekintéséhez.','Jelezd, milyen útvonalon használod legtöbbször az autót. A találkozó előtt megerősítjük a modell elérhetőségét és a próbaút feltételeit.'],
 ['beszamitas','Beszámítás','A jelenlegi autód adatai alapján egyeztetünk a szemléről.','Első lépésként a típusra, az évjáratra és a futásteljesítményre van szükségünk. A személyes megtekintésre külön időpontot beszélünk meg.']],
 guide:['probaut-lista','Mit vigyél magaddal az autó megtekintésére?','Néhány mindennapi tárgy sokat elárul egy autó használhatóságáról.','Próbáld ki a csomagteret','Ha rendszeresen szállítasz babakocsit vagy sportfelszerelést, egyeztess arról, hogy kipróbálhatod-e a bepakolást.','Jegyezd fel a benyomásaidat','Több autó után összemosódhatnak a részletek. Írd fel külön a beszállás, a kilátás és az üléshelyzet tapasztalatait.'],
 ask:'Hogyan foglalhatok próbaidőpontot?',reply:'Írd meg a modellt és két lehetséges időpontot. A foglalás a visszaigazolással válik véglegessé.'},
 {key:'build',name:'Építőipar',brand:'Metszet Építő',theme:'A',colors:['#242d32','#f48d39','#fff6eb'],pair:'clean',
 title:'Átlátható ütemezés az első bontástól az átadásig',intro:'Lakásfelújítást vagy új építést tervezel? A helyszín és a tervek alapján együtt határozzuk meg a munkák sorrendjét.',
 cta:'Helyszíni felmérést kérek',about:'Egy kapcsolattartó a helyszínen',story:'A munka elején rögzítjük, ki fogadja a helyszíni kérdéseket, mikor nézzük át az elkészült részeket és hogyan egyeztetünk a változásokról.',
 services:[
 ['felmeres','Helyszíni felmérés','Bejárjuk a munkaterületet és rögzítjük a feladatokat.','Átnézzük a rendelkezésre álló terveket, a megközelítést és az anyagok tárolási lehetőségeit. A nyitott kérdéseket külön listában adjuk át.'],
 ['felujitas','Lakásfelújítás','Helyiségenként egyeztetjük a burkolatokat és a kívánt változásokat.','Az ajánlatban elkülönítjük az egyes munkarészeket. A kiválasztott anyagok és a helyszíni adottságok alapján pontosítjuk az ütemezést.'],
 ['kivitelezes','Kivitelezés','Összehangoljuk a szakágak munkáját és a helyszíni egyeztetéseket.','A kivitelezés előtt áttekintjük a mérföldköveket. Az átadáskor közösen végigjárjuk a helyszínt és rögzítjük az észrevételeket.']],
 guide:['ajanlatkeres','Hogyan írj összehasonlítható ajánlatkérést?','A pontos feladatlista megkönnyíti az ajánlatok áttekintését.','Haladj helyiségenként','Írd le, mi marad a helyén, mit cserélnél le, és melyik anyagot választottad már ki.','Tüntesd fel a körülményeket','Az emelet, a lift, a parkolás és a tervezett költözés időpontja is befolyásolhatja a szervezést.'],
 ask:'Mi kell az első felméréshez?',reply:'A település, a hozzávetőleges alapterület és a tervezett munkák rövid leírása elegendő az egyeztetéshez.'},
 {key:'beauty',name:'Szépségszalon',brand:'Szirom Szalon',theme:'A',colors:['#643d48','#eab5bc','#fff5eb'],pair:'editorial',
 title:'Egy kis idő, ami csak a tiéd',intro:'Természetes nappali smink, alkalmi megjelenés vagy egy új árnyalat a körmödön. Hozd el a kedvenc ötletedet, és együtt megtervezzük a részleteket.',
 cta:'Időpontot szeretnék',about:'A kedvenc árnyalataiddal kezdjük',story:'Mutass egy színt vagy egy hangulatot, ami tetszik. A találkozón egyeztetjük, milyen alkalomra készülsz és mennyi időt szánsz a készülődésre.',
 services:[
 ['smink','Alkalmi smink','Az öltözéked és az alkalom hangulatához választunk színeket.','A találkozón megmutathatod a ruhád árnyalatát és az inspirációként elmentett képeket. Közösen döntünk a hangsúlyokról.'],
 ['manikur','Manikűr','Letisztult egyszínű vagy finom mintás megjelenést tervezünk.','Egyeztessük a kívánt formát, hosszt és színt. Ha különleges mintát szeretnél, jelezd már időpontkéréskor.'],
 ['eskuvo','Esküvői próba','Előre kipróbáljuk a nagy napra elképzelt megjelenést.','A próba során több árnyalatot is összevetünk. A végleges választásról feljegyzést készítünk az esküvő napjára.']],
 guide:['inspiracio','Hogyan válogass inspirációs képeket?','Elég néhány fotó, ha pontosan tudod, mi tetszik rajtuk.','Válaszd ki a részletet','Az egyik képen a színeket, a másikon a finom vonalakat szereted? Írd a fotók mellé, melyik részlet fogott meg.','Gondolj az alkalomra','Vedd figyelembe az esemény időpontját, a helyszínt és a ruhád színét is.'],
 ask:'Mikor biztos az időpontom?',reply:'Az időpontot személyesen visszaigazoljuk. Kérjük, írd meg, melyik szolgáltatást választottad és mely napok alkalmasak.'},
 {key:'office',name:'Ügyvédi és könyvelőiroda',brand:'Fólió Iroda',theme:'B',colors:['#521c31','#eed3a5','#fff9ec'],pair:'classic',
 title:'Kihez fordulj a vállalkozásod kérdéseivel?',intro:'Válaszd ki, hogy jogi vagy könyvelési egyeztetésre van szükséged. Az első kapcsolatfelvételhez elég a téma rövid megnevezése.',
 cta:'Egyeztetést kérek',about:'Külön kapcsolattartás szakterületenként',story:'A megkeresés témája alapján egyeztetjük, melyik szakemberrel érdemes beszélned. A megbízás kereteit az érintett szolgáltatóval külön tisztázhatod.',
 services:[
 ['jogi-konzultacio','Ügyvédi konzultáció','Időpontot egyeztethetsz szerződésekkel vagy vállalkozási ügyekkel kapcsolatban.','Az első üzenetben a témakört és a kért időpontot add meg. A dokumentumok átadásának módjáról az ügyvéddel egyeztess.'],
 ['konyveles','Könyvelés','Megbeszéljük a vállalkozásod működését és az iratátadás menetét.','Az egyeztetésen áttekintjük a bizonylatok mennyiségét, a használt rendszereket és a kapcsolattartási igényeidet.'],
 ['ceges-kapcsolat','Céges kapcsolattartás','Kijelöljük az egyeztetések résztvevőit és a következő lépéseket.','Az első találkozó végén közösen rögzítjük, kihez milyen kérdéssel fordulhatsz, és mikor esedékes a következő megbeszélés.']],
 guide:['elso-talalkozo','Felkészülés az első irodai egyeztetésre','Egy rövid kérdéslista segít, hogy a legfontosabb témára jusson idő.','Rögzítsd a célt','Fogalmazd meg egy mondatban, hogy a beszélgetés végére milyen kérdésre keresel választ.','Egyeztess a dokumentumokról','Előre kérdezd meg, szükség lesz-e iratokra, és milyen csatornán adhatod át azokat.'],
 ask:'Csatolhatok iratot az első üzenethez?',reply:'Elsőre csak a témát és a visszahíváshoz szükséges elérhetőséget add meg. Bizalmas iratot ne küldj az általános címre.'},
 {key:'health',name:'Egészségügyi szolgáltató',brand:'Liget Rendelő',theme:'A',colors:['#124349','#116d68','#ecf8f6'],pair:'clean',
 title:'Mikor lenne jó eljönnöd hozzánk?',intro:'Ismerd meg a rendeléseket és válaszd ki, mikor kereshetünk az időpont egyeztetéséhez.',
 cta:'Időpontot egyeztetek',about:'Az első telefonhívástól a recepción át',story:'A recepción segítünk eligazodni az épületben. Ha kísérővel érkezel, vagy akadálymentes bejáratot keresel, ezt előre is egyeztethetjük.',
 services:[
 ['rendelesek','Rendelések','Tájékozódj a rendelési időkről és az elérhető helyszínekről.','A recepción egyeztetjük a választott rendelés helyszínét, az időpontot és a várható időtartamot.'],
 ['elso-alkalom','Első látogatás','Az érkezés előtt jelezzük, hol tudsz bejelentkezni.','Egyeztetéskor kérdezz rá a belépés módjára és arra, mennyivel korábban érkezz a regisztrációhoz.'],
 ['uj-idopont','Időpont módosítása','Ha közbejött valami, segítünk új időpontot találni.','Kérj visszahívást a recepción. A módosítást kollégánk külön erősíti meg.']],
 guide:['erkezes','Útmutató az első látogatáshoz','Az időpont mellett a pontos helyszínt is érdemes feljegyezni.','Tervezd meg az utat','Nézd meg, melyik bejárat esik közel a rendeléshez és hol tudsz parkolni.','Mentsd el az elérhetőséget','Ha késel, hívd fel a recepciót, hogy egyeztetni tudjatok az érkezésről.'],
 ask:'Mit írjak a visszahíváskérésbe?',reply:'A nevedet, telefonszámodat és a megfelelő napszakot add meg. Egészségügyi adatot vagy leletet ne küldj ezen a felületen.'},
 {key:'dining',name:'Étterem és vendéglátás',brand:'Kert és Asztal',theme:'B',colors:['#283e2e','#eed39c','#faf5e8'],pair:'editorial',
 title:'Ma este ki ül melléd?',intro:'Lassú ebéd a kertben, vacsora kettesben vagy hosszú családi asztal. Mondd el, hányan érkeztek, és keresünk nektek helyet.',
 cta:'Asztalt szeretnék',about:'A kerttől a közös asztalig',story:'A heti ajánlatot a piacon kezdjük összeállítani. A szezon zöldségei, a friss kenyér és az asztal közepére érkező közös fogások adják az est ritmusát.',
 services:[
 ['etlap','Étlap','Az évszak ízei néhány gondosan összeállított fogásban.','Kóstold meg a sült zellerkrémlevest, a kakukkfüves csirkét vagy a körtés tarte-ot. Az aznapi ajánlatról érdeklődj a csapatnál.'],
 ['asztal','Asztalfoglalás','Jelezd az időpontot, a létszámot és hogy a kertben vagy bent ülnétek.','Kollégánk egyezteti a szabad asztalokat. A foglalás a visszaigazolással válik véglegessé.'],
 ['alkalmak','Családi események','Közös menüt állítunk össze a társaság számára.','Írd meg az alkalmat, a tervezett dátumot és a vendégek számát. A terítékről és a menüről személyesen egyeztetünk.']],
 guide:['kozos-vacsora','Hogyan szervezz közös vacsorát?','Néhány előre egyeztetett részlet sokat segít a házigazdának.','Kezdd a vendéglistával','Írd össze a biztos résztvevőket és jelezd, hány fő visszajelzésére vársz még.','Válassz asztalt','Gondold át, hogy egy hosszú asztal vagy több kisebb asztal illik a társasághoz.'],
 ask:'Hogyan kérjek asztalt?',reply:'Írd meg a dátumot, a tervezett érkezést és a létszámot. A foglalást külön visszaigazoljuk.'}
];
function section(kind,menu,title,body,items,button=''){
 const b=preset(kind);
 Object.assign(b,{menu,title,body});
 b.kit.items=items.map(([name,text,value=''])=>({name,text,value}));
 b.kit.button=button;
 return b;
}
export function industrySite(key,brand,email=''){
 const d=sectors.find(x=>x.key===key);
 if(!d)throw Error('Ismeretlen iparág.');
 brand=brand?.trim()||d.brand;
 const [ink,accent,paper]=d.colors;
 const s={...sample(),theme:d.theme,ink,accent,paper,brand,email:email.trim(),font:d.theme==='B'?'serif':'sans',industry:key,
  label:d.name,title:d.title,intro:d.intro,button:d.cta,buttonUrl:'#contact',message:d.reply,
  look:{...defaults(),pair:d.pair,sticky:true,radius:key==='beauty'?'round':key==='build'?'square':'soft',
   button:key==='beauty'?'pill':key==='build'?'solid':key==='office'?'outline':'base',
   shadow:d.theme==='A'?'soft':'none',header:key==='beauty'?'light':'base',footer:key==='beauty'?'center':'base'},
  inbox:{...blank(),faq:[{q:d.ask,a:d.reply}]}};
 const services=section('services','Szolgáltatások','Miben segíthetünk?','A részleteket a Szolgáltatások menüben találod.',d.services.map(([,title,text],i)=>[title,text,['search','plan','check'][i]]));
 const steps=section('steps','Első lépések','Hogyan indul a közös munka?',d.ask,[
  ['Kapcsolatfelvétel',d.reply],['Egyeztetés','Átbeszéljük a kérdéseidet, az időzítést és a lehetséges megoldásokat.'],['Következő lépés','Rögzítjük, miben állapodtunk meg, és mikor jelentkezünk újra.']]);
 const [slug,title,intro,a,b,c,e]=d.guide;
 s.blocks=[services,{menu:'Bemutatkozás',title:d.about,body:d.story,cta:'Rólunk',url:'rolunk.html'},
 {menu:'Olvasnivaló',title,body:intro,cta:'Elolvasom',url:slug+'.html'},steps];
 const block=(title,body)=>({title,body,menu:'1'});
 const page=(slug,menu,title,intro,blocks,parent='',kind='page')=>({slug,menu,title,intro,blocks,parent,kind,seoTitle:title+' | '+brand,description:intro,indexable:false});
 s.subpages=[
  page('szolgaltatasok','Szolgáltatások',d.name+' – szolgáltatások',d.intro,d.services.map(([,name,desc,detail])=>block(name,desc+'\n'+detail))),
  ...d.services.map(([key,name,desc,detail])=>page(key,name,name,desc,[block('Részletek',detail),block('Kapcsolatfelvétel',d.reply)],'szolgaltatasok')),
  page('rolunk','Rólunk',d.about,d.story,[block('Mivel kezdjük?',d.intro),block(d.ask,d.reply)]),
  page(slug,'Útmutató',title,intro,[block(a,b),block(c,e)],'','post')
 ];
 s.styles=[snapshot(s,d.name)];
 return validate(s);
}
export function starter(key,brand,domain,email,id){
 const site=industrySite(key,brand,email);
 return {projects:[{id,name:site.brand,domain,version:'0.1.0',status:'Tervezés',details:{site}}],
  pages:[{project:id,path:'/',title:site.brand+' | '+site.label,description:site.intro,indexable:false}]};
}
