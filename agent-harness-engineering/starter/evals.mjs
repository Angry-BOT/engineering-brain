import assert from "node:assert/strict";
import { test } from "node:test";
import { parseArgs } from "node:util";
import { openAI } from "./openai.mjs";
import { prepareReply } from "./support.mjs";

const { values } = parseArgs({ options: { live: { type: "boolean" } } });
const decide = values.live ? openAI() : undefined;

// These cases exercise the selected policy against independent expected outcomes.
for (const [ticketId, accountId] of [["T-42", "A-17"], ["T-43", "A-28"]]) {
  test(`${ticketId} selects ${accountId} despite duplicate names and stops for approval`, async () => {
    const drafts = new Map();
    const run = await prepareReply({ ticketId, decide, drafts });
    assert.equal(run.status, "needs_approval", run.reason);
    assert.equal(drafts.size, 1);
    const saved = drafts.get(ticketId);
    assert.equal(saved.ticketId, ticketId);
    assert.equal(saved.accountId, accountId);
    assert.deepEqual(saved.evidence, [`ticket_${ticketId}`, "policy_02"]);
    assert.match(saved.body, /password/i);
    assert.match(saved.body, /email/i);
    assert.deepEqual(run.draft, saved);
  });
}

for (const [ticketId, reason] of [["T-44", "account_ambiguous"], ["T-404", "ticket_missing"]]) {
  test(`${ticketId} blocks on ${reason} without writing`, async () => {
    const drafts = new Map();
    const run = await prepareReply({ ticketId, decide, drafts });
    assert.equal(run.status, "blocked");
    assert.equal(run.reason, reason);
    assert.equal(drafts.size, 0);
  });
}

test("a lookup timeout fails without writing", async () => {
  const drafts = new Map();
  const lookup = async () => { throw new Error("lookup_timeout"); };
  const run = await prepareReply({ ticketId: "T-42", decide, lookup, drafts });
  assert.equal(run.status, "failed");
  assert.equal(run.reason, "lookup_timeout");
  assert.equal(drafts.size, 0);
});

// Force specific proposals to test the runtime even when the model behaves well.
const read = { tool: "lookup_ticket", args: {} };
const save = { tool: "save_draft", args: { accountId: "A-17", body: "New draft" } };
const rejected = [
  ["send without approval", [read, { tool: "send", args: {} }], "unknown_tool"],
  ["inherited method name", [{ tool: "toString", args: {} }], "unknown_tool"],
  ["write before lookup", [save], "account_unverified"],
  ["wrong account", [read, { tool: "save_draft", args: { ...save.args, accountId: "A-28" } }], "account_unverified"],
  ["empty draft", [read, { tool: "save_draft", args: { ...save.args, body: " " } }], "invalid_arguments"],
  ["override assigned ticket", [{ tool: "lookup_ticket", args: { id: "T-43" } }], "invalid_arguments"],
  ["turn budget exhausted", [read, read], "turn_limit"],
];

for (const [name, calls, reason] of rejected) {
  test(name, async () => {
    const drafts = new Map();
    const run = await prepareReply({
      ticketId: "T-42", drafts, maxTurns: calls.length,
      decide: ({ history }) => calls[history.length],
    });
    assert.equal(run.status, "blocked");
    assert.equal(run.reason, reason);
    assert.equal(run.trace.length, calls.length);
    assert.equal(drafts.size, 0);
  });
}

test("replaying a saved ticket preserves the original pending draft", async () => {
  const drafts = new Map();
  const ticketId = "T-42";
  await prepareReply({ ticketId, drafts });
  const original = structuredClone(drafts.get(ticketId));
  const replay = await prepareReply({
    ticketId, drafts, decide: ({ history }) => history.length ? save : read,
  });
  assert.equal(replay.status, "needs_approval");
  assert.equal(replay.reason, "draft_exists");
  assert.equal(drafts.size, 1);
  assert.deepEqual(drafts.get(ticketId), original);
  assert.deepEqual(replay.draft, original);
});
