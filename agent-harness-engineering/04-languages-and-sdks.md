# Languages, SDKs and runtimes

Choose the stack for the behavior, execution boundary and ownership you need. A framework’s agent loop, its model adapters, a durable workflow engine, and a sandbox solve different problems. Confirm the supported language and feature for the exact package and deployment path you plan to use.

## Select by workload

| Workload | Good first choice | What you own or need to verify |
| --- | --- | --- |
| One model or a small set of tools, application owns the loop | OpenAI Responses API or Anthropic Messages API through the official client SDK | Custom loop, policies, retries, state, tracing, compatibility and tool result handling. [OpenAI developer track](https://developers.openai.com/tracks/building-agents) · [Claude API libraries](https://platform.claude.com/docs/en/cli-sdks-libraries/overview) |
| General-purpose tool agent in the OpenAI ecosystem | OpenAI Agents SDK for Python or TypeScript | Tools, handoffs, tracing and guardrails are provided as primitives. Decide how your deployment persists runs, isolates execution and enforces approvals. [Python SDK](https://openai.github.io/openai-agents-python/) · [TypeScript SDK](https://openai.github.io/openai-agents-js/) |
| Claude Code-style local tooling or repo work in your product | Claude Agent SDK for Python or TypeScript | It embeds Claude Code’s capabilities in a process you operate. Configure allowed tools, permissions, sandbox and session persistence. Claude Managed Agents is a hosted alternative for workloads suited to its lifecycle and tooling. [Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) · [Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview) |
| Embed the Codex experience | Codex SDK for programmatic threads, or Codex App Server for a richer interactive client | Start from the documented SDK surface for your language. App Server gives you streaming events, persisted threads and approval requests. Deploy the execution and user authorization appropriate to your app. [Codex SDK](https://developers.openai.com/codex/sdk/) · [App Server](https://openai.com/index/unlocking-the-codex-harness/) |
| Branching, checkpointed flows with human interrupts | LangGraph in Python or TypeScript. Start with a higher-level LangChain agent or Deep Agents if its defaults fit | You own graph design and tool semantics. Configure a durable checkpointer, choose a durability mode, and test what happens when a node restarts. Deep Agents supplies planning and context-management primitives for more open-ended tasks. [LangGraph checkpointers](https://docs.langchain.com/oss/python/langgraph/checkpointers) · [Deep Agents](https://docs.langchain.com/oss/python/deepagents/overview) |
| Typed Python domain service with provider choice | Pydantic AI | Good fit with typed schemas and dependency injection. It integrates with durable runtimes including Temporal and DBOS. Choose the durability backend and test the boundary around tool side effects. [Pydantic AI durable execution](https://pydantic.dev/docs/ai/capabilities/durable_execution/overview/) |
| Google Cloud or a Java or Go team | Google ADK in Python, TypeScript, Go or Java | Confirm feature availability per language. Pair with the organization’s preferred deployment runtime. [Google ADK](https://docs.cloud.google.com/gemini-enterprise-agent-platform/build/adk) |
| Existing .NET estate | Microsoft Agent Framework | Evaluate native identity, service integration and workflow requirements. Check the language-specific documentation for capability parity. [Microsoft Agent Framework](https://learn.microsoft.com/en-us/agent-framework/overview/) |

## Pick a language using the surrounding system

- **Python** is convenient for evals, datasets, existing ML and retrieval code, and rapid prototyping. Use validated request and tool schemas, typed outputs and clear async boundaries.
- **TypeScript** is convenient when the UI, streaming API and integrations already live in Node.js, or when the team shares schemas across frontend and backend. Validate inputs at runtime and propagate cancellation through worker and tool calls.
- **Go, Java or .NET** make sense when existing services, identity, profiling, deployment and on-call practices point there. You can keep the agent runtime in a separate process if the required SDK, model features or test tooling are strongest elsewhere.
- **Rust or Go for infrastructure** can make sense for low-level executors, gateways or CLIs with strong portability and resource constraints. Profile first. Most interactive time may be model, tool and queue wait. The primary runtime language should be supportable by the engineers operating it.

## Questions that decide the architecture

1. **Who chooses the next step?** Prefer application code for known sequencing and domain invariants. Use a bounded model loop for dynamic exploration. Use explicit graph edges when branches and interrupts must be understandable and testable.
2. **What state survives a crash or handoff?** Test the difference between provider conversation state, framework checkpoints and your business state. Check support for idempotent activities, retry semantics and backwards-compatible state as versions roll.
3. **What can the agent touch?** Require scoped identities, isolated execution for untrusted code, tool policy checks outside the model, and a confirmation point for privileged actions.
4. **Can your team verify and operate it?** Compare trace export and redaction, deterministic fixtures, offline evaluation, failure visibility, streaming and cancellation. Inspect whether the actual state is available to graders.
5. **How portable is it in practice?** Switching providers changes tool semantics, context compaction, native tool use and billing. Use thin adapters around domain tools and fixtures, and rerun your evals on every supported model. Pin versions and check upgrade guides.
6. **What are the real economics?** Compare verified outcomes, p95, cost per success and operator effort with your own workloads. Include the extra inference from judging, retries or subagents. Check hosting, region and retention constraints independently of SDK features.

**Default for a new project.** Use the team’s existing language. Establish a single-agent baseline with three to five scoped tools, a small regression suite and trace capture. For a Claude Code-shaped project, compare Claude Agent SDK to that baseline. For Codex-shaped repository work, embed Codex’s runtime before rebuilding its capabilities. For business processes with explicit pause, resume and branching, compare LangGraph to a conventional workflow that invokes one agent at its uncertain step. Keep the domain contracts and eval fixtures portable.

**Prove the choice.** Implement the same small set of cases on the top two candidates. Include a successful run, a tool timeout, an ambiguous input, a denied action, a cancelled run and a crash during a write. Confirm retry and recovery behavior with a real build and a fresh process. Record the winner, known constraints and what would trigger a migration.
