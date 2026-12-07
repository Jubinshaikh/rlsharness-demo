import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCatalog,inspect,limit} from '../preflight-core.mjs';
import {sampleCurrent,sampleBaseline} from '../sample-exports.mjs';
const parse=x=>parseCatalog(JSON.stringify(x));
test('original vs reviewed: two existing-row predicates changed',()=>{
  const report=inspect(parse(sampleCurrent),parse(sampleBaseline));
  assert.equal(report.comparison,'DRIFT');
  assert.deepEqual(report.changes.map(x=>x.path.at(-1)),['using','using']);
  assert.equal(report.review.length,2);
});
test('arbitrary names, changed privileges and independent first review',()=>{
  const raw=structuredClone(sampleBaseline);
  raw.tables[0].name='orders';raw.tables[0].access.anon=structuredClone(raw.tables[0].access.authenticated);
  const candidate=structuredClone(raw);candidate.tables[0].access.anon.table_privileges.push('TRUNCATE');
  const current=parse(candidate);
  const first=inspect(current,null);
  assert.equal(first.comparison,'NO BASELINE');assert.match(first.review[0].message,/anon.*TRUNCATE/);
  assert.deepEqual(inspect(current,parse(raw)).changes[0].path,['tables','orders','access','anon','table_privileges']);
});
test('Supabase exports, reordered policy and privilege lists',()=>{
  const reordered=structuredClone(sampleBaseline);
  reordered.tables[0].policies.reverse();reordered.tables[0].access.authenticated.table_privileges.reverse();
  assert.equal(inspect(parse([{snapshot:JSON.stringify(reordered)}]),parse(sampleBaseline)).comparison,'MATCH');
});
test('a missing table is drift and an empty standalone export is incomplete',()=>{
  const empty=parse({version:2,tables:[]});
  assert.equal(inspect(empty,parse(sampleBaseline)).changes[0].observed,false);
  assert.throws(()=>inspect(empty,null));assert.throws(()=>inspect(empty,empty));
});
test('rejects row data, malformed exports, duplicate keys or names and oversized input',()=>{
  assert.throws(()=>parse([{id:1,title:'document'}]));assert.throws(()=>parseCatalog('{'));
  assert.throws(()=>parseCatalog('{"version":2,"version":2,"tables":[]}'),/Duplicate/);
  const invalid=structuredClone(sampleBaseline);invalid.tables.push(invalid.tables[0]);assert.throws(()=>parse(invalid),/duplicate/i);
  assert.throws(()=>parseCatalog('a'.repeat(limit+1)),/2 MiB/);
});
