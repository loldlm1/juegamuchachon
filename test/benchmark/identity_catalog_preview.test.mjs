import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previewMode, previewFrame } from '../../design/identity/catalog-preview-model.mjs';
const ready = { ready:true, failed:false, paused:false, staticChoice:false, reduced:false, visible:true, pageVisible:true, attached:true };
test('preview lifecycle separates preparation, errors, static choice and deliberate pause', () => {
  assert.equal(previewMode({...ready, ready:false}), 'loading');
  assert.equal(previewMode({...ready, failed:true}), 'error');
  assert.equal(previewMode({...ready, reduced:true}), 'static');
  assert.equal(previewMode({...ready, staticChoice:true}), 'static');
  assert.equal(previewMode({...ready, paused:true}), 'paused');
  assert.equal(previewMode(ready), 'running');
});
test('hidden, offscreen and detached work suspends without forgetting pause', () => {
  for (const key of ['visible','pageVisible','attached']) assert.equal(previewMode({...ready, [key]:false}), 'suspended');
  assert.equal(previewMode({...ready, paused:true, visible:false}), 'paused');
  assert.equal(previewMode({...ready, paused:true, pageVisible:false}), 'paused');
});
test('the original local scene follows a bounded repeat without gameplay state', () => {
  assert.deepEqual(previewFrame(0), previewFrame(12000));
  for (let t=0;t<12000;t+=100) {
    const f=previewFrame(t);
    assert.equal(f.length,2);
    for (const [x,y] of f) { assert.ok(Number.isFinite(x)&&Math.abs(x)<=45); assert.ok(Number.isFinite(y)&&Math.abs(y)<=30); }
  }
});
