// Synthétise les effets sonores natifs à partir des mêmes recettes que le web
import fs from 'fs';const src=fs.readFileSync(new URL('../app/src/sound-recipes.ts',import.meta.url),'utf8');
const R=eval('('+src.slice(src.indexOf('= {')+2).replace(/;\s*$/,'')+')');const SR=22050;
const OUT=['../app/assets/snd/','../app/modules/son/android/src/main/res/raw/'].map(d=>new URL(d,import.meta.url));for(const d of OUT)fs.mkdirSync(d,{recursive:true});
for(const k in R){const n=Math.ceil(SR*(Math.max(...R[k].map(r=>r[1]+r[2]))+.05)),b=new Float32Array(n);
 for(const[f,t,d,v]of R[k])for(let i=0;i<d*SR;i++){const s=i/SR,ph=(f*s)%1,tri=4*Math.abs(ph-.5)-1,env=Math.min(1,s/.012)*Math.pow(.001,s/d);b[(t*SR|0)+i]+=tri*v*env*1.6}
 const w=Buffer.alloc(44+n*2);w.write('RIFF',0);w.writeUInt32LE(36+n*2,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(1,22);w.writeUInt32LE(SR,24);w.writeUInt32LE(SR*2,28);w.writeUInt16LE(2,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(n*2,40);
 for(let i=0;i<n;i++)w.writeInt16LE(Math.max(-1,Math.min(1,b[i]))*32000|0,44+i*2);for(const d of OUT)fs.writeFileSync(new URL(k+'.wav',d),w)}
