// Export notices for the entire locked production tree (a conservative superset
// of the selected browser bundle); preserve separately licensed source terms.
import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'../..'),game=resolve(root,'puzzling-potions');
const lock=JSON.parse(await readFile(resolve(game,'package-lock.json'),'utf8'));
const sections=[['Upstream code',await readFile(resolve(root,'LICENSE'),'utf8')],['Resource and runtime terms/open questions',await readFile(resolve(root,'PROVENANCE.md'),'utf8')],['Puzzling Potions original README',await readFile(resolve(game,'README.md'),'utf8')]];
const supplements={'@pixi/colord':'colord-2.9.6.txt','gsap':'gsap-3.13.0.txt','@esotericsoftware/spine-pixi-v8':'spine-runtime-4.2.95.txt'};
for(const [path,pkg] of Object.entries(lock.packages).sort()){
 if(!path||pkg.dev)continue;
 const name=path.split('node_modules/').at(-1),directory=resolve(game,path);
 const files=(await readdir(directory)).filter(name=>/^(licen[cs]e|notice|copying)/i.test(name)).sort();
 let contents=[];
 for(const file of files)contents.push(await readFile(resolve(directory,file),'utf8'));
 if(!contents.length&&supplements[name])contents.push(await readFile(resolve(root,'docs/notices',supplements[name]),'utf8'));
 if(!contents.length)throw Error(`Missing locked runtime notice: ${name}`);
 sections.push([`${name} ${pkg.version} (${path})`,contents.join('\n\n')]);
}
await mkdir(resolve(game,'dist'),{recursive:true});
await writeFile(resolve(game,'dist/NOTICES.txt'),sections.map(([title,body])=>`${title}\n${'='.repeat(title.length)}\n${body}`).join('\n\n'));
console.log(`Exported ${sections.length-3} locked production package notices plus original source/resource terms.`);
