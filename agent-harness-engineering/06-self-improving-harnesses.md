# Making a harness improve over time

Start with an improvement loop whose changes are measurable, reviewable and reversible. Decide what is supposed to improve, which evidence counts, and who or what can promote a change. A model can improve an individual result, retain useful context, or propose changes to the harness. Each has a different success criterion and scope.

## Three kinds of improvement

| Scope | What changes | How to verify it |
| --- | --- | --- |
| Within a run | Plan, next action, or draft after a tool result or test failure | Execute a check, feed back the specific failure, and try again within a finite budget |
| Across sessions | Scoped preferences, verified domain facts, known workarounds or run artifacts | Compare a memory-enabled agent with a stateless baseline. Measure stale, wrong, conflicting and cross-scope memories as separate failure modes |
| Across harness releases | Versioned instructions, tool schemas, routing, verification or software | Compare baseline and candidate on dev and hidden suites, then shadow or canary, review and promote |

A separate team can explore model fine-tuning if the data, governance and measured need justify it. These three loops can all operate with fixed model weights.

## A production improvement loop

1. **Capture the right evidence.** Record a stable run ID, outcome, candidate and baseline identifiers, relevant tool and timing events, expected behavior and references to redacted artifacts. Collect user corrections, silent abandonments and downstream outcomes alongside model scores.
2. **Diagnose a cluster.** Group similar failures, inspect examples and find the owning layer. A missing tool result, ambiguous instructions, stale memory, product data quality or worker retry can produce the same bad answer. Include counterexamples so a fix preserves legitimate behavior.
3. **Turn a verified failure into a test.** Add a scrubbed case and label it with the independent definition of success. Capture a known-good result and confirm that the current harness reproduces the failure. Keep independent cases for validation and record which cases the optimizer saw.
4. **Generate narrow candidate changes.** Give a person or coding agent a scoped branch, targeted permissions and a budget. Allow changes such as a clearer tool description, narrower context, validated defaults or a server-side check. Preserve approved grader versions and promotion decisions behind trusted controls.
5. **Measure candidates against the current version.** Run paired trials and assess related and unrelated slices, repeated reliability, cost and p95. Report attempted changes and regressions. Use a fresh held-out slice when repeated optimization makes an old set effectively part of training.
6. **Promote gradually and record the decision.** Check the exact artifact and policy version, run a read-only shadow or bounded canary, compare real product metrics, and require the owner’s review for changes to actions or permissions. Keep the last known-good configuration deployable, including compatible state schemas and a way to stop new work.
7. **Remember what was learned.** Save the failure mode, evidence, candidate change, predicted and observed effects, versions, and the conditions under which it helped. Capture rejected changes and what they cost. This gives future maintainers or optimizers evidence about whether to reuse, adapt or remove a rule.

OpenAI’s worked example captures traces, adds reviewer feedback, turns feedback into Promptfoo eval cases and uses HALO to rank suggested harness changes for Codex to implement. It demonstrates the engineering loop on synthetic company data. Use independently verified held-out cases in a product pipeline. [OpenAI Cookbook improvement loop](https://developers.openai.com/cookbook/examples/agents_sdk/agent_improvement_loop)

## Memory design

Separate durable business facts, session checkpoints and model-written memory. A task agent can retain a user’s explicit preference, a verified lesson or a file reference in the appropriate scope. Assign an owner and expiry where facts change. Store provenance, allow corrections and keep deletion or retention requirements applicable to both source transcripts and derived notes. Retrieved memories are inputs to verify. Permission and business policy come from authoritative services.

Anthropic’s agent-memory research distinguishes raw transcripts, notes and organized memory. Its offline “dreaming” step can reconcile notes against the evidence that produced them. In one demonstration, checking a remembered location against a session transcript corrected an agent’s navigation. Compare memory benefit and harm with the same harness and tasks before deploying. [The components of agent memory](https://www.anthropic.com/research/components-of-agent-memory)

Optimizer memory serves a different reader. Google researchers’ **Self-Improvement Memory** preprint stores recurring harness failure categories, prior edits, expected and observed effects, and the evaluation context. Google Research’s **Harness²** explores task-level refinement plus a second loop that carries evidence-supported improvements into future tasks. Both are research results in tested settings. The engineering patterns to borrow are versioning, preserving the rationale for prior changes, and testing whether those changes transfer. [Self-Improvement Memory preprint](https://arxiv.org/abs/2611.18856) · [Harness² preprint](https://arxiv.org/abs/2610.14224) · [Harness² research code](https://github.com/google-research/harness2)

## Worked improvement

**Failure.** The support draft agent occasionally uses the wrong account when two users share a display name. The trace shows a name-based lookup returned two matches and the tool gateway accepted either.

**Candidate.** Replace the write-side free-text customer field with a verified account identifier bound to the ticket. For ambiguous inputs, return a structured ambiguity outcome and ask for the appropriate identifier. Keep the approval checkpoint after the draft is created.

**Evidence.** Replay the affected case and a held-out set of similar identities, ordinary drafts, missing identifiers, and retried writes. Require correct destination state and zero outbound messages before approval. Recheck latency for ordinary requests. Roll out the new tool contract behind a versioned flag and monitor the rate of blocked or misrouted drafts.

**Record.** Preserve the before/after case results and note that the issue was tool contract and business-state validation. That evidence helps when later model upgrades make the clarification prompt redundant or change which candidate is best.
