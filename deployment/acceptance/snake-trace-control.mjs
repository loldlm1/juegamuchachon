// Private actual-image gate. Unit fixtures for this module are synthetic only.
const predecessor='7a9642fd0caa9e2b5b0253f0f916e2641621b55a';
const duration=10000,budget=2;
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const integer=v=>Number.isSafeInteger(v)&&v>=0;
const keys=(value,expected)=>object(value)&&Object.keys(value).sort().join(',')===expected.split(',').sort().join(',');
const must=(v,code)=>{if(!v)throw new Error(code);};
function context({matchId,revision}){
 must(typeof matchId==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(matchId)&&typeof revision==='string'&&/^[a-f0-9]{40}$/.test(revision)&&revision!==predecessor,'trace_control_context');
}
function checked(proof,revision){
 must(keys(proof,'no_start_before,no_start_after,distribution_none,uid,control_private,revision,began_at_ms,result')&&proof.no_start_before===true&&proof.no_start_after===true&&proof.distribution_none===true&&proof.uid===10002&&proof.control_private===true&&proof.revision===revision&&integer(proof.began_at_ms)&&object(proof.result),'trace_control_no_start');
 return proof.result;
}
export async function activateSnakeTrace({matchId,revision,selectedRevision,enabled,evaluate,pause,now=Date.now}){
 context({matchId,revision});must(enabled===true&&revision===selectedRevision,'trace_control_context');
 const args={matchId,revision},deadline=now()+8000,request=await evaluate('request',args),receipt=checked(request,revision);
 must(keys(receipt,'sequence,run_id,status')&&integer(receipt.sequence)&&receipt.sequence>=1&&receipt.sequence<=1000000&&receipt.run_id===matchId&&receipt.status==='queued','trace_control_status');
 for(let attempt=0;attempt<6&&now()<deadline;attempt++){
  const status=checked(await evaluate('status',args),revision);
  must(keys(status,'schema,sequence,result,run_id,active_until_ms,observed_at_ms')&&status.schema==='game-trace-control-v1'&&integer(status.sequence)&&status.sequence<=receipt.sequence&&integer(status.observed_at_ms)&&integer(status.active_until_ms),'trace_control_status');
  if(status.sequence===receipt.sequence&&status.result==='applied'){
   must(status.run_id===matchId&&status.observed_at_ms>=request.began_at_ms&&status.active_until_ms>status.observed_at_ms&&status.active_until_ms-status.observed_at_ms<=duration,'trace_control_status');
   return {matchId,revision,sequence:receipt.sequence,requested_at_ms:request.began_at_ms,applied_at_ms:status.observed_at_ms,active_until_ms:status.active_until_ms,duration_ms:duration,event_budget:budget};
  }
  must(['ready','processing'].includes(status.result),'trace_control_status');
  await pause(250);
 }
 throw new Error('trace_control_not_applied');
}
export async function collectSnakeTrace({activation,evaluate}){
 must(object(activation),'trace_control_context');context(activation);
 const result=checked(await evaluate('read',activation),activation.revision);
 must(keys(result,'schema,match_id,run_id,revision,game_release,rules_version,snapshot_queued,observed_first_ms,observed_last_ms')&&result.schema==='local-snake-trace-v1'&&result.match_id===activation.matchId&&result.run_id===activation.matchId&&result.revision===activation.revision&&result.game_release==='0.2.0'&&result.rules_version==='snake-configured-steering-rules-v1'&&result.snapshot_queued===budget&&integer(result.observed_first_ms)&&integer(result.observed_last_ms)&&result.observed_first_ms>=activation.requested_at_ms&&result.observed_last_ms>=result.observed_first_ms&&result.observed_last_ms<=activation.active_until_ms,'trace_control_observations');
 return {match_id:activation.matchId,revision:activation.revision,sequence:activation.sequence,status:'applied',duration_ms:duration,event_budget:budget,snapshot_queued:result.snapshot_queued,observed_first_ms:result.observed_first_ms,observed_last_ms:result.observed_last_ms,no_start_verified:true,distribution_none:true,uid:10002,private_control_permissions:true,observation_only:true};
}
export async function runSnakeTraceProof({play,enabled,...options}){
 let activation,calls=0;
 const onRunning=enabled?async matchId=>{
  must(++calls===1,'trace_control_order');
  activation=await activateSnakeTrace({...options,enabled,matchId});
 }:undefined;
 const path=await play(onRunning);
 if(!enabled)return {path};
 must(calls===1&&activation&&typeof path==='string'&&path.endsWith('/'+activation.matchId),'trace_control_order');
 return {path,trace:await collectSnakeTrace({activation,evaluate:options.evaluate})};
}
export function parseTraceControlOutput(raw){
 must(typeof raw==='string'&&Buffer.byteLength(raw)<=8192,'trace_control_output');
 const lines=raw.split('\n').filter(line=>line.startsWith('LOCAL_TRACE:'));
 must(lines.length===1,'trace_control_output');
 try{const value=JSON.parse(lines[0].slice(12));must(object(value),'trace_control_output');return value;}catch{throw new Error('trace_control_output');}
}
export function traceControlCode(action,{matchId,revision}){
 context({matchId,revision});must(['request','status','read'].includes(action),'trace_control_context');
 const operation=action==='request'?`{:ok, result} = Juegamuchachon.Diagnostics.Control.request_trace("${matchId}", ${duration}, ${budget})`:action==='status'?'{:ok, result} = Juegamuchachon.Diagnostics.Control.status()':`
{:ok, events} = Juegamuchachon.Diagnostics.Journal.read(match_id: "${matchId}", limit: 200, max_bytes: 65536)
traces = Enum.filter(events, &(&1["phase"] == "snapshot_queued"))
true = length(traces) == ${budget}
true = Enum.all?(traces, fn e -> e["schema"] == "game-incident-v1" and e["environment"] == "staging" and e["source"] == "server" and e["mode"] == "match" and e["component"] == "runtime" and e["causality"] == "observation_only" and e["match_id"] == "${matchId}" and e["run_id"] == "${matchId}" and e["deployment_release"] == "${revision}" and e["game"] == "snake-primitive" and e["game_release"] == "0.2.0" and e["rules_version"] == "snake-configured-steering-rules-v1" end)
times = Enum.map(traces, & &1["observed_at_ms"])
result = %{schema: "local-snake-trace-v1", match_id: "${matchId}", run_id: "${matchId}", revision: "${revision}", game_release: "0.2.0", rules_version: "snake-configured-steering-rules-v1", snapshot_queued: length(traces), observed_first_ms: Enum.min(times), observed_last_ms: Enum.max(times)}
`;
 return `
no_start = fn -> Enum.all?([Juegamuchachon.Supervisor, Juegamuchachon.Repo, Juegamuchachon.Diagnostics.Journal], &(Process.whereis(&1) == nil)) end
true = no_start.()
distribution_none = fn -> System.fetch_env!("RELEASE_DISTRIBUTION") == "none" and Node.self() == :"nonode@nohost" end
true = distribution_none.()
true = Application.fetch_env!(:juegamuchachon, :environment) == :staging
true = System.fetch_env!("SOURCE_REVISION") == "${revision}"
%{uid: 10002} = File.stat!("/proc/self")
control_private = fn ->
  directory = Application.fetch_env!(:juegamuchachon, :game_incident_control_directory)
  true = directory == "/tmp/jm-game-incident-control"
  %{type: :directory, uid: 10002, mode: mode} = File.lstat!(directory)
  true = Bitwise.band(mode, 0o777) == 0o700
  true = Enum.all?(File.ls!(directory), &(&1 in ~w(status.json status.next request.json request.next)))
  Enum.all?(~w(status.json request.json), fn name ->
    case File.lstat(Path.join(directory, name)) do
      {:ok, %{type: :regular, uid: 10002, links: 1, mode: file_mode}} -> Bitwise.band(file_mode, 0o777) == 0o600
      {:error, :enoent} -> name == "request.json"
      _ -> false
    end
  end)
end
true = control_private.()
began_at_ms = System.system_time(:millisecond)
${operation}
true = no_start.()
true = distribution_none.()
true = control_private.()
IO.puts("LOCAL_TRACE:" <> Jason.encode!(%{no_start_before: true, no_start_after: true, distribution_none: true, uid: 10002, control_private: true, revision: "${revision}", began_at_ms: began_at_ms, result: result}))
`;
}
