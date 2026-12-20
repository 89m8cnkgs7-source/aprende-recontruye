import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import { retrievePage } from './retrieve.mjs';

const publicLookup = async () => [{ address: '8.8.8.8', family: 4 }];
function fakeTransport({ status = 200, headers = { 'content-type': 'text/plain' }, body = 'hello' } = {}, calls = []) {
  return (options, callback) => {
    calls.push(options);
    const request = new EventEmitter();
    request.end = () => queueMicrotask(() => {
      const response = Readable.from([Buffer.from(body)]);
      response.statusCode = status;
      response.headers = headers;
      callback(response);
    });
    request.destroy = (error) => request.emit('error', error);
    return request;
  };
}

test('rejects private literal before transport', async () => {
  const calls = [];
  const result = await retrievePage('https://<scrubbed-url-domain>', { lookup: publicLookup, transport: fakeTransport({}, calls) });
  assert.equal(result.ok, false);
  assert.equal(calls.length, 0);
});

test('rejects mixed DNS without connecting', async () => {
  const calls = [];
  const lookup = async () => [{ address: '8.8.8.8', family: 4 }, { address: '10.0.0.1', family: 4 }];
  const result = await retrievePage('https://<scrubbed-url-domain>', { lookup, transport: fakeTransport({}, calls) });
  assert.equal(result.ok, false);
  assert.equal(calls.length, 0);
});

test('pins the public IP and returns bounded text', async () => {
  const calls = [];
  const result = await retrievePage('https://<scrubbed-url-domain>/article?q=1', { lookup: publicLookup, transport: fakeTransport({}, calls) });
  assert.deepEqual(result, { ok: true, text: 'hello' });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].servername, 'example.com');
  assert.equal(calls[0].rejectUnauthorized, true);
  assert.equal(calls[0].path, '/article?q=1');
  calls[0].lookup('example.com', {}, (error, address) => { assert.equal(error, null); assert.equal(address, '8.8.8.8'); });
});

test('rejects redirect to private IP before second transport call', async () => {
  const calls = [];
  const transport = fakeTransport({ status: 302, headers: { location: 'https://<scrubbed-url-domain>' }, body: '' }, calls);
  const result = await retrievePage('https://<scrubbed-url-domain>', { lookup: publicLookup, transport });
  assert.equal(result.ok, false);
  assert.equal(calls.length, 1);
});

test('rejects excessive body', async () => {
  const result = await retrievePage('https://<scrubbed-url-domain>', { lookup: publicLookup, transport: fakeTransport({ body: 'x'.repeat(2_000_001) }) });
  assert.equal(result.ok, false);
});

test('rejects unsupported content type', async () => {
  const result = await retrievePage('https://<scrubbed-url-domain>', { lookup: publicLookup, transport: fakeTransport({ headers: { 'content-type': 'application/octet-stream' } }) });
  assert.equal(result.ok, false);
});
