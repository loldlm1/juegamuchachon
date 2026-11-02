import test from 'node:test';
import assert from 'node:assert/strict';
import {StagingClient,parseHTTP} from '../../deployment/acceptance/client.mjs';
test('target actions require an explicit serialized window before SSH',async()=>{
  const original=process.env.ACCEPTANCE_TARGET_WINDOW;delete process.env.ACCEPTANCE_TARGET_WINDOW;
  try{await assert.rejects(()=>new StagingClient().release('start'),/serialized_target_handoff_required/);}finally{if(original!==undefined)process.env.ACCEPTANCE_TARGET_WINDOW=original;}
});
test('private clone HTTP parses cookies in memory and never follows a source redirect',()=>{
  const value=parseHTTP('HTTP/1.1 302 Found\r\nset-cookie: __Host-jm_staging_session=dummy; Secure; HttpOnly\r\nlocation: /admin/mfa/challenge\r\n\r\nbody');
  assert.equal(value.status,302);assert.equal(value.location,'/admin/mfa/challenge');assert.equal(value.cookie,'__Host-jm_staging_session=dummy');assert.equal(value.body,'body');
});
