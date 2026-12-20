import test from "node:test";
import assert from "node:assert/strict";

import {
  isBlockedIP,
  validateDnsResults,
} from "./server.mjs";

test("Bloquea direcciones privadas IPv4", () => {
  for (const ip of [
    "127.0.0.1",
    "10.0.0.1",
    "192.168.1.1",
    "169.254.169.254",
  ]) {
    assert.equal(isBlockedIP(ip), true, ip);
  }
});

test("Bloquea direcciones IPv6", () => {
  for (const ip of [
    "::1",
    "::",
    "fc00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
  ]) {
    assert.equal(isBlockedIP(ip), true, ip);
  }
});

test("Acepta direcciones IPv4 públicas de prueba", () => {
  assert.equal(isBlockedIP("8.8.8.8"), false);
  assert.equal(isBlockedIP("1.1.1.1"), false);
});

test("Rechaza DNS con direcciones privadas", async () => {
  const lookup = async () => [
    { address: "8.8.8.8", family: 4 },
    { address: "192.168.1.1", family: 4 },
  ];

  const result = await validateDnsResults(
    "ejemplo.test",
    lookup,
  );

  assert.equal(result.ok, false);
});

test("Acepta DNS con direcciones públicas", async () => {
  const lookup = async () => [
    { address: "8.8.8.8", family: 4 },
    { address: "1.1.1.1", family: 4 },
  ];

  const result = await validateDnsResults(
    "ejemplo.test",
    lookup,
  );

  assert.equal(result.ok, true);
});
test("Bloquea direcciones IPv4 especiales", () => {
  for (const ip of [
    "192.0.2.1",
    "198.51.100.1",
    "203.0.113.1",
    "192.88.99.1",
    "198.19.0.1",
    "255.255.255.255",
  ]) {
    assert.equal(isBlockedIP(ip), true, ip);
  }
});