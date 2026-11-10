import {execFileSync} from 'node:child_process'
import {performance} from 'node:perf_hooks'

export const runCombinedFixture=(file,args,{phase,deadline})=>{
 const timeout=Math.min(30000,Math.floor(deadline-performance.now()))
 if(timeout<=0)throw Error(`Fixture failed: ${phase} (case budget exhausted)`)
 try{
  return execFileSync(file,args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout,killSignal:'SIGKILL'})
 }catch(error){
  // Do not attach the original error: it includes private fixture code/output.
  const kind=error.code==='ETIMEDOUT'?'deadline exceeded':'child failed'
  throw Error(`Fixture failed: ${phase} (${kind})`)
 }
}
