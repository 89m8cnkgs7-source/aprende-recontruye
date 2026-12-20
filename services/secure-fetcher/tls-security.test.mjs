import test from "node:test";
import assert from "node:assert/strict";
import { checkServerIdentity } from "node:tls";

import { createPinnedHttpsOptions } from "./https-client.mjs";

test("Exige verificar certificados TLS", () => {
  const options = createPinnedHttpsOptions(
    "example.com",
    "8.8.8.8",
  );

  assert.equal(options.rejectUnauthorized, true);
  assert.equal(options.servername, "example.com");
});

test("Rechaza certificados de otro dominio", () => {
  const certificate = {
    subject: { CN: "otro-dominio.test" },
    subjectaltname: "DNS:otro-dominio.test",
  };

  const error = checkServerIdentity(
    "example.com",
    certificate,
  );

  assert.ok(error instanceof Error);
});

test("Conserva la IP autorizada", () => {
  const options = createPinnedHttpsOptions(
    "example.com",
    "8.8.8.8",
  );

  options.lookup(
    "example.com",
    {},
    (error, address, family) => {
      assert.equal(error, null);
      assert.equal(address, "8.8.8.8");
      assert.equal(family, 4);
    },
  );
});