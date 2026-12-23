// Après 0-telecharger.mjs.
// Récupère noms, chiffres et popularité (Wikidata + pages vues Wikipédia). Résultat : wiki.json
import fs from 'fs';
const UA={'User-Agent':'CarteQuestion-build/1.0 (offline quiz data build)','Accept':'application/json'};
const here=new URL('./',import.meta.url);const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function get(u,o={}){for(let i=0;i<7;i++){try{const r=await fetch(u,{...o,headers:{...UA,...o.headers}});if(r.status==404)return null;if(r.ok)return await r.json();await sleep(((+r.headers.get('retry-after')||0)*1000)||1500*(i+1))}catch{await sleep(1500*(i+1))}}throw Error('echec '+u.slice(0,150))}
async function sparql(q){const j=await get('https://query.wikidata.org/sparql',{method:'POST',body:new URLSearchParams({query:q,format:'json'}),headers:{'Content-Type':'application/x-www-form-urlencoded','Accept':'application/sparql-results+json'}});return j.results.bindings.map(b=>Object.fromEntries(Object.entries(b).map(([k,v])=>[k,v.value.replace('http://www.wikidata.org/entity/','')])))}
const cache=(n,f)=>{const p=new URL(`cache-${n}.json`,here);return fs.existsSync(p)?JSON.parse(fs.readFileSync(p)):f().then(d=>{fs.writeFileSync(p,JSON.stringify(d));console.log(n,Array.isArray(d)?d.length:Object.keys(d).length);return d})};
// Entités par lots SPARQL (l'API wbgetentities limite trop vite).
const ents=async ids=>{const out={};ids=[...new Set(ids)].filter(x=>/^Q[0-9]+$/.test(x));
 for(let i=0;i<ids.length;i+=250){const v=ids.slice(i,i+250).map(x=>'wd:'+x).join(' ');
  const rows=await sparql(`SELECT ?i (SAMPLE(?lf) AS ?fr) (SAMPLE(?le) AS ?en) (SAMPLE(?tf) AS ?wf) (SAMPLE(?te) AS ?we) (SAMPLE(?s) AS ?sl) (MAX(?p) AS ?pop) (MAX(?l) AS ?len) (SAMPLE(?m) AS ?mouth) WHERE{VALUES ?i{${v}} ?i wikibase:sitelinks ?s.
   OPTIONAL{?i rdfs:label ?lf FILTER(LANG(?lf)="fr")} OPTIONAL{?i rdfs:label ?le FILTER(LANG(?le)="en")}
   OPTIONAL{?af schema:about ?i;schema:isPartOf <https://fr.wikipedia.org/>;schema:name ?tf} OPTIONAL{?ae schema:about ?i;schema:isPartOf <https://en.wikipedia.org/>;schema:name ?te}
   OPTIONAL{?i wdt:P1082 ?p} OPTIONAL{?i p:P2043/psn:P2043/wikibase:quantityAmount ?l} OPTIONAL{?i wdt:P403 ?m}} GROUP BY ?i`);
  for(const r of rows)out[r.i]={fr:r.fr,en:r.en,wf:r.wf,we:r.we,sl:+r.sl,pop:r.pop?+r.pop:null,len:r.len?Math.round(r.len/1000):null,mouth:r.mouth||null};
  console.log('entites',i+rows.length,'/',ids.length);await sleep(400)}
 return out};
const [iso,cur,riv]=await Promise.all([
 cache('iso',()=>sparql('SELECT ?i ?c ?a2 WHERE{?i wdt:P298 ?c. OPTIONAL{?i wdt:P297 ?a2} FILTER NOT EXISTS{?i wdt:P576 ?x}}')),
 cache('cur',()=>sparql('SELECT ?i ?c WHERE{?i wdt:P498 ?c}')),
 cache('riv',()=>sparql('SELECT DISTINCT ?i ?s WHERE{VALUES ?t{wd:Q4022 wd:Q573344 wd:Q55659167 wd:Q159675 wd:Q12284} ?i wdt:P31 ?t; wikibase:sitelinks ?s. FILTER(?s>18)}'))]);
const P=JSON.parse(fs.readFileSync(new URL('ne/ne_10m_populated_places.geojson',here))).features.map(f=>f.properties);
const cit=P.filter(p=>p.WIKIDATAID&&!/^Admin-0 capital/.test(p.FEATURECLA)&&(p.SCALERANK<=5||p.POP_MAX>250000)).map(p=>p.WIKIDATAID);
const caps=P.filter(p=>p.WIKIDATAID&&/Admin-0/.test(p.FEATURECLA)).map(p=>p.WIKIDATAID);
console.log('villes',cit.length,'capitales',caps.length,'rivieres',riv.length);
const EN=await cache('ents',()=>ents([...iso.map(x=>x.i),...cur.map(x=>x.i),...riv.filter(x=>+x.s>24).map(x=>x.i),...cit,...caps]));
const M=await cache('mouth',()=>ents(Object.values(EN).map(e=>e.mouth).filter(Boolean)));
// pays traversés par chaque cours d'eau
await cache('rivpays',async()=>{const out={},ids=riv.map(r=>r.i);for(let i=0;i<ids.length;i+=400)for(const b of await sparql(`SELECT ?i ?c WHERE{VALUES ?i{${ids.slice(i,i+400).map(x=>'wd:'+x).join(' ')}} ?i wdt:P17/wdt:P298 ?c}`))(out[b.i]??=[]).push(b.c);return out});
// popularité : QRank (pages vues Wikimedia agrégées par élément), fichier dl/qrank.csv.gz
import zlib from 'zlib';import readline from 'readline';
const want=new Set([...Object.keys(EN),...Object.keys(M),'Q55']),pv={};
for await(const l of readline.createInterface({input:fs.createReadStream(new URL('dl/qrank.csv.gz',here)).pipe(zlib.createGunzip())})){const i=l.indexOf(',');const q=l.slice(0,i);if(want.has(q))pv[q]=+l.slice(i+1)}
fs.writeFileSync(new URL('wiki.json',here),JSON.stringify({iso,cur,riv:riv.map(r=>r.i),EN,M,pv}));console.log('OK');
