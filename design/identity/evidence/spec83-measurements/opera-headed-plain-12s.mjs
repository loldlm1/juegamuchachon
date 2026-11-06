import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import os from 'node:os';
const require=createRequire(process.cwd()+'/package.json'); const {chromium}=require('@playwright/test');
const flags=['--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--no-default-browser-check'];
const report={startedAt:new Date().toISOString(),mode:'Actual Opera headed isolated temporary profile, same flags as primary; loopback CSS text document, no artwork or application script',sourceCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),diagnosticSourceSha256:createHash('sha256').update(await readFile(new URL(import.meta.url))).digest('hex'),flags,display:process.env.DISPLAY,product:execFileSync('/usr/bin/opera',['--version'],{encoding:'utf8'}).trim(),host:{cpu:os.cpus()[0].model,memory:os.totalmem(),loadAtStart:os.loadavg()},conditions:'Coordinated no own tests/screenshots/coverage/generation. Normal owner Opera/root4174/remote desktop untouched; host contention uncontrolled.'};
let browser;
try {
 browser=await chromium.launch({headless:false,executablePath:'/usr/bin/opera',args:flags}); report.engine=browser.version();
 const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
 await page.goto(process.env.BASE_URL+'/tokens.css'); await page.waitForTimeout(1500);
 report.start=await page.evaluate(()=>({visible:document.visibilityState,focus:document.hasFocus(),ua:navigator.userAgent,canvas:document.querySelectorAll('canvas').length,scripts:document.scripts.length}));
 report.sample=await page.evaluate(()=>new Promise(resolve=>{const start=performance.now(),rows=[];let previous,raf;const tick=t=>{rows.push({sinceStartMs:performance.now()-start,intervalMs:previous===undefined?null:t-previous});previous=t;raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);setTimeout(()=>{cancelAnimationFrame(raf);resolve({elapsedMs:performance.now()-start,callbacks:rows.length,rows,visible:document.visibilityState,focus:document.hasFocus()});},12000);}));
 report.status='complete-diagnostic';
} catch(error){report.status='failed';report.error=String(error);process.exitCode=1;}
finally{report.finishedAt=new Date().toISOString();report.host.loadAtEnd=os.loadavg();await writeFile('/tmp/jm-spec83-94-primary/opera-headed-plain-12s.json',JSON.stringify(report));await browser?.close();}
console.log(JSON.stringify({status:report.status,callbacks:report.sample?.callbacks,path:'/tmp/jm-spec83-94-primary/opera-headed-plain-12s.json'}));
