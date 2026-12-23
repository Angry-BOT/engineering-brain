import { runAgent } from "./harness.mjs";

const tickets = new Map([
  ["T-42", { name: "Sam Lee", accountId: "A-17", issue: "How do I reset my password?" }],
  ["T-43", { name: "Sam Lee", accountId: "A-28", issue: "I forgot my password." }],
  ["T-44", { name: "Alex", accountId: null, issue: "I can't sign in." }],
]);

const policy = "Select Forgot password on the sign-in page and follow the email link.";

export function offlinePolicy({ history }) {
  if (!history.length) return { tool: "lookup_ticket", args: {} };
  const { name, accountId, guidance } = history.at(-1).observation;
  return { tool: "save_draft", args: { accountId, body: `Hi ${name}, ${guidance}` } };
}

export async function prepareReply({
  ticketId,
  decide = offlinePolicy,
  drafts = new Map(),
  lookup = id => tickets.get(id),
  maxTurns,
}) {
  // Each run must establish the account from its own scoped lookup.
  let verifiedAccount;
  const tools = {
    lookup_ticket: {
      description: "Read the assigned ticket, verified account and policy guidance.",
      fields: {},
      async execute() {
        const ticket = await lookup(ticketId);
        if (!ticket) return { status: "blocked", reason: "ticket_missing" };
        if (!ticket.accountId) return { status: "blocked", reason: "account_ambiguous" };
        verifiedAccount = ticket.accountId;
        return { observation: { ...ticket, guidance: policy } };
      },
    },
    save_draft: {
      description: "Save a reply for human approval using the verified account.",
      fields: { accountId: "Account ID from lookup_ticket", body: "Proposed reply text" },
      execute({ accountId, body }) {
        if (!verifiedAccount || accountId !== verifiedAccount) {
          return { status: "blocked", reason: "account_unverified" };
        }
        // One pending draft per ticket. A replay returns the first saved version.
        const existing = drafts.get(ticketId);
        if (existing && existing.accountId !== accountId) {
          return { status: "blocked", reason: "account_changed" };
        }
        if (!existing) {
          drafts.set(ticketId, {
            ticketId, accountId, body, evidence: [`ticket_${ticketId}`, "policy_02"],
          });
        }
        return { status: "needs_approval", reason: existing ? "draft_exists" : "draft_saved" };
      },
    },
  };

  const run = await runAgent({
    task: `Prepare a reply for ticket ${ticketId}. Look up the ticket first. Use its guidance to save a draft.`,
    tools, decide, maxTurns,
  });
  if (run.status === "needs_approval") run.draft = drafts.get(ticketId);
  return run;
}
