// Départements, régions et États : formes (Natural Earth) + faits et popularité (Wikidata, QRank)
import fs from 'fs';import zlib from 'zlib';import readline from 'readline';import {createRequire} from 'module';
const here=new URL('./',import.meta.url);const ms=createRequire(new URL('../app/package.json',here))('mapshaper');
const J=f=>JSON.parse(fs.readFileSync(new URL(f,here)));const sleep=t=>new Promise(r=>setTimeout(r,t));
const A=J('ne/ne_10m_admin_1_states_provinces.geojson').features;const of=c=>A.filter(f=>f.properties.adm0_a3==c&&f.geometry);
const FRR={'Hauts-de-France':'HDF','Grand Est':'GES',"Provence-Alpes-Côte-d'Azur":'PAC','Auvergne-Rhône-Alpes':'ARA','Nouvelle-Aquitaine':'NAQ','Occitanie':'OCC','Bourgogne-Franche-Comté':'BFC','Pays de la Loire':'PDL','Bretagne':'BRE','Normandie':'NOR','Corse':'20R','Centre-Val de Loire':'CVL','Île-de-France':'IDF'};
const ITR={"Valle d'Aosta":23,'Piemonte':21,'Lombardia':25,'Trentino-Alto Adige':32,'Liguria':42,'Emilia-Romagna':45,'Marche':57,'Veneto':34,'Friuli-Venezia Giulia':36,'Abruzzo':65,'Molise':67,'Apulia':75,'Basilicata':77,'Calabria':78,'Campania':72,'Lazio':62,'Toscana':52,'Sicily':82,'Sardegna':88,'Umbria':55};
const ESR={'Ceuta':'CE','Melilla':'ML','Foral de Navarra':'NC','País Vasco':'PV','Aragón':'AR','Cataluña':'CT','Extremadura':'EX','Andalucía':'AN','Galicia':'GA','Castilla y León':'CL','Valenciana':'VC','Murcia':'MC','Asturias':'AS','Cantabria':'CB','Canary Is.':'CN','Islas Baleares':'IB','La Rioja':'RI','Castilla-La Mancha':'CM','Madrid':'MD'};
const ENR={'North West':'NW','West Midlands':'WM','South West':'SW','North East':'NE','Yorkshire and the Humber':'YH','East Midlands':'EM','East':'E','South East':'SE','Greater London':'LDN'};
const AUX={'AU-X02~':'AU-ACT','AU-X03~':'AU-TAS'};
// groupe : [pays, identifiant de chaque morceau, précision en mètres, îles minimales en km²]
const G={US:['USA',p=>p.iso_3166_2,3500,300],DE:['DEU',p=>p.iso_3166_2,1100,20],AU:['AUS',p=>AUX[p.iso_3166_2]||p.iso_3166_2,6000,500],CA:['CAN',p=>p.iso_3166_2,9000,2500],FRD:['FRA',p=>p.iso_3166_2,900,15],EN:['GBR',p=>p.geonunit=='England'&&ENR[p.region]?'EN-'+ENR[p.region]:null,900,25],IT:['ITA',p=>'IT-'+ITR[p.region],1200,30],ES:['ESP',p=>['Ceuta','Melilla'].includes(p.region)?null:'ES-'+ESR[p.region],1500,30]};
const feats=[],qid={};
for(const g in G){const[c,id,tol,isl]=G[g];const src=of(c).filter(f=>id(f.properties)).map(f=>({type:'Feature',properties:{id:id(f.properties)},geometry:f.geometry}));
 for(const f of of(c)){const k=id(f.properties);if(k&&!qid[k]&&['US','DE','AU','CA','FRD'].includes(g)&&k==f.properties.iso_3166_2)qid[k]=f.properties.wikidataid}
 const cmd=`-i a.json snap -dissolve2 id -filter-islands min-area=${isl}km2 -simplify dp interval=${tol} keep-shapes -clean -o o.json format=geojson precision=0.001`;
 const o=JSON.parse((await ms.applyCommands(cmd,{'a.json':JSON.stringify({type:'FeatureCollection',features:src})}))['o.json']).features;
 const want=new Set(src.map(f=>f.properties.id)),got=new Set(o.filter(f=>f.geometry).map(f=>f.properties.id));for(const w of want)if(!got.has(w))console.log('PERDU',g,w);
 for(const f of o)feats.push({type:'Feature',properties:{id:f.properties.id,g},geometry:f.geometry});
 if(g=='FRD'){const reg=Object.fromEntries(of('FRA').map(f=>[f.properties.iso_3166_2,FRR[f.properties.region]]));const s=o.filter(f=>reg[f.properties.id]).map(f=>({...f,properties:{id:'FR-'+reg[f.properties.id]}}));
  const d=JSON.parse((await ms.applyCommands('-i a.json snap -dissolve2 id -o o.json format=geojson precision=0.001',{'a.json':JSON.stringify({type:'FeatureCollection',features:s})}))['o.json']).features;for(const f of d)feats.push({type:'Feature',properties:{id:f.properties.id,g:'FRR'},geometry:f.geometry})}
}
fs.writeFileSync(new URL('int/divisions.json',here),JSON.stringify({type:'FeatureCollection',features:feats}));
const n={},sz={};for(const f of feats){n[f.properties.g]=(n[f.properties.g]||0)+1;sz[f.properties.g]=(sz[f.properties.g]||0)+JSON.stringify(f).length}console.log(n,sz,fs.statSync(new URL('int/divisions.json',here)).size/1024|0,'Ko');
const sparql=async q=>{for(let i=0;i<4;i++){const r=await fetch('https://query.wikidata.org/sparql',{method:'POST',body:new URLSearchParams({query:q}),headers:{Accept:'application/sparql-results+json','User-Agent':'CarteQuestion-build/1.0 (offline quiz data build)'}});if(r.ok)return(await r.json()).results.bindings.map(b=>Object.fromEntries(Object.entries(b).map(([k,v])=>[k,v.value.replace('http://www.wikidata.org/entity/','')])));await sleep(((+r.headers.get('retry-after')||0)+3)*1000)}throw Error('wikidata')};
const CF=new URL('cache-divisions.json',here);
if(!fs.existsSync(CF)){
 const codes=feats.filter(f=>['FRR','IT','ES','CA'].includes(f.properties.g)).map(f=>`"${f.properties.id}"`).join(' ');
 const iso=await sparql(`SELECT ?i ?c WHERE{VALUES ?c{${codes}} ?i wdt:P300 ?c. FILTER NOT EXISTS{?i wdt:P576 ?x}}`);for(const r of iso)qid[r.c]=r.i;
 const en=await sparql('SELECT ?i ?l WHERE{?i wdt:P31 wd:Q48091;rdfs:label ?l FILTER(LANG(?l)="en")}');console.log('régions anglaises',en.map(r=>r.l+' '+r.i).join(', '));for(const r of en){const k=Object.keys(ENR).sort((a,b)=>b.length-a.length).find(k=>r.l.replace(/^London$/,'Greater London').includes(k));if(k)qid['EN-'+ENR[k]]=k=='Greater London'?'Q23306':r.i}
 const v=Object.values(qid).map(q=>'wd:'+q).join(' ');
 const rows=await sparql(`SELECT ?i (SAMPLE(?lf) AS ?fr) (SAMPLE(?le) AS ?en) (MAX(?p) AS ?pop) (MIN(?a) AS ?area) (SAMPLE(?cf) AS ?capf) (SAMPLE(?ce) AS ?cape) WHERE{VALUES ?i{${v}} OPTIONAL{?i rdfs:label ?lf FILTER(LANG(?lf)="fr")} OPTIONAL{?i rdfs:label ?le FILTER(LANG(?le)="en")} OPTIONAL{?i wdt:P1082 ?p} OPTIONAL{?i p:P2046/psn:P2046/wikibase:quantityAmount ?a} OPTIONAL{?i wdt:P36 ?c. OPTIONAL{?c rdfs:label ?cf FILTER(LANG(?cf)="fr")} OPTIONAL{?c rdfs:label ?ce FILTER(LANG(?ce)="en")}}} GROUP BY ?i`);
 const want=new Set(Object.values(qid)),pv={};for await(const l of readline.createInterface({input:fs.createReadStream(new URL('dl/qrank.csv.gz',here)).pipe(zlib.createGunzip())})){const i=l.indexOf(','),q=l.slice(0,i);if(want.has(q))pv[q]=+l.slice(i+1)}
 fs.writeFileSync(CF,JSON.stringify({qid,e:Object.fromEntries(rows.map(r=>[r.i,r])),pv}));
}

const W=J('cache-divisions.json'),warn=[];
// corrections relues à la main : [fr, en, chef-lieu fr, chef-lieu en, population, superficie km²]
const X={'US-NY':['État de New York','New York State'],'US-WA':['État de Washington','Washington State'],'US-DC':['Washington (D.C.)','Washington, D.C.'],'US-AK':[,,'Juneau','Juneau'],'DE-HB':['Brême','Bremen'],'AU-ACT':['Territoire de la capitale australienne','Australian Capital Territory'],'AU-VIC':[,,,,,227444],
 'ES-CL':['Castille-et-León','Castile and León','Valladolid','Valladolid'],'ES-MC':['Région de Murcie','Region of Murcia'],'ES-CN':['Îles Canaries','Canary Islands','Las Palmas / Santa Cruz de Tenerife','Las Palmas / Santa Cruz de Tenerife'],'ES-MD':['Communauté de Madrid','Community of Madrid'],'ES-RI':[,,'Logroño','Logroño'],'FR-69':[,,,,1900000,3249],'FR-91':[,,'Évry-Courcouronnes','Évry-Courcouronnes'],
 'EN-NW':['Angleterre du Nord-Ouest','North West England'],'EN-WM':['Midlands de l’Ouest','West Midlands'],'EN-SW':['Angleterre du Sud-Ouest','South West England'],'EN-NE':['Angleterre du Nord-Est','North East England'],'EN-YH':['Yorkshire-et-Humber','Yorkshire and the Humber'],'EN-EM':['Midlands de l’Est','East Midlands'],'EN-E':['Angleterre de l’Est','East of England'],'EN-SE':['Angleterre du Sud-Est','South East England'],'EN-LDN':['Grand Londres','Greater London']};
const polys=g=>g.type=='Polygon'?[g.coordinates]:g.coordinates;const bb=fs=>{const b=[1e9,1e9,-1e9,-1e9];for(const f of fs)for(const p of polys(f.geometry))for(let[x,y]of p[0]){if(x>170)x-=360;b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}return b.map(v=>+v.toFixed(2))};
const ip=JSON.parse((await ms.applyCommands('-i a.json -points inner -o o.json format=geojson precision=0.001',{'a.json':JSON.stringify({type:'FeatureCollection',features:feats})}))['o.json']).features;const PT=Object.fromEntries(ip.map(f=>[f.properties.id,f.geometry.coordinates]));
const F=Object.fromEntries(feats.map(f=>[f.properties.id,f])),ids=g=>feats.filter(f=>f.properties.g==g).map(f=>f.properties.id);
const OM=['FR-GP','FR-MQ','FR-GF','FR-RE','FR-YT'];const reg2=Object.fromEntries(of('FRA').map(f=>[f.properties.iso_3166_2,FRR[f.properties.region]]));const metro=ids('FRD').filter(x=>!OM.includes(x));
const BOX={US:[-125,24.5,-66.5,49.5],DE:bb(ids('DE').map(i=>F[i])),AU:[112.9,-43.8,153.8,-10.5],CA:[-141,42,-52.6,74],FRR:bb(ids('FRR').map(i=>F[i])),FRD:bb(metro.map(i=>F[i])),EN:bb(ids('EN').map(i=>F[i])),IT:bb(ids('IT').map(i=>F[i])),ES:[-9.4,35.9,4.4,43.9]};
const px=(b,w=330,h=390)=>{const y=l=>Math.log(Math.tan(Math.PI/4+l*Math.PI/360))*180/Math.PI;return Math.min(w/(b[2]-b[0]),h/(y(b[3])-y(b[1])))};
const adm=[];for(const g of Object.keys(BOX)){const l=ids(g).map(id=>{const e=W.e[W.qid[id]]||{},x=X[id]||[];const o={id,g,n:{fr:x[0]||e.fr,en:x[1]||e.en},pt:PT[id],pop:x[4]||Math.round(+e.pop),area:x[5]||Math.round(e.area/1e6),pv:W.pv[W.qid[id]]||(id=='ES-IB'?2e6:0)};const cf=x[2]||e.capf,ce=x[3]||e.cape;if(cf&&g!='EN')o.cap={fr:cf,en:ce||cf};
  if(g=='FRD'){o.no=id.slice(3).replace('GP','971').replace('MQ','972').replace('GF','973').replace('RE','974').replace('YT','976');if(reg2[id])o.up='FR-'+reg2[id]}
  const b=bb([F[id]]),k=px(BOX[g]),big=Math.sqrt(o.area)/111*k;o.small=OM.includes(id)&&id!='FR-GF'||(big<5&&!['FR-91','FR-92','FR-93','FR-94','FR-95'].includes(id));if(!o.n.fr||!o.n.en||!(o.pop>0)||!(o.area>0)||!o.pt||!o.pv)warn.push(id+' '+JSON.stringify(o));return o});
 l.sort((a,b)=>b.pv-a.pv).forEach((o,i)=>{o.r=+(i/(l.length-1)).toFixed(3);delete o.pv;if(!o.small)delete o.small});adm.push(...l)}
const up=(...r)=>metro.filter(i=>r.includes(reg2[i])),us=s=>s.split(' ').map(x=>'US-'+x),all=(...g)=>g.flatMap(x=>x=='FRD'?metro:ids(x));
const Z=[
 // une seule zone : la métropole au départ, la carte se déplace pour l'outre-mer
 ['dept','fr-metro','France','France','w',[...metro,...OM],BOX.FRD],
 ['usa','us-tout','Tous les États','All states','w',ids('US'),BOX.US],
 ['usa','us-ne','Nord-Est','Northeast','c',us('ME NH VT MA RI CT NY NJ PA')],['usa','us-mw','Midwest','Midwest','c',us('OH MI IN IL WI MN IA MO ND SD NE KS')],['usa','us-sud','Sud','South','c',us('DE MD DC VA WV NC SC GA FL KY TN MS AL OK TX AR LA')],['usa','us-ouest','Ouest','West','c',us('ID MT WY NV UT CO AZ NM AK WA OR CA HI'),[-170,18.5,-102,71]],
 ['mix','mx-tout','Tout mélangé','Everything','w',all('US','DE','AU','CA','FRR','FRD','EN','IT','ES'),[-141,-44,154,72]],
 ['mix','mx-europe','Europe','Europe','c',all('DE','FRR','FRD','EN','IT','ES'),[-9.5,36,18.6,55.8]],['mix','mx-am','Amérique du Nord','North America','c',all('US','CA'),[-141,24.5,-52.6,72]],
 ['mix','mx-de','Allemagne','Germany','s',ids('DE')],['mix','mx-frr','Régions françaises','French regions','s',ids('FRR')],['mix','mx-en','Angleterre','England','s',ids('EN')],['mix','mx-it','Italie','Italy','s',ids('IT')],['mix','mx-es','Espagne','Spain','s',ids('ES'),BOX.ES],['mix','mx-ca','Canada','Canada','s',ids('CA'),BOX.CA],['mix','mx-au','Australie','Australia','s',ids('AU'),BOX.AU]];
const zones=Z.map(([mode,id,fr,en,kind,m,b])=>({id,mode,kind,n:{fr,en},b:b||bb(m.map(i=>F[i])),m}));
fs.writeFileSync(new URL('../app/src/data/divisions.json',here),JSON.stringify({adm,zones,boxes:BOX}));fs.copyFileSync(new URL('int/divisions.json',here),new URL('sortie/divisions.json',here));
// silhouettes des zones
const T=J('sortie/monde.json').features,my=l=>-Math.log(Math.tan(Math.PI/4+l*Math.PI/360))*180/Math.PI,sil={};const HID={US:'USA',DE:'DEU',AU:'AUS',CA:'CAN',FRD:'FRA',FRR:'FRA',IT:'ITA',ES:'ESP'};
for(const z of zones){const b=z.b,x0=b[0],y0=my(b[3]),w=b[2]-b[0],h=my(b[1])-y0,s=100/Math.max(w,h),mg=Math.max(w,h)*.6,set=new Set(z.m);const gs=new Set(adm.filter(a=>set.has(a.id)).map(a=>a.g));if(gs.has('FRR')&&gs.has('FRD'))gs.delete('FRD');const hid=new Set([...gs].map(g=>HID[g]));
 let on='',off='';const add=(f,isOn)=>{for(const p of polys(f.geometry)){const r=p[0].map(([x,y])=>[x,my(Math.max(-60,Math.min(82,y)))]),xs=r.map(q=>q[0]),ys=r.map(q=>q[1]);if(Math.max(...xs)<x0-mg||Math.min(...xs)>b[2]+mg||Math.max(...ys)<y0-mg||Math.min(...ys)>y0+h+mg)continue;
  let d='',X0=null,Y0=null,c=0;for(const[x,y]of r){const X=(x-x0)*s,Y=(y-y0)*s;if(X0==null||Math.hypot(X-X0,Y-Y0)>(isOn?.5:.9)){d+=(d?'L':'M')+X.toFixed(1)+' '+Y.toFixed(1);X0=X;Y0=Y;c++}}if(c>2)isOn?on+=d+'Z':off+=d+'Z'}};
 for(const f of T)if(!hid.has(f.properties.id))add(f,false);for(const f of feats)if(gs.has(f.properties.g))add(f,set.has(f.properties.id));
 sil[z.id]={w:+(w*s).toFixed(1),h:+(h*s).toFixed(1),on,off,pts:[]}}
fs.writeFileSync(new URL('sortie/silhouettes-zones.json',here),JSON.stringify(sil));
console.log('divisions',adm.length,'zones',zones.map(z=>z.id+':'+z.m.length).join(' '),'\npetits',adm.filter(a=>a.small).map(a=>a.id).join(' '),'\nà vérifier',warn.join('\n')||'rien');for(const g of Object.keys(BOX))console.log(g,adm.filter(a=>a.g==g).slice(0,4).map(a=>a.n.fr).join(', '),'…',adm.filter(a=>a.g==g).slice(-3).map(a=>a.n.fr).join(', '));
