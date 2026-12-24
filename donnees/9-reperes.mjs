// Repères discrets sous les cartes : grands axes routiers, rivières et lacs (Natural Earth).
import fs from 'fs';import {createRequire} from 'module';
const here=new URL('./',import.meta.url);const ms=createRequire(new URL('../app/package.json',here))('mapshaper');
const J=f=>JSON.parse(fs.readFileSync(new URL('ne/'+f+'.geojson',here))).features.filter(f=>f.geometry);const FC=features=>({type:'FeatureCollection',features});
const run=async(cmd,a)=>JSON.parse((await ms.applyCommands(cmd,{'a.json':JSON.stringify(FC(a))}))['o.json']).features.filter(f=>f.geometry);
const T=(t,k)=>f=>({type:'Feature',properties:{t,k},geometry:f.geometry});
const roads=J('ne_10m_roads').filter(f=>!/Ferry|Track/.test(f.properties.type)),rivers=J('ne_10m_rivers_lake_centerlines').filter(f=>/River|Lake Centerline/.test(f.properties.featurecla));
// t : r route, e cours d'eau, l lac ; k : 1 visible de loin, 2 visible en zoomant.
const lines=(l,t,cut,simp,prec,clip='')=>run(`-i a.json ${clip} -each "k=scalerank<=${cut}?1:2" -dissolve k -each "t='${t}'" -simplify dp interval=${simp} -filter-fields t,k -o o.json format=geojson precision=${prec}`,l);
const lakes=(l,min,simp,prec,clip='')=>run(`-i a.json ${clip} -filter-islands min-area=${min}km2 -simplify dp interval=${simp} -each "t='l';k=1" -dissolve t,k -o o.json format=geojson precision=${prec}`,l);
const box='-clip bbox=-6,41,11,52';
const monde=[...await lines(roads.filter(f=>f.properties.scalerank<=5),'r',3,3500,.01),...await lines(rivers.filter(f=>f.properties.scalerank<=6),'e',4,3000,.01),...await lakes(J('ne_50m_lakes'),300,2500,.01)];
const france=[...await lines(roads.filter(f=>f.properties.scalerank<=9),'r',5,250,.001,box),...await lines([...rivers,...J('ne_10m_rivers_europe')],'e',6,250,.001,box),...await lakes(J('ne_10m_lakes'),4,150,.001,box)];
const out={reperes:JSON.stringify(FC(monde)),reperesfr:JSON.stringify(FC(france))};
fs.writeFileSync(new URL('sortie/reperes.json',here),JSON.stringify(out));for(const k in out)console.log(k,(out[k].length/1024|0)+' Ko');
