import test from 'node:test';
import assert from 'node:assert/strict';
import {captureReady,renderedResponseReady} from '../../deployment/acceptance/snake-workload.mjs';
test('full-game capture readiness requires flushed matching runtime, exact app image and all fixed caps',()=>{
 const run='00000000-0000-0000-0000-000000000001',revision='a'.repeat(40),image='sha256:'+'b'.repeat(64);
 const header={schema:'jm-benchmark-host-v1',run_id:run,services:{app:{loaded_image_id:image,memory_limit_bytes:536870912,nano_cpus:1000000000},db:{memory_limit_bytes:402653184,nano_cpus:500000000},gateway:{memory_limit_bytes:100663296,nano_cpus:250000000}}};
 const sample={at:123,runtime:{run_id:run,revision,active:true}};
 const text=(h=header,s=sample)=>JSON.stringify(h)+'\n'+JSON.stringify(s)+'\n';
 assert.equal(captureReady(text(),run,revision,image),true);
 assert.equal(captureReady(JSON.stringify(header)+'\n',run,revision,image),false);
 assert.equal(captureReady(text(),run,'c'.repeat(40),image),false);
 assert.equal(captureReady(text(),run,revision,'sha256:'+'d'.repeat(64)),false);
 assert.equal(captureReady(text(header,{...sample,runtime:{...sample.runtime,active:false}}),run,revision,image),false);
 header.services.db.nano_cpus=1000000000;assert.equal(captureReady(text(),run,revision,image),false);
});

test('baseline cannot qualify without attributable actual response samples on both renderers',()=>{
 const good=()=>({visible_draws:2,histograms:{draw_interval:{count:1},control_event_to_visible_response:{count:1,mean_ms:24,max_ms:24}},input_to_visible_response:{unavailable:false,samples:1}});
 assert.equal(renderedResponseReady([good(),good()]),true);
 assert.equal(renderedResponseReady([]),false);
 assert.equal(renderedResponseReady([good()]),false);
 for(const bad of [{...good(),input_to_visible_response:{unavailable:true,samples:0}},{...good(),input_to_visible_response:{unavailable:false,samples:0}},{...good(),histograms:{draw_interval:{count:1}}},{...good(),visible_draws:0}])assert.equal(renderedResponseReady([good(),bad]),false);
});


test('prospective paid response selection requires its own qualified endpoint and preserves strict default',()=>{
 const paid=()=>({visible_draws:2,histograms:{draw_interval:{count:1},control_event_to_paid_visible_response:{count:1,mean_ms:24,max_ms:24}},input_to_paid_visible_response:{unavailable:false,samples:1}});
 const selected={responseMetric:'paid-impulso-pixels-v1'};
 assert.equal(renderedResponseReady([paid(),paid()],selected),true);
 assert.equal(renderedResponseReady([paid(),paid()]),false,'new endpoint never silently replaces historical default');
 for(const bad of [{...paid(),input_to_paid_visible_response:undefined},{...paid(),input_to_paid_visible_response:{unavailable:true,samples:0}},{...paid(),histograms:{draw_interval:{count:1}}},{...paid(),input_to_paid_visible_response:{unavailable:false,samples:2}}])assert.equal(renderedResponseReady([paid(),bad],selected),false);
 assert.throws(()=>renderedResponseReady([paid(),paid()],{responseMetric:'other'}),/exact_response_metric_required/);
});
