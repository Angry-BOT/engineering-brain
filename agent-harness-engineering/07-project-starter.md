# Project starter and reading list

Use this page when opening a new agent project or when a prototype is ready for a reliability review. The example uses an internal support draft agent, with seeded fixtures, a human approval boundary and a verified outcome.

Try the [runnable starter](starter/README.md) with Node.js. It uses fictional tickets from an in-memory table, including the duplicate-name example from the [eval guide](03-evals.md). Run these commands from the repository root.

```sh
node agent-harness-engineering/starter/run.mjs T-42
node agent-harness-engineering/starter/evals.mjs
```

## Project design record

Copy this into a project brief. Start with the task, evidence and release criteria. Fill in the operational fields before enabling background work or tool writes.

| Decision | What to record | Example |
| --- | --- | --- |
| User outcome | Actor, job, acceptance evidence and completion state | A support analyst sees one draft tied to the correct ticket and account |
| Baseline | Smallest workflow worth measuring and why you need a model | Structured extraction plus fixed lookup, then a single agent for ambiguous routing |
| Agent authority | Action allowlist, scope, approval and termination | Lookup and save a draft under analyst scope. Sending is a separately approved action |
| Runtime | Entry point, run key, state owner, replay boundary and sandbox | Async worker, durable run ID, PostgreSQL state, idempotent draft writes |
| Context | Sources of truth, maximum budget, what gets persisted and reused | Ticket payload and policy IDs, tenant-scoped session history, source references in draft |
| Evaluation | Versioned cases, outcome checks, negative cases and grader owner | Seeded fixtures, DB assertions, 20–50 initial cases if representative, extra trials on critical cases |
| Operating targets | Quality by slice, p95, cost per verified success, severe failure budget | Agree with the owner before comparing candidates |
| Change control | Candidate version, approval for risky changes and rollback trigger | Versioned config, baseline vs candidate eval, canary, restore previous version on a severe regression |

## Define a run and a release

```yaml
run:
  identity: tenant_id / actor_id
  versions: [model, harness, tools, prompt, environment]
  limits: [deadline, max_model_turns, max_tool_calls, max_spend]
  lifecycle: queued -> running -> needs_approval / succeeded / blocked / cancelled / failed
  write_identity: stable operation_id per side effect
  evidence: [trace_id, artifact_ids, accepted_action_ids, verifier_result]

release:
  reference: current deployed version
  evidence: [paired_run_report, grader_version, holdout_version, cost_and_latency]
  gate: protected regression and policy checks
  rollout: shadow -> canary -> promote
  recovery: previous compatible version and stop switch
```

### Implementation sequence

1. Implement one vertical slice with one or two typed tools, a fixed budget, explicit terminal states and outcome checks. Run it from the normal application entry point against a fresh test tenant.
2. Build a case set from observed failures and representative successes. Run the simple baseline and a candidate on the same data. Retain reports with case IDs, trace IDs, version manifest, failure labels and cost.
3. Add persistence and background execution if the job needs to wait or recover. Run a crash drill during a side effect and confirm the actor, state, external outcome and evidence remain correct.
4. Promote with a versioned artifact and a narrow rollout. Feed confirmed production failures into a protected eval process. Approve deliberate changes to the agent’s reachable actions as part of the release.

### Failure triage

| Symptom | Inspect first | Candidate fix to test |
| --- | --- | --- |
| Confident response, wrong external result | Verifier sees text instead of destination state | Assert the actual row, artifact or interaction |
| Correct artifacts, too many eval failures | Prompt, grader and fixture agree on required behavior | Review valid alternatives and repair narrow assertions |
| Agent repeatedly runs out of budget | Trace by phase, tool result size, repeated branches | Shorter context, a targeted stop rule or simpler routing |
| Hard task incomplete, agent says done | Status transition and evidence available at completion | Require verified completion or explicit partial status |
| Higher p95 with flat quality | Queue time, token counts, retries, parallelism, judge calls | Remove a redundant step or route it to a lower-cost path |
| Repeat action after crash | Durable write intent and downstream deduplication | Stable operation key, lookup or reconciliation before retry |
| New instructions regress a different task type | Paired slice results and differences in served context | Narrow the rule to when it applies and rerun the suite |

## Reading paths

- **Start with harness architecture.** Read Anthropic’s pattern catalogue and OpenAI’s published Codex loop before choosing a framework. [Building effective agents](https://www.anthropic.com/research/building-effective-agents) · [Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/)
- **Design a first eval.** Use Anthropic’s roadmap and Shankar and Husain’s framing for diagnosing failures. Compare how coding and support-like benchmarks establish observable success. [Anthropic on agent evals](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) · [Evals for AI Engineers](https://www.oreilly.com/library/view/evals-for-ai/9798341660717/preface01.html) · [τ-bench](https://arxiv.org/abs/2406.12045) · [Harbor](https://github.com/harbor-framework/harbor)
- **Understand long-running work.** Compare persistent session/event handling in Anthropic’s architecture with application-level streaming and session interfaces in Codex App Server. [Anthropic Managed Agents architecture](https://www.anthropic.com/research/managed-agents) · [Codex App Server](https://openai.com/index/unlocking-the-codex-harness/)
- **Study an end-to-end improvement workflow.** Follow the chain from trace collection through outcome labels, replayable evals and a proposed versioned change. [OpenAI Cookbook](https://developers.openai.com/cookbook/examples/agents_sdk/agent_improvement_loop)

## Leads from saved X posts

These are entry points from the Chrome Bookmarks review. Follow the linked primary source for methodology, results and scope.

| Saved lead | Follow through |
| --- | --- |
| [ClaudeDevs on unhobbling harnesses](https://x.com/ClaudeDevs/status/2130377920824877172) | Identify model-era prompt rules to ablate. [Anthropic’s anti-pattern guide](https://claude.dev/blog/unhobbling-agent-harnesses/) |
| [Addy Osmani on verification](https://x.com/addyosmani/status/2122590683055993308) | Make checks executable in the same environment where the agent works. [Claude Code team write-up](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/) |
| [Vineer’s illustrated eval reading notes](https://x.com/vineerpasam/status/2130496579186598112) | Read the source treatment of the three gulfs and measure failure detection independently of aggregate agreement. [Shankar and Husain](https://www.oreilly.com/library/view/evals-for-ai/9798341660717/preface01.html) · [Judge validation guide](https://hamel.dev/blog/posts/evals-faq/how-do-i-know-if-i-can-trust-my-automated-eval.html) |
| [LangChain’s persistent agents announcement](https://x.com/LangChain/status/2130360468778999901) | See how one vendor describes context, runtime, evaluation and governance for always-on agents. [White paper](https://www.langchain.com/blog/building-persistent-agents) |
| [Anthropic on agent memory](https://x.com/AnthropicAI/status/2118814753154064501) | Study memory corrections against transcript evidence. [Anthropic’s memory research](https://www.anthropic.com/research/components-of-agent-memory) |
| [Akshay on Harness²](https://x.com/akshay_pachaar/status/2111753928031531232) and [Elvis on optimizer memory](https://x.com/omarsar0/status/2122701047118635485) | Compare task-level edits with retaining evidence about prior edits. [Harness²](https://arxiv.org/abs/2610.14224) · [Self-Improvement Memory](https://arxiv.org/abs/2611.18856) |
| [Elvis on the same model in HERMES and Codex](https://x.com/omarsar0/status/2108360049848717588) | Inspect the benchmark, effort setting and cost before adopting the architecture. [HERMES preprint](https://arxiv.org/abs/2611.07461) |
| [Luis Catacora on Cursor’s multi-agent experiments](https://x.com/lucataco/status/2097507847768572367) | Read the design variants and where coordination failed. [Cursor’s case study](https://cursor.com/blog/self-driving-codebases) |
| [Anthropic on source control at agent scale](https://x.com/AnthropicAI/status/2110047081414987957) | Inspect CI and repository bottlenecks as agent throughput rises. [Anthropic’s engineering write-up](https://www.anthropic.com/research/redesigning-source-control) |
