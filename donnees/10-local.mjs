// Fonds détaillés des petites cartes (Alsace, Paris), d'après OpenStreetMap (licence ODbL).
import fs from 'fs';import {here,R,J,FC,line,area,lines,size} from './osm-outils.mjs';
const al=FC(JSON.parse(R('sortie/france.json').alsace).features);
const RANK={motorway:1,trunk:1,primary:2,secondary:3};
const roads=J('voies').filter(e=>e.tags.highway).map(e=>line(e,{t:'r',k:RANK[e.tags.highway],m:e.tags.highway=='motorway'}));
const water=J('eaux').filter(e=>e.tags.name&&!/puissance|fuite|d'amenée|Industriekanal|Gewerbe|Mühl/i.test(e.tags.name)).map(e=>[e,/^(Le |Grand )?(Rhin|Rhein|Grand Canal)/.test(e.tags.name)]);
const A=[...await area([...J('bois').filter(e=>e.type=='way'),...[1,2,3,4].flatMap(n=>J('boisrel'+n))],'f',.6,90,.0001,al,.05),...await area(J('bati'),'b',.12,60,.0001,al,.02),
 ...await lines(J('voies').filter(e=>e.tags.railway&&!e.tags.service).map(e=>line(e,{t:'v',k:1})),50,.0001,al),
 ...await lines(water.filter(x=>!x[1]).map(([e])=>line(e,{t:'e',k:/^L'Ill$|^Canal/.test(e.tags.name)?1:2})),45,.0001,al),...await lines(water.filter(x=>x[1]).map(([e])=>line(e,{t:'e',k:0})),45,.0001),
 ...await lines(roads.filter(f=>!f.properties.m),45,.0001,al),...await lines(roads.filter(f=>f.properties.m),45,.0001)];
const p=[...J('paris').filter(e=>e.type=='way'),...J('parisrel')],has=(e,k,...v)=>v.includes(e.tags?.[k]);
const B=[...await area(p.filter(e=>has(e,'leisure','park','garden')||has(e,'landuse','forest','cemetery')||has(e,'natural','wood')||has(e,'boundary','forest')),'f',.012,8,.00001),
 ...await lines(p.filter(e=>e.type=='way'&&has(e,'railway','rail')&&!e.tags.service&&!has(e,'tunnel','yes')).map(e=>line(e,{t:'v',k:1})),8,.00001),
 ...await lines(p.filter(e=>e.type=='way'&&e.tags.highway&&!has(e,'tunnel','yes')).map(e=>line(e,{t:'r',k:RANK[e.tags.highway]})),8,.00001)];
const out={localalsace:FC(A),localparis:FC(B)};for(const k in out)size(k,out[k]);
fs.writeFileSync(new URL('sortie/local.json',here),JSON.stringify(Object.fromEntries(Object.entries(out).map(([k,v])=>[k,JSON.stringify(v)]))));
