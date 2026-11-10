// Owned transport boundary: terminating this worker closes even unresolved CRI HTTP/WS setup.
import assert from 'node:assert/strict';
import {parentPort,workerData} from 'node:worker_threads';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const {source,target,url}=workerData;
const {default:CDP}=await import(pathToFileURL(join(source,'node_modules/chrome-remote-interface/index.js')).href);
const client=await CDP({host:'127.0.0.1',port:9418,target});
// The parent revalidates its owned process/listener/exact tab before this fixed action.
let navigated=false;
parentPort.on('message',async command=>{
 assert.equal(command,'navigate');assert.equal(navigated,false);navigated=true;
 await client.Page.enable();
 await client.Page.addScriptToEvaluateOnNewDocument({source:'globalThis.__PIXI_APP_INIT__ = (app) => { globalThis.__PIXI_APP__ = app; };'});
 await client.Page.navigate({url});
 parentPort.postMessage('navigated');
});
parentPort.postMessage('connected');
