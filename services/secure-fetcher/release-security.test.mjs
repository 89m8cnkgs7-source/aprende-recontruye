import test from 'node:test';
import assert from 'node:assert/strict';
import { retrievePage } from './retrieve.mjs';

const publicLookup = async () => [{address:'8.8.8.8',family:4}];

test('DNS lookup must have an independent deadline', async () => {
  const lookup = () => new Promise(() => {});
  const result = await Promise.race([
    retrievePage('https://<scrubbed-url-domain>', {lookup}),
    new Promise(resolve => setTimeout(() => resolve('TIMEOUT'), 250))
  ]);
  assert.notEqual(result, 'TIMEOUT', 'DNS can hang indefinitely; fail closed with an independent timeout');
  assert.equal(result.ok, false);
});

test('invalid DNS answer family must not authorize a connection', async () => {
  let called = false;
  const lookup = async () => [{address:'8.8.8.8',family:6}];
  const transport = () => { called = true; throw new Error('must not connect'); };
  const result = await retrievePage('https://<scrubbed-url-domain>', {lookup,transport});
  assert.equal(result.ok,false);
  assert.equal(called,false);
});
