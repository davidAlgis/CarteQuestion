// Recrée toutes les données et tous les médias du jeu, dans l'ordre. À lancer après « npm ci » dans app.
import {execFileSync} from 'child_process';import {fileURLToPath} from 'url';
for(const f of ['0-telecharger','1-telecharger','2-cartes','3-jeu','4-sons','5-icone','6-france-wikidata','7-divisions','8-france','9-reperes','10-local','11-liban','12-usa-villes','13-japon','../app/outils/optimiser']){console.log('\n== '+f);execFileSync(process.execPath,[fileURLToPath(new URL(f+'.mjs',import.meta.url))],{stdio:'inherit'})}
