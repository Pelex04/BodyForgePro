import test from "node:test";
import assert from "node:assert/strict";
import { normalisePhone } from "../supabase/functions/_shared/phone.ts";

test("accepts local, international and plus formats", () => {
  assert.equal(normalisePhone("0991234567", "airtel"), "0991234567");
  assert.equal(normalisePhone("+265991234567", "airtel"), "0991234567");
  assert.equal(normalisePhone("265881234567", "tnm"), "0881234567");
  assert.equal(normalisePhone("881234567", "tnm"), "0881234567");
  assert.equal(normalisePhone("099 123 4567", "airtel"), "0991234567");
});

test("accepts both prefixes for each operator", () => {
  assert.equal(normalisePhone("0981234567", "airtel"), "0981234567");
  assert.equal(normalisePhone("0891234567", "tnm"), "0891234567");
});

test("rejects a number that belongs to the other operator", () => {
  assert.equal(normalisePhone("0881234567", "airtel"), null);
  assert.equal(normalisePhone("0991234567", "tnm"), null);
});

test("rejects malformed numbers", () => {
  assert.equal(normalisePhone("099123", "airtel"), null);
  assert.equal(normalisePhone("abc", "airtel"), null);
  assert.equal(normalisePhone("", "tnm"), null);
});
