// Mode Japon : 47 préfectures (Natural Earth) et villes (Wikidata, QRank). Ajoute les préfectures à la carte des divisions.
import fs from 'fs';import zlib from 'zlib';import readline from 'readline';import {createRequire} from 'module';
const here=new URL('./',import.meta.url),ms=createRequire(new URL('../app/package.json',here))('mapshaper');
const J=f=>JSON.parse(fs.readFileSync(new URL(f,here))),there=f=>fs.existsSync(new URL(f,here)),W=(f,d)=>{fs.mkdirSync(new URL('japon/',here),{recursive:true});fs.writeFileSync(new URL(f,here),JSON.stringify(d))};
const sparql=async query=>{const r=await fetch('https://query.wikidata.org/sparql',{method:'POST',body:new URLSearchParams({query}),headers:{Accept:'application/sparql-results+json','User-Agent':'CarteQuestion-build/1.0 (offline quiz data build)'}});if(!r.ok)throw Error('Wikidata indisponible '+r.status);return(await r.json()).results.bindings.map(b=>Object.fromEntries(Object.entries(b).map(([k,v])=>[k,v.value.replace('http://www.wikidata.org/entity/','')])))};
const flat=s=>s.replace(/[āâ]/g,'a').replace(/[ōô]/g,'o').replace(/[ūû]/g,'u').replace(/[ŌÔ]/g,'O').replace(/Ū/g,'U').replace(/Ā/g,'A');
// numéro | français | anglais | chef-lieu fr | chef-lieu en (si différent du nom de la préfecture)
const PREF=`01|Hokkaidō|Hokkaido|Sapporo
02|Aomori|Aomori
03|Iwate|Iwate|Morioka
04|Miyagi|Miyagi|Sendai
05|Akita|Akita
06|Yamagata|Yamagata
07|Fukushima|Fukushima
08|Ibaraki|Ibaraki|Mito
09|Tochigi|Tochigi|Utsunomiya
10|Gunma|Gunma|Maebashi
11|Saitama|Saitama
12|Chiba|Chiba
13|Tokyo|Tokyo|Shinjuku
14|Kanagawa|Kanagawa|Yokohama
15|Niigata|Niigata
16|Toyama|Toyama
17|Ishikawa|Ishikawa|Kanazawa
18|Fukui|Fukui
19|Yamanashi|Yamanashi|Kōfu|Kofu
20|Nagano|Nagano
21|Gifu|Gifu
22|Shizuoka|Shizuoka
23|Aichi|Aichi|Nagoya
24|Mie|Mie|Tsu
25|Shiga|Shiga|Ōtsu|Otsu
26|Kyoto|Kyoto
27|Osaka|Osaka
28|Hyōgo|Hyogo|Kobe
29|Nara|Nara
30|Wakayama|Wakayama
31|Tottori|Tottori
32|Shimane|Shimane|Matsue
33|Okayama|Okayama
34|Hiroshima|Hiroshima
35|Yamaguchi|Yamaguchi
36|Tokushima|Tokushima
37|Kagawa|Kagawa|Takamatsu
38|Ehime|Ehime|Matsuyama
39|Kōchi|Kochi
40|Fukuoka|Fukuoka
41|Saga|Saga
42|Nagasaki|Nagasaki
43|Kumamoto|Kumamoto
44|Ōita|Oita
45|Miyazaki|Miyazaki
46|Kagoshima|Kagoshima
47|Okinawa|Okinawa|Naha`.split('\n').map(l=>l.split('|'));
const ISLE={1:['Hokkaidō','Hokkaido'],2:['Tōhoku','Tohoku'],3:['Kantō','Kanto'],4:['Chūbu','Chubu'],5:['Kansai','Kansai'],6:['Chūgoku','Chugoku'],7:['Shikoku','Shikoku'],8:['Kyūshū','Kyushu']};
const part=n=>n==1?1:n<8?2:n<15?3:n<24?4:n<31?5:n<36?6:n<40?7:8;
// --- Formes, au même format que 7-divisions.mjs
const src=J('ne/ne_10m_admin_1_states_provinces.geojson').features.filter(f=>f.properties.adm0_a3=='JPN'&&f.geometry),qid=Object.fromEntries(src.map(f=>[f.properties.iso_3166_2,f.properties.wikidataid]));
const run=async(cmd,features)=>JSON.parse((await ms.applyCommands(cmd,{'a.json':JSON.stringify({type:'FeatureCollection',features})}))['o.json']).features;
const raw=src.map(f=>({type:'Feature',properties:{id:f.properties.iso_3166_2},geometry:f.geometry}));
const shape=(await run('-i a.json snap -dissolve2 id -filter-islands min-area=25km2 -simplify dp interval=900 keep-shapes -clean -o o.json format=geojson precision=0.001',raw)).map(f=>({type:'Feature',properties:{id:f.properties.id,g:'JP'},geometry:f.geometry}));
if(shape.length!=47)throw Error('préfectures : '+shape.length);
const pt=Object.fromEntries((await run('-i a.json -points inner -o o.json format=geojson precision=0.001',shape)).map(f=>[f.properties.id,f.geometry.coordinates]));
const div=J('sortie/divisions.json');div.features=[...div.features.filter(f=>f.properties.g!='JP'),...shape];fs.writeFileSync(new URL('sortie/divisions.json',here),JSON.stringify(div));
// --- Faits
if(!there('japon/pref.json'))W('japon/pref.json',await sparql(`SELECT ?i (MAX(?p) AS ?pop) (MIN(?a) AS ?area) WHERE{VALUES ?i{${Object.values(qid).map(q=>'wd:'+q).join(' ')}} OPTIONAL{?i wdt:P1082 ?p} OPTIONAL{?i p:P2046/psn:P2046/wikibase:quantityAmount ?a}} GROUP BY ?i`));
if(!there('japon/villes.json'))W('japon/villes.json',await sparql(`SELECT ?i (SAMPLE(?lf) AS ?fr) (SAMPLE(?le) AS ?en) (SAMPLE(?c) AS ?coord) (SAMPLE(?p) AS ?pop) WHERE{?t wdt:P279* wd:Q494721. ?i wdt:P31 ?t; wdt:P17 wd:Q17; wdt:P625 ?c; wdt:P1082 ?p. FILTER(?p>=50000) FILTER NOT EXISTS{?i wdt:P576 ?x} OPTIONAL{?i rdfs:label ?lf FILTER(LANG(?lf)="fr")} OPTIONAL{?i rdfs:label ?le FILTER(LANG(?le)="en")}} GROUP BY ?i`));
const facts=new Map(J('japon/pref.json').map(r=>[r.i,r])),towns=J('japon/villes.json');
if(!there('japon/pv.json')){const w=new Set([...facts.keys(),...towns.map(t=>t.i)]),v={};for await(const l of readline.createInterface({input:fs.createReadStream(new URL('dl/qrank.csv.gz',here)).pipe(zlib.createGunzip())})){const i=l.indexOf(','),q=l.slice(0,i);if(w.has(q))v[q]=+l.slice(i+1)}W('japon/pv.json',v)}
const pv=J('japon/pv.json'),warn=[];
const adm=PREF.map(([no,...t])=>{const[fr,en,cf,ce]=t.map(flat);const id='JP-'+no,f=facts.get(qid[id])||{},o={id,g:'JP',n:{fr,en},cap:{fr:cf||fr,en:ce||cf||en},isle:{fr:ISLE[part(+no)][1],en:ISLE[part(+no)][1]},pop:Math.round(+f.pop),area:Math.round(f.area/1e6),pt:pt[id],v:pv[qid[id]]||0};if(!(o.pop>4e5)||!(o.area>1500)||!o.pt||!o.v)warn.push(JSON.stringify(o));return o}).sort((a,b)=>b.v-a.v).map(({v,...o},i)=>({...o,r:+(i/46).toFixed(3)}));
// --- Villes : au moins 100 000 habitants, chefs-lieux et villes très consultées
const polys=f=>f.geometry.type=='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates,inRing=([x,y],r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[d,e]=r[j];if(b>y!=e>y&&x<((d-a)*(y-b))/(e-b)+a)c=!c}return c};
const seg=(p,a,b)=>{const k=Math.cos(p[1]*Math.PI/180),dx=(b[0]-a[0])*k,dy=b[1]-a[1],t=Math.max(0,Math.min(1,(((p[0]-a[0])*k)*dx+(p[1]-a[1])*dy)/((dx*dx+dy*dy)||1)));return Math.hypot((a[0]-p[0])*k+dx*t,a[1]-p[1]+dy*t)};
const where=(p,n)=>{const f=raw.find(f=>polys(f).some(q=>inRing(p,q[0])));if(f)return f.properties.id;let best=9,id;for(const f of raw)for(const q of polys(f))for(let i=1;i<q[0].length;i++){const d=seg(p,q[0][i-1],q[0][i]);if(d<best){best=d;id=f.properties.id}}if(best>.05)warn.push(n+' loin de la côte '+best.toFixed(2));return id};
const clean=s=>s.replace(/ \(.*\)$/,'').replace(/, .*$/,'').replace(/ City$/,'').replace(/-shi$/i,'').trim();
// La police des titres n'a pas les voyelles longues (ō, ū) : les noms s'écrivent sans, comme dans l'usage courant
const PLAIN=new Set(['Tokyo','Osaka','Kyoto','Kobe','Hiroshima']);
const l=[...towns.map(t=>{const p=t.coord.match(/[-\d.]+/g).map(Number),en=flat(clean(t.en||t.fr||'')),f=clean(t.fr||t.en||'');return{q:t.i,n:PLAIN.has(en)?en:f,e:en,p,h:Math.round(+t.pop)}}),{q:'Q1490',n:'Tokyo',e:'Tokyo',p:[139.692,35.69],h:14e6}];
const uniq=[...new Map(l.map(x=>[x.q,x])).values()].map(x=>({...x,d:where(x.p,x.n)})),capOf=new Map(adm.map(a=>[a.id,flat(a.cap.en)]));
for(const x of uniq){x.c=x.d&&capOf.get(x.d)==x.e&&x.q!='Q1490';x.v=(x.q=='Q1490'?9e9:(pv[x.q]||3000))*Math.sqrt(x.h/2e5+.2)}
const keep=uniq.filter(x=>x.n&&(x.h>=1e5||x.c||(pv[x.q]||0)>=4e5)).sort((a,b)=>b.v-a.v),many=keep.reduce((m,x)=>m.set(flat(x.n),(m.get(flat(x.n))||0)+1),new Map()),name=new Map(adm.map(a=>[a.id,a.n]));
const spots=Object.fromEntries(keep.map(y=>{const x={...y,n:flat(y.n)},two=many.get(flat(x.n))>1,n=two?`${x.n} (${name.get(x.d).fr})`:x.n,e=two?`${x.e} (${name.get(x.d).en})`:x.e;return['j'+x.q,{n,...(e!=n&&{e}),p:x.p.map(v=>+v.toFixed(3)),d:x.d,h:x.h,...(x.c&&{s:1})}]}));
const lists={jpville:keep.map((x,i)=>['j'+x.q,+(i/(keep.length-1)).toFixed(3)])},B=[128.4,30.8,146,45.7],SUD={'JP-47':[122.5,23.8,131.6,31]},n={fr:'Tout le Japon',en:'All of Japan'};
const zones=[{id:'jp-pref',mode:'jppref',kind:'w',n,b:B,m:adm.map(a=>a.id)},{id:'jp-ville',mode:'jpville',kind:'w',n,b:B,m:Object.keys(spots),land:adm.map(a=>a.id)}];
fs.writeFileSync(new URL('../app/src/data/japon.json',here),JSON.stringify({adm,spots,lists,zones,boxes:SUD}));
console.log(adm.map(a=>`${a.n.fr} ${a.cap.fr} ${(a.pop/1e6).toFixed(1)}M ${a.area}`).join(' | '));console.log(keep.length,'villes',keep.filter(x=>x.c).length,'chefs-lieux ; manquants',adm.filter(a=>!keep.some(x=>x.c&&x.d==a.id)).map(a=>a.cap.fr).join(', '));
console.log(keep.map(x=>spots['j'+x.q].n).join(', '));console.log('forme',JSON.stringify(shape).length/1024|0,'Ko\nÀ VÉRIFIER',warn.join('\n')||'rien');
