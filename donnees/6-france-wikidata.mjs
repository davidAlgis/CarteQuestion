// Notoriété des villes, rues et stations françaises (Wikidata + QRank). Résultats dans fr/
import fs from 'fs';import zlib from 'zlib';import readline from 'readline';
const here=new URL('./',import.meta.url),sleep=t=>new Promise(r=>setTimeout(r,t)),J=f=>JSON.parse(fs.readFileSync(new URL('fr/'+f,here))),W=(f,d)=>fs.writeFileSync(new URL('fr/'+f,here),JSON.stringify(d));
const sparql=async q=>{for(let i=0;i<5;i++){const r=await fetch('https://query.wikidata.org/sparql',{method:'POST',body:new URLSearchParams({query:q}),headers:{Accept:'application/sparql-results+json','User-Agent':'CarteQuestion-build/1.0 (offline quiz data build)'}});if(r.ok)return(await r.json()).results.bindings.map(b=>Object.fromEntries(Object.entries(b).map(([k,v])=>[k,v.value.replace('http://www.wikidata.org/entity/','')])));await sleep(5000)}throw Error('Wikidata indisponible')};
const Q={
 arrondissements:`SELECT ?a ?al ?c ?insee ?cl ?cen ?co ?pop WHERE{?a wdt:P31 wd:Q194203. FILTER NOT EXISTS{?a wdt:P576 ?x} ?a wdt:P36 ?c. ?a rdfs:label ?al FILTER(LANG(?al)="fr") ?c wdt:P374 ?insee; wdt:P625 ?co. ?c rdfs:label ?cl FILTER(LANG(?cl)="fr") OPTIONAL{?c rdfs:label ?cen FILTER(LANG(?cen)="en")} OPTIONAL{?c wdt:P1082 ?pop}}`,
 alsace:`SELECT ?c ?insee WHERE{?c wdt:P374 ?insee. FILTER(STRSTARTS(?insee,"67")||STRSTARTS(?insee,"68")) FILTER NOT EXISTS{?c wdt:P576 ?x}}`,
 metro:`SELECT DISTINCT ?s ?l ?co WHERE{?s wdt:P16 wd:Q50716. ?s wdt:P625 ?co. ?s rdfs:label ?l FILTER(LANG(?l)="fr")}`,
 rues:`SELECT DISTINCT ?s ?l ?en ?nom ?len WHERE{?s wdt:P131 ?arr. {?arr wdt:P131 wd:Q90} UNION {BIND(wd:Q90 AS ?arr)} ?s wdt:P31/wdt:P279* wd:Q34442. ?s rdfs:label ?l FILTER(LANG(?l)="fr") OPTIONAL{?s rdfs:label ?en FILTER(LANG(?en)="en")}}`};
for(const[k,v]of Object.entries(Q)){const f=`wd-${k}.json`;if(fs.existsSync(new URL('fr/'+f,here)))continue;const r=await sparql(v);W(f,r);console.log(k,r.length)}
const big=J('communes.json').filter(c=>c.population>10000);console.log('communes >10000 :',big.length);
const codes=[...new Set([...big.map(c=>c.code),...J('wd-arrondissements.json').map(a=>a.insee)])];
const v=await sparql(`SELECT ?c ?insee WHERE{VALUES ?insee{${codes.map(c=>`"${c}"`).join(' ')}} ?c wdt:P374 ?insee. FILTER NOT EXISTS{?c wdt:P576 ?x}}`);W('wd-villes.json',v);console.log('wikidata',v.length,'/',codes.length);
const want=new Set([...v.map(x=>x.c),...J('wd-alsace.json').map(x=>x.c),...J('wd-metro.json').map(x=>x.s),...J('wd-rues.json').map(x=>x.s)]),pv={};
for await(const l of readline.createInterface({input:fs.createReadStream(new URL('dl/qrank.csv.gz',here)).pipe(zlib.createGunzip())})){const i=l.indexOf(','),q=l.slice(0,i);if(want.has(q))pv[q]=+l.slice(i+1)}
W('pv.json',pv);console.log('popularité',Object.keys(pv).length,'/',want.size);
