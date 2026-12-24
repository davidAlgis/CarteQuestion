// Natural Earth -> monde.json, contestes.json
import fs from 'fs';import {createRequire} from 'module';import {MEMB} from './regions.mjs';
const ms=createRequire(new URL('../app/package.json',import.meta.url))('mapshaper');
const rd=f=>JSON.parse(fs.readFileSync(new URL('ne/'+f+'.geojson',import.meta.url)));
for(const d of ['int/','sortie/','../app/src/data/'])fs.mkdirSync(new URL(d,import.meta.url),{recursive:true});
const wr=(n,d)=>fs.writeFileSync(new URL('int/'+n,import.meta.url),typeof d=='string'?d:JSON.stringify(d));
const FIX={PSX:'PSE',KOS:'XKX',SDS:'SSD',SAH:'ESH'};
const C=rd('ne_10m_admin_0_countries_fra'),D=rd('ne_10m_admin_0_disputed_areas');
const by=(...c)=>D.features.filter(f=>c.includes(f.properties.BRK_A3));
const F=(id,fs)=>fs.map(f=>({type:'Feature',properties:{id},geometry:f.geometry}));
const fc=f=>({type:'FeatureCollection',features:f});
const drop=new Set(['ATA','PGA','SCR','ESB','WSB','USG','BRI']);
const base=C.features.filter(f=>!drop.has(f.properties.ADM0_A3)&&f.properties.ADM0_A3!='SAH').flatMap(f=>F(FIX[f.properties.ADM0_A3]||f.properties.ADM0_A3,[f]));
const run=async(cmd,inp)=>{const o=await ms.applyCommands(cmd,inp);return Object.fromEntries(Object.entries(o).map(([k,v])=>[k,JSON.parse(v)]))};
const sah=F('ESH',by('B19','B28')),gol=F('SYR',by('B16','B49'));
let o=await run('-i a.json -erase b.json -o a2.json format=geojson',{'a.json':JSON.stringify(fc(base)),'b.json':JSON.stringify(fc([...sah,...gol]))});
const all=[...o['a2.json'].features,...sah,...gol];
o=await run('-i a.json snap -dissolve2 id -simplify weighted 7% keep-shapes -clean -o monde.json format=geojson precision=0.001',{'a.json':JSON.stringify(fc(all))});
const W=o['monde.json'];W.features=W.features.filter(f=>f.geometry);wr('monde.json',W);
const SOV={XKX:0,TWN:0,PSE:0,ESH:0,SOL:['B30'],CYN:['B20'],TRN:['B36'],ABK:['B35'],OSS:['B37'],CRI_:['B89'],JAK:['B05'],GIL:['B08','B09'],AKS:['B07'],ARU:['B00'],GOL:['B16'],ILE:['B17','B74'],ABY:['B13'],HAL:['B93'],BIR:['B94'],ESS:['B56'],FLK:['B12'],KUR:['B29'],SPR:['B46'],PAR:['B47'],SEN_:['B18'],DOK:['B39'],GIB:['B55'],CEU:['B60','B61'],CHA:['B69','B44'],MAY:['B22'],ABU:['B73'],GLA:['B97'],MAT:['B66'],SWA:['B71'],WAK:['B59'],NAV:['B34']};
const sf=[];for(const k in SOV){const g=SOV[k]?F(k,by(...SOV[k])):[];if(SOV[k]&&g.length<1)console.log('manque',k);sf.push(...g)}
for(const k of ['XKX','TWN','PSE'])sf.push(...base.filter(f=>f.properties.id==k));sf.push(...sah);
o=await run('-i a.json snap -dissolve2 id -simplify weighted 18% keep-shapes -clean -o s.json format=geojson precision=0.001',{'a.json':JSON.stringify(fc(sf))});
wr('contestes.json',o['s.json']);
const ids=new Set(W.features.map(f=>f.properties.id));console.log('pays',MEMB.monde.length,'absents de la carte:',MEMB.monde.filter(x=>!ids.has(x)).join()||'aucun');
for(const f of fs.readdirSync(new URL('int/',import.meta.url)))console.log(f,(fs.statSync(new URL('int/'+f,import.meta.url)).size/1024|0)+' Ko');
