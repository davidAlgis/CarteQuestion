// Villes des États-Unis : grandes villes et capitales d'État (Natural Earth, Wikidata, QRank).
import fs from 'fs';import zlib from 'zlib';import readline from 'readline';
const here=new URL('./',import.meta.url),J=f=>JSON.parse(fs.readFileSync(new URL(f,here))),there=f=>fs.existsSync(new URL(f,here)),W=(f,d)=>{fs.mkdirSync(new URL('usa/',here),{recursive:true});fs.writeFileSync(new URL(f,here),JSON.stringify(d))};
const D=J('../app/src/data/divisions.json'),ST=D.adm.filter(a=>a.g=='US'),byName=new Map(ST.map(a=>[a.id=='US-DC'?'District of Columbia':a.id=='US-NY'?'New York':a.id=='US-WA'?'Washington':a.n.en,a]));
const P=J('ne/ne_10m_populated_places.geojson').features.map(f=>f.properties).filter(p=>p.ADM0_A3=='USA'&&p.WIKIDATAID),bare=x=>x?.replace(/^(Saint|St\.?)\s+/,'St ').replace(/,.*| \(.*/g,''),cap=p=>bare(byName.get(p.ADM1NAME)?.cap?.en)==bare(p.NAME);
const pre=P.filter(p=>byName.has(p.ADM1NAME)&&(p.POP_MAX>=60000||cap(p)));
if(!there('usa/pop.json')){const query=`SELECT ?c (MAX(?p) AS ?pop) WHERE{VALUES ?c{${pre.map(p=>'wd:'+p.WIKIDATAID).join(' ')}} ?c wdt:P1082 ?p} GROUP BY ?c`;const r=await fetch('https://query.wikidata.org/sparql',{method:'POST',body:new URLSearchParams({query}),headers:{Accept:'application/sparql-results+json','User-Agent':'CarteQuestion-build/1.0 (offline quiz data build)'}});if(!r.ok)throw Error('Wikidata indisponible');W('usa/pop.json',Object.fromEntries((await r.json()).results.bindings.map(b=>[b.c.value.split('/').pop(),+b.pop.value])))}
if(!there('usa/pv.json')){const w=new Set(pre.map(p=>p.WIKIDATAID)),v={};for await(const l of readline.createInterface({input:fs.createReadStream(new URL('dl/qrank.csv.gz',here)).pipe(zlib.createGunzip())})){const i=l.indexOf(','),q=l.slice(0,i);if(w.has(q))v[q]=+l.slice(i+1)}W('usa/pv.json',v)}
const pop=J('usa/pop.json'),pv=J('usa/pv.json'),fr=s=>s.replace(/ \(.*\)$/,'').replace(/, .*$/,'').trim();
const l=pre.filter(p=>pop[p.WIKIDATAID]>=75000||cap(p)).map(p=>({id:'u'+p.WIKIDATAID,q:p.WIKIDATAID,n:p.WIKIDATAID=='Q61'?'Washington':fr(p.NAME_FR||p.NAME),e:p.WIKIDATAID=='Q61'?'Washington, D.C.':fr(p.NAME_EN||p.NAME),st:byName.get(p.ADM1NAME),p:[+p.LONGITUDE.toFixed(3),+p.LATITUDE.toFixed(3)],h:pop[p.WIKIDATAID]||p.POP_MIN,c:cap(p)||p.WIKIDATAID=='Q61'}));
const seen=new Set(),u=l.filter(x=>!seen.has(x.q)&&seen.add(x.q)).map(x=>({...x,v:(pv[x.q]||5000)*Math.sqrt(x.h/200000+.2)})).sort((a,b)=>b.v-a.v);
// Homonymes : l'État lève l'ambiguïté
const many=u.reduce((m,x)=>m.set(x.n,(m.get(x.n)||0)+1),new Map());
const spots=Object.fromEntries(u.map(x=>{const two=many.get(x.n)>1,n=two?`${x.n} (${x.st.n.fr})`:x.n,e=two?`${x.e} (${x.st.n.en})`:x.e;return[x.id,{n,...(e!=n&&{e}),p:x.p,d:x.st.id,h:x.h,...(x.c&&x.st.id!='US-DC'&&{s:1})}]}));
const lists={usville:u.map((x,i)=>[x.id,+(i/(u.length-1)).toFixed(3)])};
const zones=[{id:'us-villes',mode:'usville',kind:'w',n:{fr:'Tous les États-Unis',en:'All of the United States'},b:D.zones.find(z=>z.mode=='usa').b,m:u.map(x=>x.id),land:ST.map(a=>a.id)}];
fs.writeFileSync(new URL('../app/src/data/usa.json',here),JSON.stringify({spots,lists,zones,boxes:{'US-AK':[-170,54,-130,71.5],'US-HI':[-160.5,18.7,-154.6,22.4]}}));
console.log(u.length,'villes',u.filter(x=>x.c).length,'capitales',new Set(u.map(x=>x.st.id)).size,'États');console.log(u.slice(0,40).map(x=>x.n).join(', '),'…',u.slice(150,165).map(x=>x.n).join(', '),'…',u.slice(-15).map(x=>x.n).join(', '));
console.log('homonymes',[...many].filter(x=>x[1]>1).map(x=>x[0]).join(', '));console.log('sans capitale',ST.filter(a=>a.id!='US-DC'&&!u.some(x=>x.c&&x.st==a)).map(a=>a.n.fr).join(', '));console.log('noms différents',u.filter(x=>x.n!=x.e).map(x=>x.n+'/'+x.e).join(', '));
