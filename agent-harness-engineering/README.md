# Agent Harness Engineering

Build the smallest system that can complete the task, prove the outcome, and recover from the failures its workload creates. Start with a single model call or a fixed workflow when the decisions are known. Add a bounded agent loop when the model needs to choose actions based on new information. Give it tools it can use safely, a reliable way to stop, and a verifier that observes what actually happened.

This is a project reference for engineering decisions, with a practical starting point for new builds and a research trail back to frontier-lab publications, independent studies, official SDK and cloud docs, and relevant saved X posts.

## Chapters

1. [When to use a harness](01-when-to-use-a-harness.md) — Pick a workflow or agent, choose an orchestration pattern, and define the runtime’s responsibilities.
2. [How frontier labs build and test harnesses](02-frontier-labs.md) — Read Anthropic’s and OpenAI’s public examples of agent loops, test environments, and evaluation.
3. [Eval design and release gates](03-evals.md) — Design cases and independent graders, measure repeated reliability, and set release criteria.
4. [Languages, SDKs and runtimes](04-languages-and-sdks.md) — Compare Claude Agent SDK, Codex, OpenAI Agents SDK, LangGraph, and other stacks.
5. [Running agent harnesses in the cloud](05-cloud-runtime.md) — Design durable execution, idempotent actions, scaling, isolation, and observability.
6. [Making a harness improve over time](06-self-improving-harnesses.md) — Connect failure analysis, memory, versioned changes, evals and rollout.
7. [Project starter and reading list](07-project-starter.md) — Copy the project design record and use the annotated sources for deeper reading.

## Start here

Run the [agent harness starter](starter/README.md) to see a complete tool loop and check its behavior with offline evals.

- **Planning a project.** Open the project starter and choose one verifiable user outcome. Use the harness decision table to pick a baseline.
- **Taking a prototype to production.** Start with the eval and cloud chapters. Exercise the failure and recovery paths with test accounts and real state checks.
- **Improving an existing agent.** Select an observed failure cluster, establish a reproducible baseline, and compare a small candidate change on held-out cases.

## Evidence and coverage

Research checked **December 9, 2026**. The lab chapter draws from public engineering accounts, system cards and benchmark audits. Vendor docs support current feature and lifecycle claims. Preprints and vendor case studies are evidence for their evaluated settings. Design examples, gates and architecture examples are synthesis for this reference.

Chrome’s X Bookmarks searches for `harness`, `evals` and `agent` surfaced **35 distinct posts** across the inspected result pages. The reading list carries forward the most relevant leads with their original publications. The source set covers the accessible, relevant search results and the additional leads encountered in the saved feed.
