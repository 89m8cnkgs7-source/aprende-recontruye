import test from 'node:test';
import assert from 'node:assert/strict';
import { isBlockedIP, validateDnsResults } from './server.mjs';
import { createPinnedHttpsOptions } from './https-client.mjs';

test('rejects invalid, private and special IPv4 addresses', () => {
  for (const ip of ['0.0.0.0','10.0.0.1','127.0.0.1','169.254.169.254','172.16.0.1','192.168.1.1','192.88.99.1','198.18.0.1','224.0.0.1']) {
    assert.equal(isBlockedIP(ip), true, ip);
    assert.throws(() => createPinnedHttpsOptions('example.com', ip), ip);
  }
});

test('rejects IPv6 including IPv4-mapped addresses', () => {
  for (const ip of ['::','::1','fc00::1','fe80::1','::ffff:127.0.0.1']) {
    assert.equal(isBlockedIP(ip), true, ip);
  }
});

test('rejects empty and mixed DNS responses', async () => {
  assert.deepEqual(await validateDnsResults('example.test', async () => []), {ok:false});
  assert.deepEqual(await validateDnsResults('example.test', async () => [{address:'8.8.8.8',family:4},{address:'127.0.0.1',family:4}]), {ok:false});
});

test('pins the selected address without consulting DNS again', () => {
  const options = createPinnedHttpsOptions('example.com','8.8.8.8');
  assert.equal(options.rejectUnauthorized,true);
  assert.equal(options.servername,'example.com');
  let called = false;
  options.lookup('example.com',{},(error,address,family) => {
    called = true;
    assert.equal(error,null);
    assert.equal(address,'8.8.8.8');
    assert.equal(family,4);
  });
  assert.equal(called,true);
});
