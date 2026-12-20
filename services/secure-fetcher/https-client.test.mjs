import test from "node:test";
import assert from "node:assert/strict";

import { createPinnedHttpsOptions } from "./https-client.mjs";

test("Conserva el dominio original para TLS", () => {
  const options = createPinnedHttpsOptions("example.com", "8.8.8.8");

  assert.equal(options.hostname, "example.com");
  assert.equal(options.servername, "example.com");
  assert.equal(options.rejectUnauthorized, true);
  assert.equal(options.port, 443);
});

test("Utiliza la IP indicada sin resolver DNS", () => {
  const options = createPinnedHttpsOptions("example.com", "8.8.8.8");

  options.lookup("example.com", {}, (error, address, family) => {
    assert.equal(error, null);
    assert.equal(address, "8.8.8.8");
    assert.equal(family, 4);
  });
});

test("Rechaza direcciones IP inválidas", () => {
  assert.throws(() => {
    createPinnedHttpsOptions("example.com", "direccion-invalida");
  });
});

test("Rechaza una IP como dominio original", () => {
  assert.throws(() => {
    createPinnedHttpsOptions("127.0.0.1", "8.8.8.8");
  });
});
test("Rechaza destinos HTTPS privados", () => {
  for (const address of [
    "127.0.0.1",
    "10.0.0.1",
    "192.168.1.1",
    "169.254.169.254",
  ]) {
    assert.throws(() => {
      createPinnedHttpsOptions("example.com", address);
    });
  }
});