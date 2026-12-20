import test from 'node:test';
import assert from 'node:assert/strict';
import { isBlockedIP, validateDnsResults } from './server.mjs';

const blocked = ['0.0.0.0','10.0.0.1','100.64.0.1','127.0.0.1','169.254.169.254','172.16.0.1','192.168.1.1','192.0.2.1','192.88.99.1','198.18.0.1','198.51.100.1','203.0.113.1','224.0.0.1','255.255.255.255','::1','::ffff:127.0.0.1'];
for (const ip of blocked) test(`blocks ${ip}`, () => assert.equal(isBlockedIP(ip), true));

test('rejects inconsistent DNS answer family', async () => {
  assert.deepEqual(await validateDnsResults('example.com', async () => [{address:'8.8.8.8',family:6}]), {ok:false});
});

test('rejects oversized DNS response', async () => {
  assert.deepEqual(await validateDnsResults('example.com', async () => Array.from({length:33}, () => ({address:'8.8.8.8',family:4}))), {ok:false});
});
