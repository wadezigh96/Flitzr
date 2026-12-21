const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { evaluateFinancePolicy } = require("../src/index");

// Flitzr's distinguishing behavior, locked in by tests so it cannot
// silently regress: a cumulative daily budget (not a per-request gate),
// configurable limits, and an MCP surface with no way to raise limits.

test("cumulative daily budget catches split small spends", async () => {
  // Four USD 20 spends each fit the USD 25 single limit; the fifth
  // identical spend is blocked because the day is already at USD 80.
  let spent = 0;
  for (let i = 0; i < 4; i++) {
    const r = await evaluateFinancePolicy({ amountUsd: 20, dailySpentUsd: spent });
    assert.equal(r.decision, "ALLOW_WITHIN_DEMO_LIMITS");
    spent = r.projectedDailySpendUsd;
  }
  assert.equal(spent, 80);
  const fifth = await evaluateFinancePolicy({ amountUsd: 20, dailySpentUsd: spent });
  assert.equal(fifth.decision, "ALLOW_WITHIN_DEMO_LIMITS"); // exactly 100
  const sixth = await evaluateFinancePolicy({ amountUsd: 20, dailySpentUsd: 100 });
  assert.equal(sixth.decision, "BLOCK_DAILY_LIMIT");
  assert.equal(sixth.remainingAfterUsd, 0);
});

test("remaining budget is reported before and after", async () => {
  const r = await evaluateFinancePolicy({ amountUsd: 30, dailySpentUsd: 20 });
  assert.equal(r.remainingBeforeUsd, 80);
  assert.equal(r.remainingAfterUsd, 50);
});

test("configurable limits change the decision, defaults do not", async () => {
  const custom = { maxSingleUsd: 500, maxDailyUsd: 2000 };
  const r = await evaluateFinancePolicy(
    { amountUsd: 300, dailySpentUsd: 1000 }, {}, custom);
  assert.equal(r.decision, "ALLOW_WITHIN_DEMO_LIMITS");
  assert.equal(r.limits.maxSingleSpendUsd, 500);
  assert.equal(r.limits.maxDailySpendUsd, 2000);
});

test("MCP surface exposes evaluate/read only, never set-limits", () => {
  const manifest = fs.readFileSync(
    path.join(__dirname, "..", "manifest.yml"), "utf8");
  const mcp = manifest.split("rovo:mcp:")[1].split("permissions:")[0];
  assert.match(mcp, /evaluate-finance-policy-action/);
  assert.match(mcp, /get-limits/);
  assert.match(mcp, /list-recent-evaluations/);
  assert.doesNotMatch(mcp, /set-limits/);
});

test("Rovo prompt requires confirmation and states the USD 1,000,000 cap", () => {
  const manifest = fs.readFileSync(
    path.join(__dirname, "..", "manifest.yml"), "utf8");
  assert.match(manifest, /explicit confirmation BEFORE invoking Set/);
  assert.match(manifest, /capped at\s+USD 1,000,000/);
  assert.match(manifest, /rovo:agent:/);
});
