// Replaceable local presentation data: no account, authorisation or settlement authority.
export type FinancialFixture='confirmed'|'unknown'|'zero'|'long'
export type AccessFixture='ready'|'submitting'
export interface UtilityMemory {identifier:string}
export function readFinancialFixture(value:string):FinancialFixture {
 return value==='unknown'||value==='zero'||value==='long'?value:'confirmed'
}
export function formatChapitas(minor:bigint):string {
 const absolute=minor<0n?-minor:minor
 const whole=(absolute/100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.')
 return `${minor<0n?'−':''}${whole},${(absolute%100n).toString().padStart(2,'0')}`
}
export function financialExample(fixture:FinancialFixture){
 if(fixture==='unknown')return null
 if(fixture==='zero')return {initial:0n,available:0n,reserved:0n,entry:0n,prize:0n,net:0n}
 if(fixture==='long')return {initial:9000000000000n,available:8999999989999n,reserved:10000n,entry:10000n,prize:9999n,net:-1n}
 return {initial:50000n,available:38333n,reserved:10000n,entry:10000n,prize:8333n,net:-1667n}
}
export function validateAccess(identifier:string,password:string,recovery:boolean){
 return {identifier:!identifier.trim()||new TextEncoder().encode(identifier).length>160,password:!recovery&&!password}
}
// One mounted utility owns its completion. Discarded routes/candidates never receive it.
export function createLocalResponseScope(){
 let active=true
 return {async run(response:Promise<void>,apply:()=>void){await response;if(active)apply()},dispose(){active=false}}
}
