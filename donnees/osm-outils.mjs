// Outils communs aux fonds détaillés tirés d'OpenStreetMap (licence ODbL).
import fs from 'fs';import {createRequire} from 'module';
export const here=new URL('./',import.meta.url);const ms=createRequire(new URL('../app/package.json',here))('mapshaper');
export const R=f=>JSON.parse(fs.readFileSync(new URL(f,here))),J=f=>R('osm/'+f+'.json').elements;export const FC=features=>({type:'FeatureCollection',features});
export const run=async(cmd,i)=>JSON.parse((await ms.applyCommands(cmd,Object.fromEntries(Object.entries(i).map(([k,v])=>[k,JSON.stringify(v)]))))['o.json']).features?.filter(f=>f.geometry)??[];
export const co=g=>g.map(p=>[p.lon,p.lat]),same=(a,b)=>a[0]==b[0]&&a[1]==b[1];
/** Recolle les morceaux d'un contour en anneaux fermés ; un anneau incomplet est ignoré. */
export const rings=ways=>{const by=new Map(),out=[],used=new Set(),key=p=>p.join();ways.forEach((w,i)=>{for(const p of [w[0],w.at(-1)]){const k=key(p);by.set(k,[...(by.get(k)??[]),i])}});
 ways.forEach((w,i)=>{if(used.has(i))return;used.add(i);let r=w.slice();while(!same(r[0],r.at(-1))){const n=by.get(key(r.at(-1))).find(j=>!used.has(j));if(n===undefined)break;used.add(n);const x=ways[n];r=r.concat(same(x[0],r.at(-1))?x.slice(1):x.slice(0,-1).reverse())}if(r.length>3&&same(r[0],r.at(-1)))out.push(r)});return out};
export const poly=r=>({type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[r]}}),line=(e,p)=>({type:'Feature',properties:p,geometry:{type:'LineString',coordinates:co(e.geometry)}});
/** Surfaces : contours pleins, puis trous. Les petites taches et les petits trous disparaissent. */
export async function area(l,t,min,simp,prec,clip,gap=0){const outer=[],inner=[];for(const e of l){if(e.type=='way')outer.push(...rings([co(e.geometry)]));else{const g=r=>rings(e.members.filter(m=>m.geometry&&(m.role||'outer')==r).map(m=>co(m.geometry)));outer.push(...g('outer'));inner.push(...g('inner'))}}
 if(!outer.length)return [];const fuse=gap?`-dissolve2 gap-fill-area=${gap}km2`:'-dissolve2';
 return (await run(`-i a.json ${fuse} ${inner.length?'-erase b.json':''} ${clip?'-clip c.json':''} -explode -filter-islands min-area=${min}km2 -filter-slivers min-area=${min}km2 -simplify dp interval=${simp} -clean gap-fill-area=${min}km2 -each "t='${t}';k=1" -dissolve t,k -o o.json format=geojson precision=${prec}`,{'a.json':FC(outer.map(poly)),...(inner.length&&{'b.json':FC(inner.map(poly))}),...(clip&&{'c.json':clip})}))}
/** Lignes : on recolle d'abord les tronçons, sinon chacun garderait ses deux bouts et rien ne s'allégerait. */
export const lines=async(l,simp,prec,clip)=>{if(!l.length)return [];const j=await run(`-i a.json ${clip?'-clip c.json':''} -dissolve t,k -o o.json format=geojson precision=.00001`,{'a.json':FC(l),...(clip&&{'c.json':clip})});return run(`-i a.json -simplify dp interval=${simp} -filter-fields t,k -o o.json format=geojson precision=${prec}`,{'a.json':FC(j)})};
export const size=(n,fc)=>{const by={};for(const f of fc.features){const k=f.properties.t+f.properties.k;by[k]=(by[k]||0)+JSON.stringify(f).length/1024|0}console.log(n,JSON.stringify(fc).length/1024|0,'Ko',JSON.stringify(by))};
