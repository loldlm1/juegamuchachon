import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {createProducerCapture} from './culebreo-producer-capture.mjs';
// Reuse exactly the real client parser in the isolated browser probe, without
// installing a bundler/dependency or publishing private acceptance code.
export function snakeObserverSource({selection='original-0.2.0',deathTransitions=false,visibleTimeline=false,v6DrawCosts=false,producerCapture=null}={}){
 if(!['original-0.2.0','feedback-0.5.0','feedback-0.5.1','feedback-0.5.2'].includes(selection))throw new Error('exact_snake_observer_policy_required');
 if(typeof deathTransitions!=='boolean')throw new Error('boolean_death_trace_opt_in_required');
 if(typeof visibleTimeline!=='boolean')throw new Error('boolean_visible_timeline_opt_in_required');
 if(typeof v6DrawCosts!=='boolean')throw new Error('boolean_v6_draw_cost_opt_in_required');
 if(producerCapture!==null){if(selection!=='feedback-0.5.2')throw new Error('producer_selection_required');createProducerCapture(producerCapture,()=>0);}
 const parser=stripTypeScriptTypes(readFileSync(new URL('../../assets/js/snake/protocol.ts',import.meta.url),'utf8'));
 const preferences=stripTypeScriptTypes(readFileSync(new URL('../../assets/js/snake/preferences.ts',import.meta.url),'utf8'));
 const protocol=readFileSync(new URL('./snake-protocol.mjs',import.meta.url),'utf8').replace(/^import .*;\n/m,'');
 const visible=readFileSync(new URL('./snake-visible.mjs',import.meta.url),'utf8');
 const drawCosts=readFileSync(new URL('./snake-draw-cost.mjs',import.meta.url),'utf8');
 const trace=readFileSync(new URL('./culebreo-death-trace.mjs',import.meta.url),'utf8');
 const observer=readFileSync(new URL('./snake-observer.mjs',import.meta.url),'utf8').replace(/^import .*;\n/gm,'');
 return `(()=>{${[producerCapture?String(createProducerCapture):'',parser,preferences,protocol,visible,trace,drawCosts,observer].join('\n').replace(/\bexport /g,'')}\ninstallSnakeObserver(${JSON.stringify(selection)},${JSON.stringify(deathTransitions)},${JSON.stringify(visibleTimeline)},${JSON.stringify(v6DrawCosts)},${JSON.stringify(producerCapture)});})();`;
}
