// Mode France : préfectures, sous-préfectures, villes, Alsace, rues et métro de Paris
import fs from 'fs';import {createRequire} from 'module';
const here=new URL('./',import.meta.url);const ms=createRequire(new URL('../app/package.json',here))('mapshaper');const J=f=>JSON.parse(fs.readFileSync(new URL(f,here)));
const run=async(cmd,o)=>JSON.parse((await ms.applyCommands(cmd,Object.fromEntries(Object.entries(o).map(([k,v])=>[k,JSON.stringify(v)]))))['o.json']);const FC=features=>({type:'FeatureCollection',features});
const D=J('../app/src/data/divisions.json'),ADM=new Map(D.adm.map(a=>[a.id,a])),pv=J('fr/pv.json'),COM=J('fr/communes.json'),C=new Map(COM.map(c=>[c.code,c]));
const dep=c=>'FR-'+({971:'GP',972:'MQ',973:'GF',974:'RE',976:'YT'}[c.codeDepartement]||c.codeDepartement),warn=[];const p5=v=>+v.toFixed(5),p3=v=>+v.toFixed(3);
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/\bst\b/g,'saint').replace(/[^a-z0-9]+/g,' ').trim();
const Q=new Map([...J('fr/wd-villes.json'),...J('fr/wd-alsace.json')].map(x=>[x.insee,x.c]));const pop=k=>pv[Q.get(k)]||30000;
const spots={},lists={};
const town=(k,name)=>{const c=C.get(k);if(!c){warn.push('commune '+k);return}const pt=(c.mairie||c.centre).coordinates;spots['c'+k]??={n:name||c.nom,p:pt.map(p3),d:dep(c),h:c.population};return 'c'+k};
const rank=(l,score)=>{const s=l.map(id=>[id,score(id)]).sort((a,b)=>b[1]-a[1]);return s.map(([id],i)=>[id,+(i/(s.length-1)).toFixed(3)])};const fame=id=>pop(id.slice(1))*Math.sqrt((spots[id].h||1)/20000+.15);
// préfectures : chef-lieu de chaque département
const byName={};for(const c of COM)(byName[dep(c)+norm(c.nom)]??=[]).push(c.code);
const pref=D.adm.filter(a=>a.g=='FRD').map(a=>{const n=a.id=='FR-75'?'Paris':a.cap.fr;const k=byName[a.id+norm(n)]?.[0];if(!k)warn.push('préfecture '+a.id+' '+n);return town(k)});for(const id of pref)spots[id].s=1;
const NO=new Set(['77337','95428','95500','14258','87187']);const sous=[...new Set([...J('fr/wd-arrondissements.json').map(a=>a.insee),'62160','91477'])].filter(k=>!NO.has(k)&&!pref.includes('c'+k)).map(k=>town(k,k=='58062'?'Château-Chinon':undefined));for(const id of sous)spots[id].s=2;
lists.pref=rank(pref,fame);lists.sspref=rank([...pref,...sous],fame);lists.villefr=rank(COM.filter(c=>c.population>10000&&ADM.has(dep(c))).map(c=>town(c.code)),fame);
lists.alsace=rank(COM.filter(c=>['67','68'].includes(c.codeDepartement)&&c.population>=1500).map(c=>town(c.code)),fame);
// Alsace : contour fin
const al=await run('-i a.json snap -each "d=code.slice(0,2)" -dissolve2 d -simplify dp interval=220 keep-shapes -clean -o o.json format=geojson precision=0.0001',{'a.json':FC([...J('fr/cont67.json').features,...J('fr/cont68.json').features])});
const alsace=FC(al.features.map(f=>({type:'Feature',properties:{t:'land',id:'FR-'+f.properties.d},geometry:f.geometry})));
// Paris : arrondissements, Seine, trame des rues
const arr=J('fr/arr.json').features.map(f=>({type:'Feature',properties:{a:f.properties.c_ar},geometry:f.geometry}));
const arrS=(await run('-i a.json snap -simplify dp interval=12 keep-shapes -clean -o o.json format=geojson precision=0.00001',{'a.json':FC(arr)})).features;
const seineE=J('fr/seine.json').elements.filter(e=>e.type=='relation'&&/La Seine/.test(e.tags.name||''));
const rings=(ways)=>{const L=ways.map(w=>w.map(p=>[p.lon,p.lat])),out=[];const eq=(a,b)=>a[0]==b[0]&&a[1]==b[1];while(L.length){let r=L.pop().slice(),go=true;while(go&&!eq(r[0],r.at(-1))){go=false;for(let i=0;i<L.length;i++){const w=L[i],e=r.at(-1);if(eq(w[0],e))r.push(...w.slice(1));else if(eq(w.at(-1),e))r.push(...w.slice(0,-1).reverse());else continue;L.splice(i,1);go=true;break}}if(eq(r[0],r.at(-1))&&r.length>3)out.push(r);else warn.push('anneau Seine ouvert '+r.length)}return out};
const outer=[],inner=[];for(const e of seineE){const g=r=>rings(e.members.filter(m=>m.geometry&&m.role==r).map(m=>m.geometry));outer.push(...g('outer'));inner.push(...g('inner'))}
const P=r=>({type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[r]}});
let sn=await run('-i a.json -dissolve2 -erase b.json -clip bbox=2.1,48.75,2.6,48.97 -simplify dp interval=10 keep-shapes -clean -o o.json format=geojson precision=0.00001',{'a.json':FC(outer.map(P)),'b.json':FC(inner.map(P))});const seine=(sn.features||sn.geometries.map(g=>({geometry:g}))).filter(f=>f.geometry);
const inR=(p,r)=>{let k=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>p[1])!=(r[j][1]>p[1])&&p[0]<(r[j][0]-r[i][0])*(p[1]-r[i][1])/(r[j][1]-r[i][1])+r[i][0])k=!k;return k};
const arrOf=p=>arr.find(f=>(f.geometry.type=='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).some(q=>inR(p,q[0])))?.properties.a||0;const LEFT=new Set([5,6,7,13,14,15]);
const V=J('fr/voie.json').features.filter(f=>f.geometry),kx=73,ky=111.2;const ls=g=>g.type=='LineString'?[g.coordinates]:g.coordinates;const len=g=>ls(g).reduce((s,l)=>s+l.slice(1).reduce((t,q,i)=>t+Math.hypot((q[0]-l[i][0])*kx,(q[1]-l[i][1])*ky),0),0)*1000;
const mid=g=>{const l=ls(g).sort((a,b)=>len({type:'LineString',coordinates:b})-len({type:'LineString',coordinates:a}))[0];let t=len({type:'LineString',coordinates:l})/2;for(let i=1;i<l.length;i++){const d=Math.hypot((l[i][0]-l[i-1][0])*kx,(l[i][1]-l[i-1][1])*ky)*1000;if(d>=t){const k=d?t/d:0;return[l[i-1][0]+(l[i][0]-l[i-1][0])*k,l[i-1][1]+(l[i][1]-l[i-1][1])*k]}t-=d}return l[0]};
// longueurs officielles de la Ville de Paris
const LO=new Map(J('fr/denom.json').filter(d=>d.longueur).map(d=>[norm(d.typo_min),d.longueur]));
const VN=new Map(V.map(f=>[norm(f.properties.l_longmin||''),f]));const got=new Map();for(const r of J('fr/wd-rues.json')){const l=r.l.replace(/ \(Paris\)/i,''),k=norm(l),f=VN.get(k);if(f&&pv[r.s]&&/^(rue|avenue|boulevard|quai|cours|passage|villa|cité|allée)\b/i.test(l)&&len(f.geometry)>90&&(!got.has(k)||pv[r.s]>got.get(k)[1]))got.set(k,[l[0].toUpperCase()+l.slice(1),pv[r.s],f])}
const RS=[...got.values()].sort((a,b)=>b[1]-a[1]).slice(0,400);const rueF=[];lists.rues=RS.map(([n,,f],i)=>{const id='r'+i,m=mid(f.geometry);const as=[...new Set(ls(f.geometry).flat().filter((_,j)=>j%2==0).concat([m]).map(arrOf).filter(Boolean))].sort((a,b)=>a-b);spots[id]={n,p:m.map(p5),a:as,...(LO.has(norm(n))&&{l:LO.get(norm(n))})};rueF.push({type:'Feature',properties:{id},geometry:f.geometry});return[id,+(i/399).toFixed(3)]});
const simp=async(fs_,m)=>(await run(`-i a.json -simplify dp interval=${m} keep-shapes -o o.json format=geojson precision=0.00001`,{'a.json':FC(fs_)})).features;
const rues=FC(await simp(rueF,4));for(const f of rues.features)spots[f.properties.id].p=mid(f.geometry).map(p5);const trame=(await run('-i a.json -dissolve -simplify dp interval=12 -o o.json format=geojson precision=0.0001',{'a.json':FC(V.filter(f=>len(f.geometry)>260).map(f=>({type:'Feature',properties:{},geometry:f.geometry})))}));const tg=trame.features?.[0]?.geometry||trame.geometries[0];
// métro
const G=J('fr/gares.json').features.filter(f=>f.properties.mode=='METRO'),st=new Map();for(const f of G){const n=f.properties.nom_gares.replace(/[\u200b\ufeff]/g,'').replace(/ – /g,' - ').trim();let k=[...st.values()].find(s=>s.n==n&&Math.hypot((s.x/s.c-f.geometry.coordinates[0])*kx,(s.y/s.c-f.geometry.coordinates[1])*ky)<.7);if(!k)st.set(n+st.size,k={n,x:0,y:0,c:0,l:new Set});k.x+=f.geometry.coordinates[0];k.y+=f.geometry.coordinates[1];k.c++;k.l.add(f.properties.indice_lig)}
const WM=J('fr/wd-metro.json').map(w=>({...w,k:norm(w.l),c:w.co.match(/[-\d.]+/g).map(Number)}));const ord=l=>parseFloat(l)+(/bis/.test(l)?.5:0);const ms_={};let nq=0;[...st.values()].forEach((s,i)=>{const id='m'+i,p=[p5(s.x/s.c),p5(s.y/s.c)];const near=WM.map(w=>({w,d:Math.hypot((w.c[0]-p[0])*kx,(w.c[1]-p[1])*ky)})).filter(o=>o.d<.6);const a=norm(s.n);const m=near.filter(o=>o.w.k==a||o.w.k.startsWith(a)||a.startsWith(o.w.k)).sort((x,y)=>(pv[y.w.s]||0)-(pv[x.w.s]||0))[0]||near.filter(o=>o.d<.15).sort((x,y)=>x.d-y.d)[0];if(m)nq++;else warn.push('métro sans notoriété '+s.n);
 const ar=arrOf(p);spots[id]={n:s.n,p,m:[...s.l].sort((x,y)=>ord(x)-ord(y)),...(ar&&{a:[ar]})};ms_[id]=(m&&pv[m.w.s]||500)*(1+.35*(s.l.size-1))});
lists.metro=rank(Object.keys(ms_),id=>ms_[id]);
const tr=J('fr/traces.json').features.filter(f=>f.properties.mode=='METRO').map(f=>({type:'Feature',properties:{t:'metro',c:'#'+f.properties.colourweb_hexa,l:f.properties.indice_lig},geometry:f.geometry}));
const tl=(await run('-i a.json -dissolve l copy-fields=c,t -simplify dp interval=10 -o o.json format=geojson precision=0.0001',{'a.json':FC(tr)})).features;
const T=(t,l)=>l.map(f=>({type:'Feature',properties:{t,...(f.properties?.a&&{a:f.properties.a})},geometry:f.geometry}));
const paris=FC([...T('land',arrS),...T('eau',seine)]);
fs.writeFileSync(new URL('sortie/france.json',here),JSON.stringify({alsace:JSON.stringify(alsace),paris:JSON.stringify(paris),trame:JSON.stringify(FC([{type:'Feature',properties:{t:'trame'},geometry:tg}])),rues:JSON.stringify(rues),metro:JSON.stringify(FC(tl))}));
// zones
const Z=[],dz=D.zones.filter(z=>z.mode=='dept');const bb=ids=>{const b=[1e9,1e9,-1e9,-1e9];for(const i of ids){const[x,y]=spots[i].p;b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}const mx=(b[2]-b[0])*.05,my=(b[3]-b[1])*.05;return[b[0]-mx,b[1]-my,b[2]+mx,b[3]+my].map(p3)};
const add=(mode,id,fr,en,kind,m,b,art,land)=>Z.push({id,mode,kind,n:{fr,en},b:b||bb(m),m,art,...(land&&{land})});
for(const mode of['pref','sspref','villefr'])for(const z of dz){const s=new Set(z.m);const m=lists[mode].map(x=>x[0]).filter(i=>s.has(spots[i].d));add(mode,mode+z.id.slice(2),z.n.fr,z.n.en,z.kind,m,z.b,z.id,z.m)}
const A=lists.alsace.map(x=>x[0]);add('alsace','al-tout','Toute l’Alsace','All of Alsace','w',A,[6.84,47.42,8.24,49.08],0);
const PB=[2.224,48.8155,2.4165,48.9022];const R=lists.rues.map(x=>x[0]);
add('rues','pa-tout','Tout Paris','All of Paris','w',R,PB,0);
const M=lists.metro.map(x=>x[0]);add('metro','mt-tout','Tout le réseau','Whole network','w',M,bb(M),0);
for(const z of Z)if(!z.art)delete z.art;
const boxes={};for(const d of ['FR-GP','FR-MQ','FR-GF','FR-RE','FR-YT']){const b=[1e9,1e9,-1e9,-1e9];for(const f of J('sortie/divisions.json').features.filter(f=>f.properties.id==d))for(const p of f.geometry.type=='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates)for(const[x,y]of p[0]){b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}boxes[d]=b}
fs.writeFileSync(new URL('../app/src/data/france.json',here),JSON.stringify({spots,lists,zones:Z,boxes}));
// silhouettes
const my=l=>-Math.log(Math.tan(Math.PI/4+l*Math.PI/360))*180/Math.PI,sil={},DV=J('sortie/divisions.json').features.filter(f=>f.properties.g=='FRD'),W=J('sortie/monde.json').features.filter(f=>f.properties.id!='FRA');
for(const z of Z.filter(z=>!z.art)){const[x0,,x1]=z.b,y0=my(z.b[3]),w=x1-x0,h=my(z.b[1])-y0,s=100/Math.max(w,h),mg=Math.max(w,h)*.8,path=(g)=>{let o='';for(const p of g.type=='Polygon'?[g.coordinates]:g.coordinates){const r=p[0].map(([x,y])=>[x,my(y)]);if(Math.max(...r.map(q=>q[0]))<x0-mg||Math.min(...r.map(q=>q[0]))>x1+mg||Math.max(...r.map(q=>q[1]))<y0-mg||Math.min(...r.map(q=>q[1]))>y0+h+mg)continue;let d='',a=1e9,b=1e9,c=0;for(const[x,y]of r){const X=(x-x0)*s,Y=(y-y0)*s;if(Math.hypot(X-a,Y-b)>.5){d+=(d?'L':'M')+X.toFixed(1)+' '+Y.toFixed(1);a=X;b=Y;c++}}if(c>2)o+=d+'Z'}return o};
 const al_=z.mode=='alsace';let on='',off='';if(al_){for(const f of W)off+=path(f.geometry);for(const f of DV)if(!['FR-67','FR-68'].includes(f.properties.id))off+=path(f.geometry);for(const f of alsace.features)(z.id=='al-tout'||f.properties.id=='FR-'+z.id.slice(3))?on+=path(f.geometry):off+=path(f.geometry)}
 else for(const f of arrS){const l=LEFT.has(f.properties.a);(z.id=='pa-rd'?!l:z.id=='pa-rg'?l:z.id!='mt-ban')?on+=path(f.geometry):off+=path(f.geometry)}
 sil[z.id]={w:+(w*s).toFixed(1),h:+(h*s).toFixed(1),on,off,pts:z.mode=='metro'?z.m.filter((_,i)=>z.id=='mt-ban'||i%6==0).map(i=>[(spots[i].p[0]-x0)*s,(my(spots[i].p[1])-y0)*s].map(v=>+v.toFixed(1))):[]}}
fs.writeFileSync(new URL('sortie/silhouettes-france.json',here),JSON.stringify(sil));
const F=J('sortie/france.json');console.log('tailles Ko',Object.entries(F).map(([k,v])=>k+' '+(v.length/1024|0)).join(', '),'france.json',fs.statSync(new URL('../app/src/data/france.json',here)).size/1024|0);console.log(Z.map(z=>z.id+':'+z.m.length).join(' '));for(const k in lists)console.log(k,lists[k].length,lists[k].slice(0,8).map(x=>spots[x[0]].n).join(', '),'…',lists[k].slice(-4).map(x=>spots[x[0]].n).join(', '));console.log('Seine',seine.length,'anneaux',outer.length,inner.length,'métro reliés',nq,'lignes',tl.map(f=>f.properties.l+f.properties.c).join(' '));console.log('À VÉRIFIER',warn.join(' ; ')||'rien');

console.log('rues sans longueur',lists.rues.map(x=>spots[x[0]]).filter(x=>!x.l).map(x=>x.n).join(', '));console.log('sans arrondissement',lists.rues.map(x=>spots[x[0]]).filter(x=>!x.a?.length).map(x=>x.n).join(', '));
for(const n of ['Avenue des Champs-Élysées','Boulevard Raspail','Boulevard Haussmann','Rue de Vaugirard','Boulevard de Magenta','Avenue Foch','Rue de la Pompe','Rue Mouffetard','Boulevard Voltaire','Avenue de la Grande-Armée'])console.log(n,Object.values(spots).find(x=>x.n==n)?.l);
