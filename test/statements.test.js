import test from "node:test";
import assert from "node:assert/strict";
import { merchants, summarizeText } from "../src/services/merchants.js";

test("merchant recognition matches complete names", () => {
  assert.deepEqual(merchants("AMZN order + Swiggy & swiggy"), ["Amazon", "Swiggy"]);
  assert.deepEqual(merchants("cola"), []);
});

test("reconciliation preserves paise and detects mismatched or incomplete totals", () => {
  const bts = "Opening Credits Debits Closing\n1,000.00 500.10 250.01 1,250.09";
  assert.equal(summarizeText(bts).balanced, true);
  assert.equal(summarizeText(bts).totals.Closing, 125009);
  const scan = "Opening balance 50.00\nCredits 2.00\nTotal debits 1.00\nClosing balance 40.00";
  assert.equal(summarizeText(scan).balanced, false);
  assert.equal(summarizeText("Opening balance 50.00").balanced, null);
});
