// Regroupe l'export web en un seul fichier HTML, utilisable hors ligne d'un double-clic.
import fs from 'fs';import path from 'path';
const R=path.resolve(import.meta.dirname,'..'),rd=p=>fs.readFileSync(path.join(R,p),'utf8'),b64=p=>fs.readFileSync(path.join(R,p)).toString('base64');
const js=fs.readdirSync(path.join(R,'dist/_expo/static/js/web')).filter(f=>f.endsWith('.js'));if(js.length!==1)throw Error('un seul bundle attendu : '+js);
const esc=s=>s.replace(/<\/(script)/gi,'<\\/$1').replace(/<!--/g,'<\\!--').replace(/\/\/# sourceMappingURL=.*$/gm,'');
const fonts=[['Fredoka_500Medium','fredoka/500Medium'],['Fredoka_600SemiBold','fredoka/600SemiBold'],['Nunito_600SemiBold','nunito/600SemiBold'],['Nunito_800ExtraBold','nunito/800ExtraBold']];
const face=fonts.map(([n,p])=>`@font-face{font-family:${n};src:url(data:font/ttf;base64,${b64(`assets/fonts/${n}.ttf`)}) format("truetype")}`).join('');
const html=`<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><title>CarteQuestion</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#FFF4E3">
<link rel="icon" href="data:image/png;base64,${b64('assets/favicon.png')}">
<style>${face}${rd('node_modules/maplibre-gl/dist/maplibre-gl.css')}
html,body{height:100%;margin:0;background:#FFF4E3}body{overflow:hidden}#root{display:flex;height:100%;flex:1}*{-webkit-tap-highlight-color:transparent}body{user-select:none;-webkit-user-select:none}</style></head>
<body><noscript>CarteQuestion a besoin de JavaScript.</noscript><div id="root"></div>
<script>${esc(rd('node_modules/maplibre-gl/dist/maplibre-gl.js'))}</script>
<script>${esc(rd('dist/_expo/static/js/web/'+js[0]))}</script></body></html>`;
const out=path.resolve(R,'../livrables/CarteQuestion.html');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);console.log(out,(html.length/1048576).toFixed(1)+' Mo');
