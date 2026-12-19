import test from "node:test";
import assert from "node:assert/strict";
import { createRequestKeys } from "../src/services/useRequestKey.js";

test("retry an unconfirmed payment, then allow a new identical payment", () => {
  const [keyFor, confirm] = createRequestKeys();
  const first = keyFor("source", "recipient", 25);
  assert.ok(first);
  assert.equal(keyFor("source", "recipient", 25), first);
  confirm();
  assert.notEqual(keyFor("source", "recipient", 25), first);
});

test("different payment details and separate forms use distinct keys", () => {
  const [keyFor] = createRequestKeys();
  const [anotherForm] = createRequestKeys();
  const first = keyFor("source", 25);
  assert.notEqual(anotherForm("source", 25), first);
  assert.notEqual(keyFor("source", 26), first);
});
