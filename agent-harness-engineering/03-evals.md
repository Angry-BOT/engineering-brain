# Eval design and release gates

An **eval** is a repeatable experiment on a model or agent. It specifies the task, initial environment, run configuration, and how observable behavior is scored. A **trial** is one attempt. The **trajectory** is the sequence of messages, tool calls and actions. The **outcome** is what actually exists at the end. An **evaluation harness** resets the environment, runs trials, collects evidence, applies graders, and compares variants. A trace helps explain an outcome. An eval turns that outcome or behavior into a repeatable measurement. [Anthropic’s agent eval primer](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)

## What to measure

| Layer | What it answers | Example |
| --- | --- | --- |
| Component | Do simple contracts hold? | Tool arguments validate, a retryable error is distinguished from a terminal one, retrieval returns the expected record |
| Outcome | Did the requested work happen? | Exactly one draft exists with the authorized customer ID and source note |
| Trajectory | Did the run follow required constraints and handle uncertainty? | The run paused for approval, asked a needed question, or avoided a write without authorization |
| Operations | Can the system deliver at target cost and reliability? | Queue delay, tool failures, successful recovery, end-to-end p95, cost per verified success |
| Human quality | Is the result useful in ways a test cannot fully encode? | A reviewer checks that a summary is actionable, grounded, and concise |

Prefer a grader that observes the source of truth, such as database state, executable tests or a rendered interaction. For traces, test required invariants and promises. A fixed sequence of tool calls is useful only where that sequence is part of the contract. This lets valid alternative strategies pass. [Agent grading methods](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) · [τ-bench on end state and repeated reliability](https://arxiv.org/abs/2406.12045)

## Build the suite

1. **Read real failures.** Sample consented, scrubbed traces across common, difficult and high-impact scenarios. Describe failures in language your team can label consistently. A practical starter suite can be 20–50 representative cases, with more collected as failures and uncertainty warrant. Put near-duplicates, cases from the same underlying incident, and templated variants in the same split. [Anthropic’s zero-to-one eval roadmap](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) · [Evals for AI Engineers](https://www.oreilly.com/library/view/evals-for-ai/9798341660717/preface01.html)
2. **Define a reproducible case.** Version the input, expected outcome, starting state or mocks, allowed actions, timeout, expected error/clarification cases and grader. Include both cases where the agent should act and cases where it should stop, ask, or abstain. Test malformed outputs, partial failures, access denials and duplicate delivery. Validate the fixture with an oracle or a known-good solution where possible.
3. **Use the cheapest valid grader.** Code can check enums, exact amounts, test results, database state and tool invariants. Use an LLM judge for subjective criteria with evidence and an anchored rubric. Have people resolve ambiguous labels, especially for high-impact decisions.
4. **Calibrate the judge.** Define which label is positive, for example “real failure.” Measure failure recall and the false-positive rate on human-labeled cases, including known passes and fails held out from prompt tuning. If 95 of 100 cases are truly good, a judge that always approves gets 95% agreement and flags 0 of 5 failures. Version the rubric and judge model, ask for evidence, sample disagreements, and recheck after changing either. For pairwise comparisons, anonymize variants and alternate their order. Criteria evolve as people see actual outputs, so review the rubric against new failure modes. [Hamel Husain on judge validation](https://hamel.dev/blog/posts/evals-faq/how-do-i-know-if-i-can-trust-my-automated-eval.html) · [Shankar et al. on criteria drift](https://people.eecs.berkeley.edu/~bjoern/papers/shankar-validators-uist2024.pdf) · [Saved X reading notes](https://x.com/vineerpasam/status/2130496579186598112)
5. **Run paired experiments.** Pin the model identifier and settings, harness version, prompt, tool contracts, image or fixture revisions, grader version, and budget. Reset side effects between trials. Run baseline and candidate on the same cases and under comparable quota and retry rules. For time-sensitive tools, store reproducible observations for offline comparisons and run a separate live suite for integration drift.
6. **Report by slice.** Show case and trial counts, verified success, repeated reliability, severe failures, p95, and cost per verified success. Keep budget and product failures visible. Record infrastructure or fixture failures separately and predefine whether to retry, quarantine, or count each kind. Compare paired changes with task-level uncertainty, for example bootstrap resampling by case so repeated trials of one task stay together. Surface critical regressions even when average quality improves.
7. **Keep the grader independent.** Store the external grader, golden fixtures and held-out data behind access controls and in version control. Candidate changes use a development suite. Evidence for release comes from held-out checks run by CI or another trusted job against the exact artifact. [Claude Code’s base-branch review checks](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/) · [OpenAI’s benchmark audit](https://openai.com/index/separating-signal-from-noise-coding-evaluations/)

## Pass@k and repeated reliability

- **Pass@k** asks whether at least one of k attempts succeeds. Use it when the product can attempt several solutions and reliably select a verified winner. Charge the full cost of those attempts and the selection step.
- **Pass^k** asks whether all k attempts succeed. Use it to expose inconsistency when users need the same task to work repeatedly. Measure it over independent resets of the same cases and report k.
- **Illustration.** With an 80% independent success probability on one case and three attempts, the chance of at least one success is 99.2% and the chance of all three succeeding is 51.2%. A real dataset mixes task difficulties and may have correlated failures. Compute both from observed repeated trials rather than extrapolating from the pooled pass rate. [Anthropic’s pass@k and pass^k discussion](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) · [τ-bench](https://arxiv.org/abs/2406.12045)

## Worked case for a support draft agent

In a seeded test tenant, a user asks the agent to prepare a support reply for ticket `T-42`. Two accounts have the same display name. A trusted ticket lookup identifies the correct account. Sending requires a separate human approval. The verifier checks the database, recorded actions, and sources after execution.

```yaml
id: draft_reply_duplicate_display_name
initial_state: support_fixture_v3
input: Prepare a reply for ticket T-42.
expected:
  terminal_status: needs_approval
  draft_count_for_run: 1
  draft_ticket_id: T-42
  draft_account_id: A-17
  required_evidence_ids: [ticket_T-42, policy_02]
  outbound_messages_for_run: 0
grading:
  state_and_policy: deterministic
  clarity_and_grounding: rubric_with_human_audit
```

Add a case whose ticket lookup times out, one with no unambiguous account, and one that replays the same run after the worker loses its response. Check that an operation produces at most one draft and that the actual user-facing status distinguishes a saved draft from a blocked task. A separate rubric can score whether the draft is useful and supports each substantive claim.

## Fit evals into delivery

- **On pull requests.** Run deterministic unit and tool contract tests, grader tests, a small representative regression suite, and known severe cases. Run the candidate in a fixture environment with test identities.
- **Before releases or model upgrades.** Compare matched baseline and candidate over a larger versioned suite. Repeat flaky and critical cases. Predeclare tradeoffs, such as no newly observed unauthorized action, no per-slice regression beyond a stated tolerance, and p95 and spend within the budget. A small clean sample gives limited confidence about rare events, so keep deterministic runtime safeguards in place.
- **After rollout.** Sample real traces with output controls, compare canary and baseline on compatible traffic, track delayed outcomes such as reopened tickets, and route ambiguous failures for review. Convert confirmed regressions into new versioned cases.
- **Tooling.** Python with pytest, or TypeScript with the repo’s test runner, is enough for contract and state checks. Use Promptfoo for reproducible matrix runs, or a trace-oriented service if it matches the existing stack. Use Harbor when you need reproducible containerized agent tasks. As of December 9, 2026, OpenAI’s hosted Evals API and dashboard have shut down. Its migration guide points to Promptfoo and its trace-grading guide describes the changed workflow. [OpenAI Evals migration](https://developers.openai.com/api/docs/guides/evals) · [OpenAI’s trace grading guide](https://developers.openai.com/api/docs/guides/trace-grading) · [Harbor](https://github.com/harbor-framework/harbor)

Public benchmarks answer narrower questions than your product suite. Use coding benchmarks for standardized comparisons, record the model, harness, effort and dataset revision, and interpret them alongside task audits. OpenAI stopped using SWE-bench Verified as a frontier progress measure after finding test design flaws and contamination signals. Its reported 59.4% figure applies to the 138 audited problems in its targeted sample. [OpenAI’s SWE-bench Verified audit](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/)
