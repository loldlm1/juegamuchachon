import {readFile,readdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'../..'),game=resolve(root,'bubbo-bubbo');
const lock=JSON.parse(await readFile(resolve(game,'package-lock.json'),'utf8'));
const sections=['¡Qué Bolas!0.2.0 / collection0.3.0 — source/runtime notices\nUpstream pixijs/open-games83b46762a5572430a94c01091353d0fa3d9909a4.\nThis inventories the complete locked production tree, including type-only/tree-shaken packages; it is not blanket resource permission.\n'];
for(const name of ['LICENSE','bubbo-bubbo/LICENSE','bubbo-bubbo/README.md','PROVENANCE.md','docs/notices/gsap-3.13.0.txt','bubbo-bubbo/src/bolas/THIRD_PARTY.md'])sections.push(`===== ${name} =====\n${await readFile(resolve(root,name),'utf8')}`);
const supplements={'@pixi/colord':'colord-2.9.6.txt',gsap:'gsap-3.13.0.txt'};
let packages=0,notices=0;
for(const [location,metadata] of Object.entries(lock.packages).sort(([a],[b])=>a.localeCompare(b))){
 if(!location||metadata.dev)continue;
 const directory=resolve(game,location),manifest=JSON.parse(await readFile(resolve(directory,'package.json'),'utf8'));
 sections.push(`===== ${location}: ${manifest.name}@${metadata.version} =====\nDeclared license: ${JSON.stringify(manifest.license??metadata.license??'not declared')}\n`);packages++;
 const files=(await readdir(directory,{withFileTypes:true})).filter(entry=>entry.isFile()&&/^(licen[sc]e|notice|copying)([.-]|$)/i.test(entry.name)).map(entry=>entry.name).sort();
 for(const name of files){sections.push(`--- ${name} ---\n${await readFile(resolve(directory,name),'utf8')}`);notices++;}
 if(!files.length&&supplements[manifest.name]){const name=supplements[manifest.name];sections.push(`--- retained supplement ${name} ---\n${await readFile(resolve(root,'docs/notices',name),'utf8')}`);notices++;}
 else if(!files.length)sections.push('No separate top-level license/notice file is bundled in this installed package; its declared metadata above does not resolve missing notice/resource questions.\n');
}
await writeFile(resolve(game,'dist/NOTICES.txt'),sections.join('\n'));
console.log(`Exported original source/terms plus ${notices} bundled notice files across ${packages} locked production packages (including unused/type-only packages).`);
