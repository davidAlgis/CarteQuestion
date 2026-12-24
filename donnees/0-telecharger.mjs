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
// OpenStreetMap : fonds détaillés de l'Alsace, de Paris et du Liban, districts et localités du Liban. Demandés un par un, sur plusieurs serveurs publics souvent saturés.
const bois='(relation[landuse=forest];relation[natural=wood];);out geom qt;',al='47.38,6.78,49.12,8.32',pa='48.80,2.21,48.92,2.48',lb='33.0,35.0,34.8,36.7',LB='area["ISO3166-1"="LB"][admin_level=2]->.a;';
const OSM=[['voies',al,"(way[highway~'^(motorway|trunk|primary|secondary)$'];way[railway=rail][usage=main];);out tags geom qt;"],['eaux',al,"way[waterway~'^(river|canal)$'];out tags geom qt;"],
 ['bois',al,'(way[landuse=forest](if:length()>5000);way[natural=wood](if:length()>5000););out tags geom qt;'],['bati',al,'way[landuse=residential](if:length()>2500);out geom qt;'],
 ['boisrel1','47.38,6.78,47.82,7.62',bois],['boisrel2','47.82,6.78,48.25,7.75',bois],['boisrel3','48.25,6.9,48.70,7.85',bois],['boisrel4','48.70,6.78,49.12,8.32',bois],
 ['paris',pa,"(way[leisure=park](if:length()>400);way[landuse~'^(forest|cemetery)$'](if:length()>400);way[natural=wood](if:length()>600);way[railway=rail][usage=main];way[highway~'^(motorway|trunk|primary)$'];);out tags geom qt;"],
 ['parisrel',pa,"(relation[leisure=park];relation[landuse~'^(forest|cemetery)$'];);out geom qt;"],
 ['lbdistricts',lb,LB+'(relation(area.a)[boundary=administrative][admin_level=5];relation(316552););out geom qt;'],['lbvilles',lb,LB+"node(area.a)[place~'^(city|town|village|suburb|hamlet)$'];out body qt;"],
 ['lbvoies',lb,LB+"way(area.a)[highway~'^(motorway|trunk|primary|secondary)$'];out tags geom qt;"],['lbeaux',lb,LB+'(way(area.a)[waterway=river];way(area.a)[natural=water](if:length()>1500););out tags geom qt;'],
 ['lbbois',lb,LB+'(way(area.a)[natural=wood](if:length()>1500);way(area.a)[landuse=forest](if:length()>1500););out tags geom qt;'],['lbboisrel',lb,LB+'relation(area.a)[natural=wood];out geom qt;'],['lbbati',lb,LB+'way(area.a)[landuse=residential](if:length()>1500);out geom qt;']];
const HOSTS=['https://overpass-api.de','https://maps.mail.ru/osm/tools/overpass','https://overpass.private.coffee'];
async function osm([n,b,q]){const p=new URL(`osm/${n}.json`,here);if(fs.existsSync(p))return;fs.mkdirSync(new URL('./',p),{recursive:true});
 for(let i=0;i<45;i++){try{const r=await fetch(HOSTS[i%3]+'/api/interpreter',{method:'POST',headers:UA,signal:AbortSignal.timeout(130000),body:new URLSearchParams({data:`[out:json][timeout:120][bbox:${b}];${q}`})});const t=r.ok?await r.text():'';if(t.includes('"elements"')&&!t.includes('"remark"')){JSON.parse(t);fs.writeFileSync(p,t);console.log('osm/'+n);return}}catch{}if(i%3==2)await sleep(30000)}
 throw Error('OpenStreetMap ne répond pas pour '+n+', relancer plus tard')}
async function get([n,u,o={}]){const p=new URL(n,here);if(fs.existsSync(p))return;fs.mkdirSync(new URL('./',p),{recursive:true});const tmp=new URL(n+'.part',here);
 for(let i=0;;i++)try{const r=await fetch(u,{...o,headers:UA});if(!r.ok)throw Error('HTTP '+r.status);await pipeline(Readable.fromWeb(r.body),fs.createWriteStream(tmp));if(n.endsWith('json'))JSON.parse(fs.readFileSync(tmp));fs.renameSync(tmp,p);console.log(n,(fs.statSync(p).size/1024|0)+' Ko');return}catch(e){if(i>4)throw Error(n+' : '+e.message);await sleep(3000*(i+1))}}
const todo=[...L];await Promise.all([1,2,3,4].map(async()=>{while(todo.length)await get(todo.shift())}));for(const x of OSM)await osm(x);console.log('sources prêtes');
