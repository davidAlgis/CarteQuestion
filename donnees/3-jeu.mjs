// Assemble les données finales de l'application
import fs from 'fs';import {createRequire} from 'module';import {REG,MEMB} from './regions.mjs';import SOVL from './contestes.mjs';
const req=createRequire(new URL('../app/package.json',import.meta.url));const wc=req('world-countries'),sharp=req('sharp'),ms=req('mapshaper');
const J=f=>JSON.parse(fs.readFileSync(new URL(f,import.meta.url)));const OUT=new URL('sortie/',import.meta.url);
const {iso,cur,riv,EN,M,pv}=J('wiki.json'),W=J('int/monde.json'),SG=J('int/contestes.json');
const cap1=s=>s?s[0].toUpperCase()+s.slice(1):s;const r2=n=>+n.toFixed(2);
const inR=(p,r)=>{let k=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>p[1])!=(r[j][1]>p[1])&&p[0]<(r[j][0]-r[i][0])*(p[1]-r[i][1])/(r[j][1]-r[i][1])+r[i][0])k=!k;return k};
const polys=g=>g.type=='Polygon'?[g.coordinates]:g.coordinates;
const bx=new Map(W.features.map(f=>{const b=[1e9,1e9,-1e9,-1e9];for(const p of polys(f.geometry))for(const[x,y]of p[0]){b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}return[f,b]}));
const where=p=>{for(const[f,b]of bx)if(p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3]&&polys(f.geometry).some(q=>inR(p,q[0])))return f.properties.id;return null};
const near=p=>{let id=where(p);for(let r=.1;!id&&r<.8;r+=.1)for(let a=0;a<6.28&&!id;a+=.52)id=where([p[0]+r*Math.cos(a),p[1]+r*Math.sin(a)]);return id};
const area=r=>{let s=0;for(let i=1;i<r.length;i++)s+=(r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1]);return Math.abs(s/2)};
const ring=f=>polys(f.geometry).map(p=>p[0]).sort((a,b)=>area(b)-area(a))[0];
const inner=f=>{const r=ring(f),b=[Math.min(...r.map(q=>q[0])),Math.min(...r.map(q=>q[1])),Math.max(...r.map(q=>q[0])),Math.max(...r.map(q=>q[1]))];let best=null,bd=-1;
 for(let i=1;i<14;i++)for(let j=1;j<14;j++){const p=[b[0]+(b[2]-b[0])*i/14,b[1]+(b[3]-b[1])*j/14];if(!inR(p,r))continue;const d=Math.min(...r.map(q=>Math.hypot(q[0]-p[0],q[1]-p[1])));if(d>bd){bd=d;best=p}}
 return (best||[(b[0]+b[2])/2,(b[1]+b[3])/2]).map(x=>+x.toFixed(3))};
const rank=(l,key='r',v=x=>x._v)=>{const s=[...l].sort((a,b)=>v(b)-v(a));s.forEach((x,i)=>x[key]=+(i/Math.max(1,s.length-1)).toFixed(3));return l};
EN.Q55={fr:'Pays-Bas',en:'Netherlands',pop:17940000,sl:380};
// --- pays
const P=JSON.parse(fs.readFileSync(new URL('ne/ne_10m_populated_places.geojson',import.meta.url))).features;
const byIso={};for(const x of iso){const e=EN[x.i];if(e&&(!byIso[x.c]||e.sl>byIso[x.c].sl))byIso[x.c]={...e,q:x.i}}
byIso.NLD={...EN.Q55,q:'Q55'};const capP=P.filter(f=>/^Admin-0 capital/.test(f.properties.FEATURECLA));const norm=s=>(s||'').normalize('NFD').replace(/[^a-zA-Z]/g,'').toLowerCase();
const CAPFIX={ZAF:'Pretoria',BOL:'Sucre',NLD:'Amsterdam',LKA:'Colombo',PSE:null,NRU:null,KAZ:'Astana',BDI:'Gitega'};
const CAPN={PSE:['Ramallah (siège administratif)','Ramallah (administrative seat)'],SMR:['Saint-Marin','San Marino'],MNG:['Oulan-Bator','Ulaanbaatar'],PLW:['Ngerulmud','Ngerulmud'],SWZ:['Mbabane','Mbabane'],NRU:['Yaren','Yaren'],KAZ:['Astana','Astana'],BDI:['Gitega','Gitega'],LKA:['Sri Jayawardenepura Kotte','Sri Jayawardenepura Kotte'],USA:['Washington','Washington, D.C.'],GNQ:['Malabo','Malabo']};
const CURFIX={FSM:['USD'],BGR:['EUR'],HRV:['EUR'],PSE:['ILS'],ZWE:['ZWG'],SLE:['SLE'],PAN:['PAB','USD'],BTN:['BTN'],KHM:['KHR'],LSO:['LSL'],NAM:['NAD'],SWZ:['SZL'],TLS:['USD'],CUB:['CUP'],BHS:['BSD'],TUV:['AUD'],KIR:['AUD'],BLR:['BYN'],MRT:['MRU'],STP:['STN'],SLV:['USD'],URY:['UYU'],HTI:['HTG'],CHE:['CHF'],BIH:['BAM'],LBR:['LRD'],MMR:['MMK']};
const NFIX={PLW:['Palaos','Palau'],SAU:['Arabie saoudite','Saudi Arabia'],CPV:['Cap-Vert','Cape Verde'],COD:['République démocratique du Congo','DR Congo'],COG:['République du Congo','Republic of the Congo'],FSM:['Micronésie','Micronesia'],CZE:['Tchéquie','Czechia'],MKD:['Macédoine du Nord','North Macedonia'],GEO:['Géorgie','Georgia'],TUR:['Turquie','Turkey'],PSE:['Palestine','Palestine'],VAT:['Vatican','Vatican City'],MMR:['Birmanie','Myanmar'],SWZ:['Eswatini','Eswatini'],BLR:['Biélorussie','Belarus'],CIV:['Côte d’Ivoire','Ivory Coast'],USA:['États-Unis','United States'],CHN:['Chine','China'],NLD:['Pays-Bas','Netherlands'],DNK:['Danemark','Denmark'],IRL:['Irlande','Ireland'],GMB:['Gambie','The Gambia'],BHS:['Bahamas','The Bahamas']};
const F=new Map(W.features.map(f=>[f.properties.id,f]));const warn=[];
const countries=MEMB.monde.map(id=>{const w=wc.find(c=>c.cca3==id),e=byIso[id];if(!e){warn.push('sans wikidata '+id)}
 const cn=CAPFIX[id]!==undefined?CAPFIX[id]:w.capital[0];const pl=cn&&(capP.find(f=>[f.properties.NAME,f.properties.NAME_EN,f.properties.NAMEASCII].some(n=>norm(n)==norm(cn)))||P.find(f=>norm(f.properties.NAME)==norm(cn)&&near(f.geometry.coordinates)==id));
 const ce=pl&&EN[pl.properties.WIKIDATAID];const cap=CAPN[id]||[ce?.fr||pl?.properties.NAME_FR||cn,ce?.en||cn];if(!CAPN[id]&&!pl)warn.push('capitale '+id+' '+cn);
 const n=NFIX[id]||[w.translations.fra.common,w.name.common];const c=CURFIX[id]||Object.keys(w.currencies).slice(0,1);
 const f=F.get(id);return{id,n:{fr:n[0].replace(/'/g,'’'),en:n[1]},cap:{fr:cap[0].replace(/'/g,'’'),en:cap[1]},pop:e?.pop||0,area:w.area,cur:c,pt:w.area<9000||['MDV','KIR'].includes(id)?inner(f):inner(f),small:w.area<7000,_v:pv[e?.q]||0,_c:pv[pl?.properties.WIKIDATAID]||0}});
// notoriété : consultations, tempérées par la population (gomme les pics d'actualité)
rank(countries,'_p',x=>x.pop);rank(countries,'_q');rank(countries,'_k',x=>x._c);rank(countries,'r',x=>-(.65*x._q+.35*x._p));rank(countries,'rc',x=>-(.5*x._k+.5*x.r));for(const c of countries){delete c._p;delete c._q;delete c._k}
// --- devises
const dn={fr:new Intl.DisplayNames('fr',{type:'currency'}),en:new Intl.DisplayNames('en',{type:'currency'})};const CN={ZWG:['Zimbabwe Gold','Zimbabwe Gold'],XOF:['Franc CFA (Afrique de l’Ouest)','West African CFA franc'],XAF:['Franc CFA (Afrique centrale)','Central African CFA franc'],XCD:['Dollar des Caraïbes orientales','East Caribbean dollar']};
const codes=[...new Set(countries.flatMap(c=>c.cur))];const sym={};for(const w of wc)for(const k in w.currencies)sym[k]=w.currencies[k].symbol;
const currencies=rank(codes.map(k=>{const it=cur.filter(x=>x.c==k).map(x=>pv[x.i]||0);return{id:k,n:{fr:cap1(CN[k]?.[0]||dn.fr.of(k)).replace(/'/g,'’'),en:cap1(CN[k]?.[1]||dn.en.of(k))},sym:sym[k]||'',co:countries.filter(c=>c.cur.includes(k)).map(c=>c.id),_v:Math.max(0,...it)}}));
// question sans l'adjectif de nationalité quand le nom suffit (yen, zloty…) ; sinon nom complet
const QF={BAM:['Mark convertible','Convertible mark'],ILS:['Shekel','Shekel'],CNY:['Yuan','Yuan'],NIO:['Córdoba','Córdoba'],GBP:['Livre sterling','Pound sterling'],BOB:['Boliviano','Boliviano'],VES:['Bolivar','Bolívar'],GHS:['Cédi','Cedi'],ZWG:['ZiG','ZiG'],XOF:0,XAF:0,XCD:0,USD:['Dollar américain','US dollar']};
const f1=c=>c.n.fr.split(' ')[0],e1=c=>c.n.en.split(' ').at(-1);
for(const c of currencies){const u=currencies.filter(o=>f1(o)==f1(c)).length==1&&currencies.filter(o=>e1(o)==e1(c)).length==1;const o=QF[c.id];c.q=o?{fr:o[0],en:o[1]}:u&&o===undefined?{fr:f1(c),en:e1(c)}:c.n}
console.log('QDEV',currencies.map(c=>c.q.fr+'|'+c.q.en).join(', '));
// --- fleuves
const RN=JSON.parse(fs.readFileSync(new URL('ne/ne_10m_rivers_lake_centerlines.geojson',import.meta.url))).features.filter(f=>f.geometry&&f.properties.scalerank<=8&&/River|Lake Centerline/.test(f.properties.featurecla));
// Natural Earth nomme « Paraná » tout le cours du Paraguay : on coupe au confluent
for(const f of [...RN])if(f.properties.name=='Paraná'){const ls=f.geometry.type=='LineString'?[f.geometry.coordinates]:f.geometry.coordinates;const l=ls.find(l=>l.some(p=>p[1]>-16));if(l){if(l[0][1]<l.at(-1)[1])l.reverse();let k=0,b=1e9;l.forEach((p,i)=>{const d=Math.hypot(p[0]+58.6,p[1]+27.28);if(d<b){b=d;k=i}});f.geometry={type:'MultiLineString',coordinates:[...ls.filter(x=>x!==l),l.slice(k)]};RN.push({properties:{...f.properties,name:'Paraguay',name_en:'Paraguay'},geometry:{type:'LineString',coordinates:l.slice(0,k+1)}});console.log('confluent à',b.toFixed(2),'deg')}}
const CONT=['afrique','amnord','amsud','asie','europe','oceanie'];const cl=s=>norm((s||'').replace(/\b(river|rivière|fleuve|rio|río|the)\b/gi,'').replace(/\(.*\)/,''));
const lab={};for(const q of riv){const e=EN[q];if(!e||!e.fr)continue;for(const n of new Set([cl(e.en),cl(e.fr),cl(e.we)]))(lab[n]??=[]).push(q)}
const AL={Mosel:'Moselle',Maas:'Meuse',Amazonas:'Amazon',Yenisey:'Yenisei',Rhein:'Rhine',Dicle:'Tigris','Fırat':'Euphrates',Firat:'Euphrates','Al Furat':'Euphrates',Dnepre:'Dnieper','Severnaya Dvina':'Northern Dvina','Zapadnaya Dvina':'Daugava','Mountain Nile':'White Nile','Albert Nile':'White Nile',Abay:'Blue Nile',Tajo:'Tagus',Drau:'Drava',Duero:'Douro','Huang':'Yellow',Tisa:'Tisza',Ertis:'Irtysh',Ergun:'Argun',Sungari:'Songhua','Japurá':'Caquetá',Dihang:'Brahmaputra',Barwon:'Darling',Cubango:'Okavango',Nu:'Salween',Benue:'Bénoué'};
const sk=n=>n.replace(/[^\x20-\x7e]/g,'');const AS={'Rhne':'Rhône','Mahna Nad':'Mahanadi','Pnuco':'Pánuco','Glma':'Glomma','Gta lv':'Göta','Olenk':'Olenyok','Ro Grande de Santiago':'Río Grande de Santiago'};
const wdco=J('cache-rivpays.json');const g={};
for(const f of RN){let n=f.properties.name_en||f.properties.name;if(!n)continue;n=/^Kiz.lirmak$/.test(n)?'Kızılırmak':AL[n]||AS[sk(n).trim()]||n;const L=f.geometry.type=='LineString'?[f.geometry.coordinates]:f.geometry.coordinates;for(const l of L){const m=near(l[l.length>>1]);if(!m)continue;const ct=['RUS','TUR','KAZ'].includes(m)?(l[0][0]>60||m!='RUS'?'asie':'europe'):CONT.find(c=>MEMB[c].includes(m))||'x';(g[cl(n)+'|'+ct]??={n,ct,L:[]}).L.push(l)}}
const RFIX={};const found={};
for(const k in g){const o=g[k],cnt={};let t=0;for(const l of o.L)for(let i=0;i<l.length;i+=Math.max(1,l.length>>5)){const c=near(l[i]);if(c){cnt[c]=(cnt[c]||0)+1;t++}}
 const cs=Object.keys(cnt).filter(c=>MEMB.monde.includes(c)&&cnt[c]/t>.02).sort((a,b)=>cnt[b]-cnt[a]);
 const cand=RFIX[k]?[RFIX[k]]:(lab[k.split('|')[0]]||[]).filter(q=>(wdco[q]||[]).some(c=>cs.includes(c)));const q=cand.sort((a,b)=>(pv[b]||0)-(pv[a]||0))[0];if(!q)continue;
 const reg=[...CONT,...Object.keys(MEMB).filter(x=>x.includes('-'))].filter(R=>cs.filter(c=>MEMB[R].includes(c)).reduce((a,c)=>a+cnt[c],0)/t>=.12||(cs[0]&&MEMB[R].includes(cs[0])));
 const e=found[q];if(e){e.L.push(...o.L);e.co=[...new Set([...e.co,...cs])];e.reg=[...new Set([...e.reg,...reg])]}else found[q]={L:[...o.L],co:cs,reg,ne:o.n}}
// compléments européens (identifiants Wikidata fournis) : seulement les plus consultés
const EU=JSON.parse(fs.readFileSync(new URL('ne/ne_10m_rivers_europe.geojson',import.meta.url))).features.filter(f=>f.geometry&&f.properties.wikidataid);const eu={};
for(const f of EU){const q=f.properties.wikidataid;if(!EN[q]||found[q])continue;const L=f.geometry.type=='LineString'?[f.geometry.coordinates]:f.geometry.coordinates;(eu[q]??=[]).push(...L)}
for(const q of Object.keys(eu).sort((a,b)=>(pv[b]||0)-(pv[a]||0)).slice(0,45)){const cnt={};for(const l of eu[q])for(let i=0;i<l.length;i+=Math.max(1,l.length>>4)){const c=near(l[i]);if(c)cnt[c]=(cnt[c]||0)+1}const t=Object.values(cnt).reduce((a,b)=>a+b,0),cs=Object.keys(cnt).filter(c=>MEMB.monde.includes(c)&&cnt[c]/t>.03).sort((a,b)=>cnt[b]-cnt[a]);
 found[q]={L:eu[q],co:cs,reg:[...CONT,...Object.keys(MEMB).filter(x=>x.includes('-'))].filter(R=>cs.some(c=>MEMB[R].includes(c)&&cnt[c]/t>.12)),ne:EN[q].en}}
// tracés trop courts : compléter avec les fichiers régionaux
const kml=L=>L.reduce((a,l)=>{for(let i=1;i<l.length;i++)a+=111.2*Math.hypot((l[i][0]-l[i-1][0])*Math.cos(l[i][1]*Math.PI/180),l[i][1]-l[i-1][1]);return a},0);
const NA=JSON.parse(fs.readFileSync(new URL('ne/ne_10m_rivers_north_america.geojson',import.meta.url))).features.filter(f=>f.geometry&&f.properties.wikidataid);
for(const f of [...EU,...NA]){const q=f.properties.wikidataid,o=found[q];if(!o||!EN[q].len)continue;o.k0??=kml(o.L);if(o.k0<EN[q].len*.4)o.L.push(...(f.geometry.type=='LineString'?[f.geometry.coordinates]:f.geometry.coordinates))}
// Saint-Laurent : quasi absent de Natural Earth, tracé simplifié de Kingston à Rimouski
for(const q in found)if(/Saint-Laurent$/.test(EN[q].fr))found[q].L=[[[-76.4,44.2],[-75.7,44.58],[-75.3,44.85],[-74.7,45],[-74.1,45.25],[-73.55,45.45],[-73.4,45.75],[-73.1,46.07],[-72.5,46.34],[-71.9,46.6],[-71.2,46.82],[-70.7,47.05],[-70.1,47.55],[-69.6,48.1],[-68.9,48.4],[-68.5,48.55]]];
const LMIN={'fleuve Saint-Laurent':600};for(const q in found){const e=EN[q],n=LMIN[e.fr]||e.len;const k=kml(found[q].L);if(n&&k<n*.3){console.log('incomplet',e.fr,Math.round(k),n);delete found[q]}}
const LFIX={'Fleuve Fraser':1375,'Kentucky':417,'Colorado (Argentine)':1114};const KEEP=/^(Fleuve (Jaune|Rouge)|Rivière (Rouge|Noire|des |de ))/;
const DROP=/canal|calédonien|geba/i;
let rivers=Object.entries(found).map(([q,o])=>{const e=EN[q],m=e.mouth&&M[e.mouth],l=[...o.L].sort((a,b)=>b.length-a.length)[0];const c=s=>{s=cap1((s||'').replace(/ \(.*\)/,'').replace(/'/g,'’').replace(/Rivièrer/i,'Rivière'));return KEEP.test(s)?s:cap1(s.replace(/^(Fleuve|Rivière) /,''))};
 return{id:q,n:{fr:c(e.fr),en:c(e.en)},len:LFIX[e.fr]||(e.fr=='fleuve Fraser'||e.fr=='Fraser'?1375:e.len)||null,mouth:m?.fr&&m?.en?{fr:c(m.fr),en:c(m.en)}:null,co:o.co,reg:o.reg,pt:l[l.length>>1].slice(0,2).map(r2),_v:pv[q]||0,L:o.L}}).filter(r=>r.co.length&&!DROP.test(r.n.fr)&&(!r.len||r.len>=120));
rivers=rivers.sort((a,b)=>b._v-a._v).slice(0,360);
// homonymes fusionnés par Natural Earth : on ne garde que le bon cours d'eau [test sur le 1er point, pays, régions]
const GEO={'San Juan':[p=>p[1]>30,['USA'],['amnord','am-sept']],'Rivière Rouge':[p=>p[1]<40,['USA'],['amnord','am-sept']],'Drave':[p=>p[0]>0,['AUT','SVN','HRV','HUN','ITA'],['europe','eu-ouest','eu-sud']],'Rio Negro':[p=>p[1]>-6,['BRA','COL','VEN'],['amsud']],'Morava':[p=>p[1]>47,['CZE','SVK','AUT'],['europe','eu-est']],'Han':[p=>p[0]>120,['KOR'],['asie','as-est']]};
for(const r of rivers){const G=GEO[r.n.fr];if(G){const L=r.L.filter(l=>G[0](l[l.length>>1]));if(L.length)r.L=L;else warn.push('GEO vide '+r.n.fr);r.co=G[1];r.reg=G[2]}r.pt=[...r.L].sort((a,b)=>b.length-a.length)[0].map(p=>p.slice(0,2).map(r2)).at(r.L.reduce((m,l)=>Math.max(m,l.length),0)>>1)}
const nm=id=>countries.find(c=>c.id==id).n;const uniq=(l,co)=>{for(const L of ['fr','en']){const c={};l.forEach(x=>(c[x.n[L]]??=[]).push(x));for(const g of Object.values(c))if(g.length>1)for(const x of g)x.n={...x.n,[L]:`${x.n[L]} (${nm(co(x))[L]})`}}};uniq(rivers,r=>r.co[0]);
rank(rivers);
let o=await ms.applyCommands('-i r.json -simplify weighted 22% keep-shapes -o f.json format=geojson precision=0.01',{'r.json':JSON.stringify({type:'FeatureCollection',features:rivers.map(r=>({type:'Feature',properties:{id:r.id},geometry:{type:'MultiLineString',coordinates:r.L}}))})});
fs.writeFileSync(new URL('fleuves.json',OUT),o['f.json']);if(process.argv[2]=='v'){const km=l=>{let s=0;for(let i=1;i<l.length;i++)s+=111.2*Math.hypot((l[i][0]-l[i-1][0])*Math.cos(l[i][1]*Math.PI/180),l[i][1]-l[i-1][1]);return s};console.log('LONG',rivers.map(r=>[r.n.fr,Math.round(r.L.reduce((a,l)=>a+km(l),0)),r.len]).filter(x=>x[2]&&(x[1]>x[2]*1.25||x[1]<x[2]*.25)).map(x=>x.join('/')).join('; '))}rivers.forEach(r=>delete r.L);
// --- villes
const seen=new Set();let cities=P.filter(f=>{const p=f.properties;return p.WIKIDATAID&&EN[p.WIKIDATAID]&&pv[p.WIKIDATAID]&&!/^Admin-0 capital/.test(p.FEATURECLA)&&!seen.has(p.WIKIDATAID)&&seen.add(p.WIKIDATAID)})
 .map(f=>{const p=f.properties,e=EN[p.WIKIDATAID];return{id:p.WIKIDATAID,n:{fr:cap1(e.fr||p.NAME_FR),en:cap1(e.en||p.NAME_EN)},co:near(f.geometry.coordinates),pop:e.pop||p.POP_MAX,pt:f.geometry.coordinates.slice(0,2).map(x=>+x.toFixed(3)),_v:pv[p.WIKIDATAID]}})
 .filter(c=>MEMB.monde.includes(c.co)&&c.n.fr&&!countries.some(k=>k.cap.fr==c.n.fr&&k.id==c.co)).sort((a,b)=>b._v-a._v);
const caps=countries.map(c=>c.cap.fr);const kept=[],per={};for(const c of cities){if(kept.some(k=>Math.hypot((k.pt[0]-c.pt[0])*Math.cos(c.pt[1]*Math.PI/180),k.pt[1]-c.pt[1])<.4))continue;per[c.co]=(per[c.co]||0)+1;if(per[c.co]>40||(kept.length>750&&per[c.co]>5))continue;kept.push(c)}
uniq(kept,c=>c.co);cities=rank(kept);
// --- lieux contestés
const SF=new Map(SG.features.map(f=>[f.properties.id,f]));const two=s=>s?(([fr,en])=>({fr,en}))(s.split('|')):undefined;
const sovs=SOVL.map(([id,fr,en,reg,c,d,fl,i1,i2])=>{const f=SF.get(id);if(!f)warn.push('forme absente '+id);const b=polys(f.geometry).reduce((a,p)=>a+area(p[0]),0);return{id,n:{fr,en},reg:['monde',...reg.split(' ')],pt:inner(f),small:b<1.2,flag:!!fl,cap:two(c),cur:two(d),info:{fr:i1,en:i2}}});
// --- drapeaux
const flags={};const png=async(p)=>(await sharp(p,{density:120}).resize(180,120,{fit:'fill'}).png({palette:true,colours:48,effort:10}).toBuffer()).toString('base64');
const fi=c=>req.resolve('flag-icons/package.json').replace('package.json',`flags/4x3/${c}.svg`);const own=c=>new URL(`drapeaux/${c}.svg`,import.meta.url);
for(const c of countries)flags[c.id]=await png(fs.readFileSync(fi(wc.find(w=>w.cca3==c.id).cca2.toLowerCase())));
for(const s of SOVL)if(s[6])flags[s[0]]=await png(fs.readFileSync(s[6]==s[0]?own(s[6]):fi(s[6])));
// --- silhouettes : points des petits pays
const sil=J('int/silhouettes.json');const my=l=>-Math.log(Math.tan(Math.PI/4+l*Math.PI/360))*180/Math.PI;
for(const[id,,,,b]of REG){const s=100/Math.max(b[2]-b[0],my(b[1])-my(b[3]));sil[id].pts=id=='monde'?[]:countries.filter(c=>c.small&&MEMB[id].includes(c.id)).map(c=>[+(((c.pt[0]<b[0]-20?c.pt[0]+360:c.pt[0])-b[0])*s).toFixed(1),+((my(c.pt[1])-my(b[3]))*s).toFixed(1)])}
const strip=l=>l.map(({_v,_c,...x})=>x);const wr=(n,d)=>{fs.writeFileSync(new URL(n,OUT),JSON.stringify(d));console.log(n,(fs.statSync(new URL(n,OUT)).size/1024|0)+' Ko')};
wr('../../app/src/data/game.json',{regions:REG.map(([id,fr,en,k,b])=>({id,n:{fr,en},kind:k||'w',b,m:MEMB[id]})),countries:strip(countries),currencies:strip(currencies),rivers:strip(rivers),cities:strip(cities),sovs});
wr('flags.json',flags);wr('silhouettes.json',sil);wr('monde.json',W);wr('contestes.json',SG);
console.log('AVERT',warn.join('; ')||'aucun');console.log('pays',countries.length,'devises',currencies.length,'fleuves',rivers.length,'villes',cities.length,'contestes',sovs.length);
const top=(l,a,b)=>[...l].sort((x,y)=>x.r-y.r).slice(a,b).map(x=>x.n.fr).join(', ');
console.log('PAYS+',top(countries,0,12),'\nPAYS-',top(countries,-12));console.log('CAP',countries.map(c=>c.id+':'+c.cap.fr).join(' '));console.log('DEV',currencies.map(c=>c.n.fr+'='+c.co.length).join(', '));console.log('FL',[...rivers].sort((a,b)=>a.r-b.r).map(r=>`${r.n.fr}(${r.len},${r.co.slice(0,3)})`).join(', '));console.log('V+',top(cities,0,40),'\nV-',top(cities,-20));
for(const R of REG)console.log(R[0],'pays',MEMB[R[0]].length,'fl',rivers.filter(r=>R[0]=='monde'||r.reg.includes(R[0])).length,'v',cities.filter(c=>MEMB[R[0]].includes(c.co)).length,'sov',sovs.filter(s=>s.reg.includes(R[0])).length);
if(process.argv[2]=='v'){const m=new Set(Object.values(found).map(o=>cl(o.ne)));const u={};for(const k in g){const sr=Math.min(...RN.filter(f=>cl(f.properties.name_en||f.properties.name)==k.split('|')[0]).map(f=>f.properties.scalerank));if(!m.has(k.split('|')[0])&&sr<=6)u[g[k].n+'|'+g[k].ct]=sr}console.log('NON APPARIES',Object.keys(u).join(', '));
for(const [n,l] of [['fl',rivers],['v',cities],['cur',currencies]])for(const L of ['fr','en']){const c={};l.forEach(x=>(c[x.n[L]]??=[]).push(x.co));console.log('DOUBLONS',n,L,Object.entries(c).filter(e=>e[1].length>1).map(e=>e[0]+':'+e[1].map(String).join('/')).join(' ; '))}
for(const i of ['NLD','PSE','DNK','GNB'])console.log(i,byIso[i]?.q,byIso[i]?.fr,byIso[i]?.pop,byIso[i]?.sl);for(const n of ['Amazon River','Yenisei','Yenisey','Moselle','Meuse','Marne','Neman','Amazon'])console.log(n,riv.filter(q=>[EN[q]?.en,EN[q]?.we].includes(n)))}

if(process.argv[2]=='v'){console.log('NOMS',countries.map(c=>c.n.fr+'/'+c.n.en).join(', '));console.log('MEU',[...new Set(RN.map(f=>f.properties.name).filter(n=>/^(M|N)(eu|aa|os|ar|ie|em|e)/.test(n||'')))].join());console.log('RC',[...countries].sort((a,b)=>a.rc-b.rc).map(c=>c.cap.fr).slice(0,25).join())}
