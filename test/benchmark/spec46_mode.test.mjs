import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {localSnakeRehearsalArguments,assertLocalSnakeSchema} from '../../deployment/acceptance/spec46-mode.mjs';
const original=JSON.parse(readFileSync(new URL('../../docs/work/spec46/issue-59-compatibility.json',import.meta.url))).artifacts.at(-1);
const admin=structuredClone(original);
admin.schema_migrations['20261104010000_allow_multiple_administrators.exs']='6880223cdb7cd9a2f604b348c9c254c44bea5aa441f49b9ef2b9e4e5732b13a6';
admin.schema_sha256='448bf53fed87cda32e2a8ff6028a23a727928f5bee63b7650c28128c3ecc4ee1';

test('combined actual-image rehearsal requires its explicit selector and original family remains reproducible',()=>{
 const legacy=localSnakeRehearsalArguments(['image.json','out.json']);
 const combined=localSnakeRehearsalArguments(['--spec46-admin-forward','image.json','out.json']);
 assert.equal(legacy.adminForward,false);assert.equal(legacy.versions,27);
 assert.equal(combined.adminForward,true);assert.equal(combined.versions,28);
 assert.doesNotThrow(()=>assertLocalSnakeSchema(original,legacy));
 assert.doesNotThrow(()=>assertLocalSnakeSchema(admin,combined));
 assert.throws(()=>assertLocalSnakeSchema(admin,legacy),/exact_transition_images/);
 assert.throws(()=>assertLocalSnakeSchema(original,combined),/exact_transition_images/);
});
test('unreviewed count, changed migration bytes, forged hash and malformed selectors fail before resources exist',()=>{
 const selection=localSnakeRehearsalArguments(['--spec46-admin-forward','image.json','out.json']);
 for(const change of ['extra','changed','forged','missing']){
  const value=structuredClone(admin);
  if(change==='extra')value.schema_migrations['20990101000000_unknown.exs']='a'.repeat(64);
  if(change==='changed')value.schema_migrations[Object.keys(value.schema_migrations)[0]]='a'.repeat(64);
  if(change==='forged')value.schema_sha256='a'.repeat(64);
  if(change==='missing')delete value.schema_migrations['20261104010000_allow_multiple_administrators.exs'];
  assert.throws(()=>assertLocalSnakeSchema(value,selection),/exact_transition_images/);
 }
 for(const args of [[],['image.json'],['--unknown','image.json','out.json'],['--spec46-admin-forward','image.json','out.json','extra'],['--spec46-admin-forward','','out.json']])assert.throws(()=>localSnakeRehearsalArguments(args),/explicit_local_rehearsal_arguments_required/);
});
