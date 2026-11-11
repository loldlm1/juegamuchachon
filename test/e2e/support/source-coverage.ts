import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import type {Page} from '@playwright/test'

// Opt-in evidence from the existing journey; no instrumentation ships.
export async function startSourceCoverage(page:Page){
  if(process.env.REBULU_COVERAGE_DIR)await page.coverage.startJSCoverage({resetOnNavigation:false})
}
export async function saveSourceCoverage(page:Page,name:string){
  const directory=process.env.REBULU_COVERAGE_DIR
  if(!directory)return
  const entries=(await page.coverage.stopJSCoverage()).filter(entry=>new URL(entry.url).pathname==='/assets/js/app.js')
  if(!entries.length)throw Error('The actual app bundle was not captured')
  mkdirSync(directory,{recursive:true,mode:0o700})
  writeFileSync(join(directory,`${name}.json`),JSON.stringify({kind:'actual Phoenix browser journey',entries}),{mode:0o600})
}
