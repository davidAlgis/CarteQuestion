// Mode Liban : 26 districts, villes et fond détaillé, d'après OpenStreetMap (ODbL) et Wikidata.
import fs from 'fs';import zlib from 'zlib';import readline from 'readline';import {here,R,J,FC,run,rings,co,poly,line,area,lines,size} from './osm-outils.mjs';
// --- Localités (Wikidata) et notoriété (QRank), téléchargées une seule fois
const there=f=>fs.existsSync(new URL('liban/'+f,here)),keep=(f,d)=>{fs.mkdirSync(new URL('liban/',here),{recursive:true});fs.writeFileSync(new URL('liban/'+f,here),JSON.stringify(d))};
if(!there('wd.json')){const query='SELECT ?c (SAMPLE(?p) AS ?coord) WHERE{?c wdt:P17 wd:Q822; wdt:P625 ?p; wdt:P31 ?t; wikibase:sitelinks ?sl. FILTER(?sl>=4) ?t wdt:P279* wd:Q486972.} GROUP BY ?c';
 const r=await fetch('https://query.wikidata.org/sparql',{method:'POST',body:new URLSearchParams({query}),headers:{Accept:'application/sparql-results+json','User-Agent':'CarteQuestion-build/1.0 (offline quiz data build)'}});if(!r.ok)throw Error('Wikidata indisponible');keep('wd.json',await r.json())}
if(!there('pv.json')){const w=new Set(R('liban/wd.json').results.bindings.map(x=>x.c.value.split('/').pop())),v={};for await(const l of readline.createInterface({input:fs.createReadStream(new URL('dl/qrank.csv.gz',here)).pipe(zlib.createGunzip())})){const i=l.indexOf(','),q=l.slice(0,i);if(w.has(q))v[q]=+l.slice(i+1)}keep('pv.json',v)}
// --- Districts : clé OSM | code | français | anglais | gouvernorat | chef-lieu fr | chef-lieu en ; du plus connu au moins connu
const GOV={BA:['Beyrouth','Beirut'],ML:['Mont-Liban','Mount Lebanon'],KJ:['Kesrouan-Jbeil','Keserwan-Jbeil'],AS:['Liban-Nord','North'],AK:['Akkar','Akkar'],BI:['Bekaa','Beqaa'],BH:['Baalbek-Hermel','Baalbek-Hermel'],JA:['Liban-Sud','South'],NA:['Nabatieh','Nabatieh']};
const DIS=`Q651688|BEY|Beyrouth|Beirut|BA||
Q2484819|TRI|Tripoli|Tripoli|AS|Tripoli|Tripoli
Q2250353|TYR|Tyr|Tyre|JA|Tyr|Tyre
Q1931173|SID|Sidon (Saïda)|Sidon (Saida)|JA|Sidon|Sidon
Q782804|BAA|Baalbek|Baalbek|BH|Baalbek|Baalbek
Q246999|CHO|Chouf|Chouf|ML|Beiteddine|Beit ed-Dine
Q246074|MET|Metn|Matn|ML|Jdeideh|Jdeideh
Q246087|JBE|Jbeil (Byblos)|Jbeil (Byblos)|KJ|Byblos|Byblos
Q246081|KES|Kesrouan|Keserwan|KJ|Jounieh|Jounieh
Q419697|AKK|Akkar|Akkar|AK|Halba|Halba
Q2484830|ZAH|Zahlé|Zahle|BI|Zahlé|Zahle
Q211370|BDA|Baabda|Baabda|ML|Baabda|Baabda
Q246077|ALE|Aley|Aley|ML|Aley|Aley
Q26781|BAT|Batroun|Batroun|AS|Batroun|Batroun
Q680602|NAB|Nabatieh|Nabatieh|NA|Nabatieh|Nabatieh
Q2484852|BCH|Bcharré|Bsharri|AS|Bcharré|Bsharri
Q2210780|JEZ|Jezzine|Jezzine|JA|Jezzine|Jezzine
Q2347572|HER|Hermel|Hermel|BH|Hermel|Hermel
Q2360360|BIN|Bint-Jbeil|Bint Jbeil|NA|Bint-Jbeil|Bint Jbeil
Q197116|ZGH|Zghorta|Zgharta|AS|Zghorta|Zgharta
Q2723877|MAR|Marjayoun|Marjayoun|NA|Marjayoun|Marjayoun
Q2414816|KOU|Koura|Koura|AS|Amioun|Amioun
Q2621565|BOU|Bekaa-Ouest|Western Beqaa|BI|Joub Jannine|Joub Jannine
Q2621555|HAS|Hasbaya|Hasbaya|NA|Hasbaya|Hasbaya
Q2104948|RAC|Rachaya|Rashaya|BI|Rachaya|Rashaya
Q2621181|MIN|Minieh-Dennié|Miniyeh-Danniyeh|AS||`.split('\n').map(l=>l.split('|'));
// --- Villes : Wikidata | français | anglais (si différent) ; les 46 premières sont classées à la main, les suivantes d'après Wikipédia
const TOP=46,VILLES=`Q3820|Beyrouth|Beirut
Q168954|Tripoli
Q163490|Sidon (Saïda)|Sidon (Saida)
Q82070|Tyr|Tyre
Q173532|Byblos (Jbeil)
Q178835|Baalbek
Q26155|Jounieh
Q26569|Zahlé|Zahle
Q3285145|Batroun
Q26134|Nabatieh
Q181167|Bcharré|Bsharri
Q25910|Jezzine
Q25739|Zghorta|Zgharta
Q26338|Aley
BAABDA|Baabda
Q60977|Anjar
Q26117|Hermel
Q145355|Bint-Jbeil|Bint Jbeil
Q895235|Bourj Hammoud
Q613943|Deir el-Qamar
Q246163|Beiteddine|Beit ed-Dine
Q25659|Marjayoun
Q748504|Naqoura
Q611452|Ehden
Q753812|Cana|Qana
Q1158931|Damour
Q1852400|Halba
Q571757|Antélias|Antelias
Q1585414|Harissa
Q2424525|Broummana|Brummana
Q1153466|Chtaura
Q5434853|Faraya
Q25922|Amioun
Q860059|Bikfaya
Q594026|Hasbaya
Q25914|Rachaya|Rashaya
Q1075081|Khiam
Q3777059|El-Mina
Q4119042|Anfeh|Enfeh
Q2916190|Chekka
Q2900650|Bhamdoun
Q25912|Joub Jannine
Q2877638|Baakline
Q4119057|Tannourine
Q3038112|Douma
Q25906|Rayak
Q915829|Haret Hreik
Q7888876|El-Qaa
Q626462|Nabi Chit|Nabi Sheet
Q675858|Arqa
Q6124321|Jaj
Q2903277|Debel
Q2920476|Rmeich|Rmaich
Q2733823|Tebnine
Q9161495|Taybeh
Q2828135|Aïn Ebel|Ain Ebel
Q2916160|Kfar Kila
Q2038347|Baabdat
Q984827|Sin el Fil
Q410303|Aïta ech-Chaab|Ayta ash-Shaab
Q4119114|Yaroun
Q117848|Maroun el-Ras|Maroun al-Ras
Q12238820|Majdel Zoun
Q12193904|Mansouri
Q2232190|Chebaa|Shebaa
Q6810333|Meiss el-Jabal
Q12235666|Kfar Tebnit
Q3195897|Kfarchouba
Q915819|Machghara
Q2465122|Baskinta
Q4120090|Adloun
Q410330|Aïtaroun|Aitaroun
Q4881577|Bqaa Kafra|Bekaa Kafra
Q3926508|Qlayaa
Q2903572|Arnoun
Q11708082|Alma ech-Chaab|Alma ash-Shaab
Q2477243|Choueifat
Q1026808|Houla
Q3355793|Adaisseh
Q2737478|Dhour el-Choueir
Q2640238|Moukhtara
Q4118736|Deir el-Ahmar
Q12218200|Chamaa|Shamaa
Q3055952|Kfarchima
Q2919903|Deir Mimas
Q2884574|Barja
Q115268|Jdeideh
Q2896561|Sultan Yacoub
Q2894054|Beit Mery
Q2964040|Chiyah
Q4796334|Aarsal|Arsal
Q2743162|Amchit
Q4119110|Aïnata|Aynata
Q3286586|Mansourieh
Q3114122|Hammana
Q4120522|Jouaiya|Jwaya
Q1018292|Maghdouché
Q3044272|Souk el-Gharb
Q946111|Ghazir
Q4784033|Aramoun
Q7495869|Chhim|Chehim
Q2893455|Bchamoun
Q2957566|Chaqra
Q3473299|Sarafand
Q2741777|Zouk Mikael
Q4119104|Jiyeh
Q15223413|Hazmieh
Q3133780|Qaraoun
Q3125532|Hadath
Q2891370|Sofar
Q1830802|Minieh
Q2033557|Kamed el-Loz
Q4704645|Kobayat
Q6467705|Laboué|Labweh
Q3123728|Markaba
Q4116009|Qartaba
Q772068|Arabsalim
Q5252841|Dekwaneh
Q4770509|Ansar
Q7554732|Sohmor
Q5103255|Chmestar
Q1780257|Niha (Chouf)
Q12198220|Brital
Q2821590|Abey
Q6294604|Joun
Q6168626|Jbaa
Q884046|Blida
Q12222460|Abbassiyeh
Q3020027|Dbayeh
Q985380|Majdel Anjar
Q2828844|Ajaltoun
Q3125267|Habbouch
Q3424893|Hamat
Q1534108|Aaiha
Q2850736|Annaya
Q3026486|Debbieh
Q4119132|Miziara
Q5556099|Ghazieh
Q12232099|Qab Elias
Q7294639|Ras Baalbek
Q4118368|Srifa
Q4119138|Rachaya el-Foukhar|Rachaya al-Foukhar
Q12222307|Aqoura
Q3123144|Ras el-Metn
Q962226|Zouk Mosbeh
Q3571482|Yammouné|Yammouneh
Q4119045|Hasroun
Q3031599|Kahalé|Kahale
Q6176535|Jeita
Q3119080|Tabarja
Q11966481|Ebel el-Saqi
Q730507|Bteghrine
Q933518|Mayrouba
Q3194657|Kefraya
Q2748858|Kousba
Q12219989|Saghbine
Q12195992|Bebnine
Q12217750|Sir ed-Dennié|Sir ed-Danniyeh
Q4753482|Andaket
Q12237378|Laqlouq`.split('\n').map(l=>l.split('|'));

// --- Contours : le littoral d'OpenStreetMap découpe les districts qui débordent en mer
const src=J('lbdistricts'),byQ=new Map(src.map(e=>[e.tags.wikidata,e])),raw=[];
for(const[q,k]of DIS){const e=byQ.get(q);if(!e)throw Error('district absent '+q);const g=r=>rings(e.members.filter(m=>m.geometry&&(m.role||'outer')==r).map(m=>co(m.geometry)));const o=g('outer');if(!o.length)throw Error('contour ouvert '+k);for(const r of o)raw.push({...poly(r),properties:{id:'LB-'+k}})}
const fine=await run('-i a.json snap -dissolve2 id -clean -o o.json format=geojson precision=.00001',{'a.json':FC(raw)});
const shape=await run('-i a.json snap -simplify dp interval=90 keep-shapes -clean -o o.json format=geojson precision=.0001',{'a.json':FC(fine)});
const all=await run('-i a.json -each "k=1" -dissolve2 k -o o.json format=geojson precision=.0001',{'a.json':FC(shape)});
const polys=f=>f.geometry.type=='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
const inRing=([x,y],r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[d,e]=r[j];if(b>y!=e>y&&x<((d-a)*(y-b))/(e-b)+a)c=!c}return c};
const where=p=>fine.find(f=>polys(f).some(q=>inRing(p,q[0])&&!q.slice(1).some(h=>inRing(p,h))))?.properties.id;
const km2=f=>{let t=0;for(const p of polys(f))p.forEach((r,h)=>{let a=0;for(let i=0;i<r.length-1;i++)a+=(r[i+1][0]-r[i][0])*Math.PI/180*(2+Math.sin(r[i][1]*Math.PI/180)+Math.sin(r[i+1][1]*Math.PI/180));t+=(h?-1:1)*Math.abs(a*6371.0088**2/2)});return t};
const inner=await run('-i a.json -points inner -o o.json format=geojson precision=.001',{'a.json':FC(shape.map(f=>({...f,geometry:{type:'Polygon',coordinates:polys(f).sort((a,b)=>b[0].length-a[0].length)[0]}})))}),mid=new Map(inner.map(f=>[f.properties.id,f.geometry.coordinates]));
const adm=DIS.map(([,k,fr,en,g,cf,ce],i)=>{const id='LB-'+k,f=fine.find(x=>x.properties.id==id);return{id,g:'LB',n:{fr,en},...(cf&&{cap:{fr:cf,en:ce}}),gov:{fr:GOV[g][0],en:GOV[g][1]},pop:0,area:Math.round(km2(f)),pt:mid.get(id),...(k=='BEY'&&{small:true}),r:+(i/(DIS.length-1)).toFixed(3)}});
// Frontière terrestre : une bande sombre comble l'écart avec la carte du monde, moins précise
const ring=polys(all[0]).sort((a,b)=>b[0].length-a[0].length)[0][0].slice(0,-1),nearest=p=>ring.reduce((b,q,i)=>Math.hypot(q[0]-p[0],q[1]-p[1])<Math.hypot(ring[b][0]-p[0],ring[b][1]-p[1])?i:b,0);
const n0=nearest([35.976,34.647]),s0=nearest([35.104,33.09]),arc=(a,b)=>{const o=[];for(let i=a;;i=(i+1)%ring.length){o.push(ring[i]);if(i==b)return o}},A1=arc(n0,s0),A2=arc(s0,n0),east=l=>Math.max(...l.map(p=>p[0]));const land=east(A1)>east(A2)?A1:A2;
// --- Villes
const wd=new Map(R('liban/wd.json').results.bindings.map(x=>[x.c.value.split('/').pop(),x.coord.value.match(/[-\d.]+/g).map(Number)])),pv=R('liban/pv.json'),osm=J('lbvilles');wd.set('BAABDA',[35.5442,33.8339]);
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z]/g,''),km=(a,b)=>Math.hypot((a[0]-b[0])*92.4,(a[1]-b[1])*111.2),warn=[],spots={},ids=[];
const list=[...VILLES.slice(0,TOP),...VILLES.slice(TOP).sort((a,b)=>(pv[b[0]]||0)-(pv[a[0]]||0))];
for(const[q,fr,en]of list){let p=wd.get(q);if(!p){warn.push('coordonnées '+fr);continue}
 // OpenStreetMap confirme la position : même identifiant Wikidata, sinon même nom à proximité
 const o=osm.find(e=>e.tags.wikidata==q)??osm.filter(e=>[e.tags['name:fr'],e.tags['name:en'],e.tags.int_name].some(n=>n&&[fr,en].some(x=>x&&norm(n)==norm(x.replace(/ \(.*/,''))))).sort((a,b)=>km([a.lon,a.lat],p)-km([b.lon,b.lat],p))[0];
 if(o){const d=km([o.lon,o.lat],p);if(d>3)warn.push(`${fr} : ${d.toFixed(0)} km d'écart avec OSM (${o.tags['name:en']||o.tags.name})`);if(o.tags.wikidata==q||d<8)p=[o.lon,o.lat]}else warn.push('absente d’OSM : '+fr);
 const d=where(p);if(!d){warn.push('hors des districts : '+fr+' '+p);continue}
 const id='l'+q;spots[id]={n:fr,...(en&&{e:en}),p:p.map(v=>+v.toFixed(3)),d};ids.push(id)}
const lists={lbville:ids.map((id,i)=>[id,+(i/(ids.length-1)).toFixed(3)])},B=[35.05,33.03,36.68,34.72];
const zones=[{id:'lb-reg',mode:'lbreg',kind:'w',n:{fr:'Tout le Liban',en:'All of Lebanon'},b:B,m:adm.map(a=>a.id)},{id:'lb-ville',mode:'lbville',kind:'w',n:{fr:'Tout le Liban',en:'All of Lebanon'},b:B,m:ids}];
fs.writeFileSync(new URL('../app/src/data/liban.json',here),JSON.stringify({adm,spots,lists,zones}));
// --- Fond détaillé
const clip=FC(all),RANK={motorway:1,trunk:1,primary:2,secondary:3},Y=e=>e.tags?.['name:fr']||e.tags?.['name:en']||e.tags?.name||'';
const eaux=J('lbeaux'),river=eaux.filter(e=>e.tags.waterway=='river'&&e.tags.name),BIG=/litani|orontes|oronte|assi|awali|ibrahim|kebir|zahrani|kalb|damour|abou ali|abu ali|hasbani|joz|jaouz|الليطاني|العاصي|الأولي|إبراهيم|الكبير|الزهراني|الكلب|الدامور|أبو علي|الحاصباني|الجوز/i;
const L=[...await area([...J('lbbois').filter(e=>e.type=='way'),...J('lbboisrel')],'f',.6,90,.0001,clip,.05),...await area(J('lbbati'),'b',.15,70,.0001,clip,.02),
 ...await area(eaux.filter(e=>e.tags.natural=='water'),'w',.4,50,.0001,clip),
 ...await lines(river.map(e=>line(e,{t:'e',k:BIG.test(Y(e)+e.tags.name)?1:2})),50,.0001,clip),
 ...await lines(J('lbvoies').filter(e=>e.tags.highway).map(e=>line(e,{t:'r',k:RANK[e.tags.highway]})),45,.0001,clip)];
const out={liban:FC([...shape.map(f=>({...f,properties:{t:'land',id:f.properties.id,g:'LB'}})),{type:'Feature',properties:{t:'bord',id:''},geometry:{type:'LineString',coordinates:land}}]),localliban:FC(L)};
for(const k in out)console.log(k,JSON.stringify(out[k]).length/1024|0,'Ko');size('fond',out.localliban);
fs.writeFileSync(new URL('sortie/liban.json',here),JSON.stringify(Object.fromEntries(Object.entries(out).map(([k,v])=>[k,JSON.stringify(v)]))));
console.log(adm.length,'districts',adm.map(a=>a.n.fr+' '+a.area).join(', '),'total',adm.reduce((t,a)=>t+a.area,0),'km²');console.log(ids.length,'villes');const by={};for(const i of ids)(by[spots[i].d]??=[]).push(spots[i].n);console.log(Object.entries(by).map(([k,v])=>k+': '+v.join(', ')).join('\n'));console.log('À VÉRIFIER',warn.join('\n')||'rien');
