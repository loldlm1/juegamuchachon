// Pinned Playwright 1.64.1 retries ECONNRESET only. It serializes a POST body
// once before retrying; never rebuild a form, CSRF token or operation identity.
const maxRetries=1;
export const requestPolicy=Object.freeze({sdk:'Playwright 1.64.1',max_retries:maxRetries,retryable_network_code:'ECONNRESET',http_status_retries:false,scope:'setup and measured APIRequestContext GET/POST only',observed_retry_count:null,retry_count_note:'The public SDK does not expose retry counts; successful requests may have retried. Browser navigation and game protocol failures are unchanged.'});
const substeps=new Set(['html_read','csrf_read','form_post','health_read']);
const networkCodes=new Set(['ECONNRESET','ECONNREFUSED','ETIMEDOUT','ENOTFOUND','EAI_AGAIN','EPIPE','ECONNABORTED']);
class RequestFailure extends Error {
  constructor(code,diagnostic){super(code);this.diagnostic=Object.freeze(diagnostic);}
}
function networkFailure(error,method,substep){
  const firstLine=typeof error?.message==='string'?error.message.slice(0,512).split('\n',1)[0]:'';
  const network_code=[error?.code,error?.cause?.code,firstLine.match(/\b(?:ECONNRESET|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|EPIPE|ECONNABORTED)\b/)?.[0]].find(code=>networkCodes.has(code))||'unavailable';
  const failure_class=error?.name==='TimeoutError'||/\b(?:timeout|timed out)\b/i.test(firstLine)?'timeout':network_code==='unavailable'?'request_error':'network_error';
  return new RequestFailure('http_request_failed',{substep,method,failure_class,network_code,http_status:null});
}
async function response(context,method,path,options,substep){
  if(!substeps.has(substep))throw new Error('invalid_request_substep');
  try{
    const result=await context.request[method.toLowerCase()](path,{...options,maxRetries});
    if(method==='POST'?result.status()!==302:!result.ok())throw new RequestFailure(method==='POST'?'http_form_failed':'http_read_failed',{substep,method,failure_class:'http_status',network_code:'unavailable',http_status:result.status()});
    return result;
  }catch(error){if(error instanceof RequestFailure)throw error;throw networkFailure(error,method,substep);}
}
export function getResponse(context,path,substep='html_read'){return response(context,'GET',path,{},substep);}
export async function readHTML(context,path,substep='html_read'){
  const result=await getResponse(context,path,substep);
  try{return await result.text();}catch(error){throw networkFailure(error,'GET',substep);}
}
export function postForm(context,path,form){return response(context,'POST',path,{form,maxRedirects:0},'form_post');}
export function requestDiagnostic(error){return error instanceof RequestFailure?error.diagnostic:null;}
