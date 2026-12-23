// Prépare des données légères et rapides : images WebP, polices réduites, cartes en texte, nombre de questions.
import fs from 'fs';import path from 'path';import {createRequire} from 'module';import {build} from 'esbuild';import sharp from 'sharp';import subset from 'subset-font';
const R=path.resolve(import.meta.dirname,'..'),p=(...x)=>path.join(R,...x),S=p('../donnees/sortie');const req=createRequire(import.meta.url);
const ko=f=>(fs.statSync(f).size/1024|0)+' Ko';const w=(f,d)=>{fs.writeFileSync(p(f),d);console.log(f,ko(p(f)))};
for(const d of ['assets/img','assets/fonts','dist-test'])fs.mkdirSync(p(d),{recursive:true});if(!fs.existsSync(p('src/data/nombres.json')))fs.writeFileSync(p('src/data/nombres.json'),'{}');
const J=f=>fs.readFileSync(path.join(S,f+'.json'),'utf8');
w('src/data/cartes.json',JSON.stringify({monde:J('monde'),contestes:J('contestes'),fleuves:J('fleuves'),divisions:J('divisions'),...JSON.parse(J('france'))}));
const flags=JSON.parse(J('flags')),fw={};for(const[k,v]of Object.entries(flags))fw[k]=(await sharp(Buffer.from(v,'base64')).webp({nearLossless:true,quality:60,effort:6}).toBuffer()).toString('base64');
w('src/data/flags.json',JSON.stringify(fw));fs.writeFileSync(p('src/data/silhouettes.json'),JSON.stringify({...JSON.parse(J('silhouettes')),...JSON.parse(J('silhouettes-zones')),...JSON.parse(J('silhouettes-france'))}));
// nombre de questions de chaque partie
const bun=async(code,o={})=>{const f=p('dist-test/opt.cjs');await build({stdin:{contents:code,resolveDir:R,loader:'tsx'},bundle:true,platform:'node',outfile:f,logLevel:'error',jsx:'automatic',...o});delete req.cache[f];return req(f)};
const stub={'react-native':p('tests/rn-stub.ts')};
const n=await bun(`import {computeCount,MODES,DIFFS} from './src/logic/game';import {zonesOf} from './src/data';export const N=Object.fromEntries(MODES.map(m=>[m,Object.fromEntries(zonesOf(m).map(r=>[r.id,DIFFS.map(d=>computeCount(m,r.id,d))]))]))`,{alias:stub});
w('src/data/nombres.json',JSON.stringify(n.N));
// dessins : les mêmes composants SVG que le web, rendus en images
fs.writeFileSync(p('dist-test/svg.tsx'),`import React from 'react';const t=(n:string)=>(q:any)=>React.createElement(n,n==='svg'?{xmlns:'http://www.w3.org/2000/svg',...q}:q);export default t('svg');export const Circle=t('circle'),Ellipse=t('ellipse'),G=t('g'),Line=t('line'),Path=t('path'),Rect=t('rect');`);
const a=await bun(`import React from 'react';import {renderToStaticMarkup as r} from 'react-dom/server';import {ModeArt,DiffArt,RegionArt,Icon} from './src/ui/Icons.web';import {MODES,DIFFS} from './src/logic/game';import {REGIONS,ZONES} from './src/data';
export const L=[...[...MODES,'france' as const].map(m=>['mode_'+m,r(<ModeArt m={m} size={288}/>)]),...DIFFS.map(d=>['diff_'+d,r(<DiffArt d={d} size={192}/>)]),...[...REGIONS,...ZONES.filter(z=>!z.art)].map(g=>{const b=g.kind==='w';return ['reg_'+g.id.replace(/[^a-z0-9]/gi,'_').toLowerCase(),r(<RegionArt id={g.id} w={b?940:432} h={b?432:268}/>),g.id]}),
...(['back','close','sound','mute','next','star','check','cross','lock'] as const).map(g=>['ic_'+g,r(<Icon g={g} size={g==='star'?160:80} color="#000"/>)])]`,{alias:{...stub,'react-native-svg':p('dist-test/svg.tsx')}});
for(const f of fs.readdirSync(p('assets/img')))fs.unlinkSync(p('assets/img',f));let tot=0;
for(const[k,svg]of a.L){const b=await sharp(Buffer.from(svg)).webp(k.startsWith('reg_')?{quality:55,alphaQuality:70,effort:6}:{nearLossless:true,quality:40,effort:6}).toBuffer();tot+=b.length;fs.writeFileSync(p('assets/img',k+'.webp'),b)}
console.log(a.L.length,'images',(tot/1024|0)+' Ko');
const rq=k=>`require('../../assets/img/${k}.webp')`;const by=(x)=>a.L.filter(l=>l[0].startsWith(x));
w('src/ui/images.ts',`// Généré par outils/optimiser.mjs\nexport const IMG: { mode: Record<string, number>; diff: Record<string, number>; reg: Record<string, number>; ic: Record<string, number> } = {\n${[['mode','mode_'],['diff','diff_'],['reg','reg_'],['ic','ic_']].map(([n,x])=>`  ${n}: { ${by(x).map(l=>`'${l[2]??l[0].slice(x.length)}': ${rq(l[0])}`).join(', ')} },`).join('\n')}\n};\n`);
// polices : seulement les caractères utiles
let txt=fs.readFileSync(p('src/data/game.json'),'utf8')+fs.readFileSync(p('src/data/divisions.json'),'utf8')+fs.readFileSync(p('src/data/france.json'),'utf8')+fs.readFileSync(p('src/i18n.ts'),'utf8')+'\u00a0\u202f\u2009';for(let i=32;i<0x180;i++)txt+=String.fromCharCode(i);
txt=[...new Set(txt)].join('');for(const[n,d]of[['Fredoka_500Medium','fredoka/500Medium'],['Fredoka_600SemiBold','fredoka/600SemiBold'],['Nunito_600SemiBold','nunito/600SemiBold'],['Nunito_800ExtraBold','nunito/800ExtraBold']])
 w(`assets/fonts/${n}.ttf`,await subset(fs.readFileSync(p(`node_modules/@expo-google-fonts/${d}/${n}.ttf`)),txt,{targetFormat:'truetype'}));
