# When to use a harness

A **runtime harness** is the software that turns model calls into bounded work. It assembles context, exposes tools, executes permitted calls, records what happened, and decides when to finish, pause, resume, or escalate. The model chooses actions within the authority and resources the application supplies. A hosted product can supply much of the harness. [Anthropic’s workflow and agent patterns](https://www.anthropic.com/research/building-effective-agents) · [OpenAI’s Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/)

## Three things teams call a harness

| Term | What it owns | Example |
| --- | --- | --- |
| Runtime harness | Context, model loop, tool interface, action policy, budgets, session state and termination | Codex core, Claude Agent SDK, or an application’s own loop |
| Project environment for agents | The repo instructions, test entry points, fixtures, telemetry and architectural checks an agent can use to do and verify work | `AGENTS.md` linked to repo docs, a seeded app, smoke tests and CI |
| Evaluation harness | Task fixtures, clean environments, repetitions, graders, traces and comparisons | A pytest runner over your own case set, or Harbor for containerized agent benchmarks |

Context engineering is the work of choosing what the model sees at each step. A graph describes the program’s allowed transitions. A durable runtime takes care of executing and resuming work across infrastructure failures. These concerns often meet in one application, and each can change independently. [Anthropic on context engineering](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) · [OpenAI’s repo case study](https://openai.com/index/harness-engineering/) · [Harbor](https://github.com/harbor-framework/harbor)

## Pick the smallest design that fits

| Situation | Start with | Add complexity when |
| --- | --- | --- |
| One answer, classification or extraction | A model call, validated output, timeout and offline evals | A model choice about the next action materially improves results |
| Known sequence with well-defined branches | Code-defined workflow, with model calls at ambiguous steps | Valid next steps vary based on tool observations |
| Open-ended task with a verifiable goal | One agent with a bounded tool loop and an explicit stop condition | Traces show missing context, premature stopping, or hard-to-recover partial work |
| Hours-long work, approval pauses or user interruption | One agent with durable state, scoped tools and recoverable steps | Independent branches benefit from parallel work within your cost budget |
| Broad research or independently testable subtasks | A lead agent with isolated workers and bounded fan-out | A one-agent baseline shows a measurable gap on these cases |
| Tool writes, untrusted code or sensitive data | A policy-enforced tool boundary and appropriate execution isolation, even for a short workflow | Action risk, tenant isolation and recovery determine how much infrastructure is needed |

These are design choices. A single tool lookup can fit inside a short model-assisted workflow. A multi-hour read-only job may need durable orchestration while remaining a single-agent design. Anthropic’s workflow catalogue covers prompt chaining, routing, parallel work, orchestrator–worker, and evaluator–optimizer patterns. [Building effective agents](https://www.anthropic.com/research/building-effective-agents)

## What goes in the first version

- **Task and stop conditions.** Specify the observable result, allowed scope, required inputs, what counts as blocked, and turn, wall-time and token budgets. Return explicit outcomes such as succeeded, blocked, cancelled or needs approval.
- **Action contract.** Expose a few tools with typed arguments, stable result schemas, and distinct error types. Scope tool access to the acting identity, validate arguments outside the model, and enforce approvals at the write boundary.
- **State and context.** Keep durable task state, model-visible context, and reusable memory conceptually distinct. Give the model concise access to what it needs. Preserve authoritative facts and artifact references outside any generated summary.
- **Verification.** Check the artifact or external state against acceptance criteria. For software work, make the real test and smoke-test commands discoverable. Retain the commit or artifact identifier verified.
- **Observation.** Record model and harness version, tool results or redacted metadata, terminal state, cost, latency and verification evidence. Traces should tell an engineer where a failure happened.

A short application-owned loop can cover these responsibilities. Promote the state machine, sandbox or orchestration layer only where concrete failure modes require it. [OpenAI’s Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/) · [Anthropic on stable runtime interfaces](https://www.anthropic.com/research/managed-agents)

## A decision test

Compare three baselines on the same realistic cases where applicable. Start with deterministic code and one model call, then a code-defined workflow, then one bounded agent. Record verified success per task family, p95 end-to-end latency and cost per verified success. Choose the simplest design that meets the target. Use a multi-agent or persistent design when the single-agent solution fails on a defined slice and the extra complexity earns its operational cost.

**Example.** A ticket intake system can use a deterministic route plus structured extraction when category rules are stable. Add a read-only agent loop if it must decide between policy search, incident lookup and clarifying a request. Add durable orchestration if people can approve a draft hours later. Let deterministic code validate the approval and issue the write.
