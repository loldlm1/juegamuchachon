// Private v6 workload attribution. These are actual Canvas calls, not the latest wire state.
export function createDrawCostMeasurements(histogram) {
 const fields=['body_segments','natural_items','collision_items','collision_labels','backing_pixels'];
 const bands=['body_0_31','body_32_63','body_64_127','body_128_255','body_256_plus'];
 const limits=[31,63,127,255,Infinity],colors=new Set(['#ffd761','#ffa071','#a7ec87','#e5a5ff']);
 const group=()=>({cost:histogram(),sum:0,workload:Object.fromEntries(fields.map(key=>[key,{sum:0,min:null,max:null}]))});
 const groups=Object.fromEntries(bands.flatMap(band=>['no_collision','collision'].map(kind=>[`${band}_${kind}`,group()])));
 const pending=[],pendingLimit=64;
 const unknown=group(),stats={started_frames:0,completed_draw_scopes:0,recorded_costs:0,unpaired_draws:0,abandoned_frames:0,invalid_duration_draws:0,
  pending_peak:0,missing_metadata_count:0,missing_metadata_sum_ms:0,missing_metadata_max_ms:null};
 let frame=null;
 const safe=(context,fn)=>{if(frame)try{if(context?.canvas===frame.canvas)fn(frame);else frame.invalid=true;}catch{frame.invalid=true;}};
 const cost=(g,duration)=>{g.cost.add(duration);g.sum+=duration;};
 const reportGroup=g=>{const h=g.cost.report();return {cost:{...h,sum_ms:g.sum,bucket_counts:[...h.bucket_counts],bucket_upper_ms:[...h.bucket_upper_ms]},
  workload:Object.fromEntries(fields.map(key=>[key,{...g.workload[key]}]))};};
 function flush(){for(const row of pending){
  stats.recorded_costs++;
  const pixels=row.width*row.height;
  if(!row.paired||!Number.isSafeInteger(pixels)||pixels<=0){stats.unpaired_draws++;cost(unknown,row.duration);continue;}
  const band=bands[limits.findIndex(limit=>row.body_segments<=limit)],g=groups[`${band}_${row.collision_items?'collision':'no_collision'}`];
  cost(g,row.duration);const values={...row,backing_pixels:pixels};
  for(const key of fields){const s=g.workload[key],n=values[key];s.sum+=n;s.min=s.min===null?n:Math.min(s.min,n);s.max=s.max===null?n:Math.max(s.max,n);}
 }pending.length=0;}
 return {
  begin(canvas){const replaced=!!frame;if(replaced)stats.abandoned_frames++;stats.started_frames++;frame={canvas,phase:null,invalid:replaced,owned:false,body_segments:0,natural_items:0,collision_items:0,collision_labels:0};},
  ownLabel(context){safe(context,f=>{f.owned=true;});},
  beginPath(context){safe(context,f=>{f.phase=null;});},
  arc(context,radius){safe(context,f=>{
   f.phase=null;
   if(radius===3){if(colors.has(context.fillStyle)){f.natural_items++;f.phase='natural';}else f.invalid=true;}
   if(radius===7){if(context.fillStyle==='#ff8d61'){f.collision_items++;f.phase='collision';}else f.invalid=true;}
  });},
  lineTo(context){safe(context,f=>{if(context.lineWidth===12)f.body_segments++;else f.invalid=true;});},
  label(context){safe(context,f=>{if(context.font==='12px sans-serif'){
   if(f.phase==='collision'&&['#fff','#ffffff'].includes(context.fillStyle)){f.collision_labels++;f.phase=null;}else f.invalid=true;
  }});},
  complete(canvas,duration,own){
   stats.completed_draw_scopes++;const f=frame;frame=null;
   if(!Number.isFinite(duration)||duration<0){stats.invalid_duration_draws++;return;}
   if(pending.length>=pendingLimit){stats.missing_metadata_count++;stats.missing_metadata_sum_ms+=duration;
    stats.missing_metadata_max_ms=stats.missing_metadata_max_ms===null?duration:Math.max(stats.missing_metadata_max_ms,duration);return;
   }
   let width=null,height=null;try{const w=canvas.width,h=canvas.height;width=Number.isSafeInteger(w)?w:null;height=Number.isSafeInteger(h)?h:null;}catch{}
   // Only fixed numeric scalars/Booleans are staged. No frame/context/Canvas references escape here.
   pending.push({duration,width,height,paired:!!(f&&f.canvas===canvas&&own&&f.owned&&!f.invalid&&f.collision_items===f.collision_labels),
    body_segments:f?.body_segments??0,natural_items:f?.natural_items??0,collision_items:f?.collision_items??0,collision_labels:f?.collision_labels??0});
   stats.pending_peak=Math.max(stats.pending_peak,pending.length);
  },
  flush,
  report(legacy){flush();const reported=Object.fromEntries(Object.entries(groups).map(([key,g])=>[key,reportGroup(g)])),unpaired=reportGroup(unknown);
   const all=[...Object.values(reported),unpaired],count=all.reduce((n,g)=>n+g.cost.count,0),sum=all.reduce((n,g)=>n+g.cost.sum_ms,0);
   const buckets=all.reduce((bins,g)=>bins.map((n,i)=>n+g.cost.bucket_counts[i]),Array(19).fill(0));
   return {schema:'jm-v6-canvas-api-cost-v1',scope:'actual completed Canvas API workload; primary __snakeProbe.histograms.draw_cpu population; no latest-state pairing or visible-pixel/causal claim; API counter overhead is included in primary elapsed; numeric staging is before the secondary completion timestamp; grouping drains after both observers or after standalone old report snapshot',
   association:'radius/style food arcs, fixed font/phase collision labels and body lineTo calls; numeric counters only, no text/value/pose/ID',
   ...stats,pending_limit:pendingLimit,pending_records:pending.length,incomplete_frames:frame?1:0,complete_attribution:stats.missing_metadata_count===0,
   reconciliation:{legacy_population:'__snakeProbe.histograms.draw_cpu',legacy_available:!!legacy,legacy_count:legacy?.count??null,
    grouped_count:count,count_delta:legacy?legacy.count-count:null,grouped_sum_ms:sum,sum_delta_ms:legacy?(legacy.mean_ms??0)*legacy.count-sum:null,
    legacy_bucket_counts:legacy?[...legacy.bucket_counts]:null,bucket_deltas:legacy?legacy.bucket_counts.map((n,i)=>n-buckets[i]):null},
   groups:reported,unpaired};},
 };
}
