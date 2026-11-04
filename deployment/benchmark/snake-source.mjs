import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
// Reuse exactly the real client parser in the isolated browser probe, without
// installing a bundler/dependency or publishing private acceptance code.
export function snakeObserverSource(){
 const parser=stripTypeScriptTypes(readFileSync(new URL('../../assets/js/snake/protocol.ts',import.meta.url),'utf8'));
 const preferences=stripTypeScriptTypes(readFileSync(new URL('../../assets/js/snake/preferences.ts',import.meta.url),'utf8'));
 const protocol=readFileSync(new URL('./snake-protocol.mjs',import.meta.url),'utf8').replace(/^import .*;\n/m,'');
 const observer=readFileSync(new URL('./snake-observer.mjs',import.meta.url),'utf8');
 return `(()=>{${[parser,preferences,protocol,observer].join('\n').replace(/\bexport /g,'')}\ninstallSnakeObserver();})();`;
}
