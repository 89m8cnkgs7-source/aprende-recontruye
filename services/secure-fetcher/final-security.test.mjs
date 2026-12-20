import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { retrievePage } from './retrieve.mjs';

const publicLookup = async () => [{ address: '8.8.8.8', family: 4 }];

test('TLS handshake failure must reject the retrieval', async () => {
  let calls = 0;
  const transport = () => {
    calls++;
    const req = new EventEmitter();
    req.end = () => queueMicrotask(() => req.emit('error', new Error('CERT_HAS_EXPIRED')));
    req.destroy = () => {};
    return req;
  };
  const result = await retrievePage('https://<scrubbed-url-domain>', { lookup: publicLookup, transport });
  assert.equal(result.ok, false);
  assert.equal(calls, 1);
});

test('DNS rebinding to a private address before a redirect cannot open a second connection', async () => {
  let dnsCalls = 0;
  let connections = 0;
  const lookup = async () => (++dnsCalls === 1 ? [{ address: '8.8.8.8', family: 4 }] : [{ address: '127.0.0.1', family: 4 }]);
  const transport = (_options, callback) => {
    connections++;
    const req = new EventEmitter();
    req.end = () => queueMicrotask(() => {
      const response = new EventEmitter();
      response.statusCode = 302;
      response.headers = { location: '/next' };
      response.destroy = () => {};
      callback(response);
    });
    req.destroy = () => {};
    return req;
  };
  const result = await retrievePage('https://<scrubbed-url-domain>', { lookup, transport });
  assert.equal(result.ok, false);
  assert.equal(connections, 1);
});
