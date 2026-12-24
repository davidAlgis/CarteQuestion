// Télécharge toutes les sources brutes (environ 300 Mo). Relançable : ce qui est déjà là est conservé.
import fs from 'fs';import {Readable} from 'stream';import {pipeline} from 'stream/promises';
const here=new URL('./',import.meta.url),UA={'User-Agent':'CarteQuestion-build/1.0 (offline quiz data build)'},sleep=t=>new Promise(r=>setTimeout(r,t));
const NE='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/',PARIS='https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/',IDF='https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/',GEO='https://geo.api.gouv.fr/',FILE='https://commons.wikimedia.org/wiki/Special:FilePath/';
const L=[['dl/qrank.csv.gz','https://qrank.toolforge.org/download/qrank.csv.gz']];
for(const n of ['admin_0_countries_fra','admin_0_disputed_areas','admin_1_states_provinces','rivers_lake_centerlines','rivers_europe','rivers_north_america','populated_places','roads','lakes'])L.push([`ne/ne_10m_${n}.geojson`,`${NE}ne_10m_${n}.geojson`]);
L.push(['ne/ne_50m_lakes.geojson',NE+'ne_50m_lakes.geojson']);
for(const[k,f]of Object.entries({SOL:'Flag_of_Somaliland.svg',CYN:'Flag_of_the_Turkish_Republic_of_Northern_Cyprus.svg',TRN:'Flag_of_Transnistria_(state).svg',ABK:'Flag_of_the_Republic_of_Abkhazia.svg',OSS:'Flag_of_South_Ossetia.svg'}))L.push([`drapeaux/${k}.svg`,FILE+f]);
const f='nom,code,population,surface,mairie,centre';
for(const d of [67,68])L.push([`fr/communes${d}.json`,`${GEO}departements/${d}/communes?fields=${f}&format=json`],[`fr/cont${d}.json`,`${GEO}departements/${d}/communes?format=geojson&geometry=contour&fields=code`]);
L.push(['fr/communes.json',`${GEO}communes?fields=nom,code,population,codeDepartement,mairie,centre&format=json`],
 ['fr/arr.json',PARIS+'arrondissements/exports/geojson'],['fr/voie.json',PARIS+'voie/exports/geojson'],['fr/denom.json',PARIS+'denominations-emprises-voies-actuelles/exports/json?select=typo_min,longueur,arrdt'],
 ['fr/gares.json',IDF+'emplacement-des-gares-idf/exports/geojson'],['fr/traces.json',IDF+'traces-du-reseau-ferre-idf/exports/geojson'],
 ['fr/seine.json','https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:'[out:json][timeout:60];(way["natural"="water"]["water"="river"](48.80,2.21,48.91,2.48);relation["natural"="water"]["water"="river"](48.80,2.21,48.91,2.48););out geom;'})}]);
async function get([n,u,o={}]){const p=new URL(n,here);if(fs.existsSync(p))return;fs.mkdirSync(new URL('./',p),{recursive:true});const tmp=new URL(n+'.part',here);
 for(let i=0;;i++)try{const r=await fetch(u,{...o,headers:UA});if(!r.ok)throw Error('HTTP '+r.status);await pipeline(Readable.fromWeb(r.body),fs.createWriteStream(tmp));if(n.endsWith('json'))JSON.parse(fs.readFileSync(tmp));fs.renameSync(tmp,p);console.log(n,(fs.statSync(p).size/1024|0)+' Ko');return}catch(e){if(i>4)throw Error(n+' : '+e.message);await sleep(3000*(i+1))}}
const todo=[...L];await Promise.all([1,2,3,4].map(async()=>{while(todo.length)await get(todo.shift())}));console.log('sources prêtes');
