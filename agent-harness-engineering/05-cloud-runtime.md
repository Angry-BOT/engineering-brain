# Running agent harnesses in the cloud

A cloud agent needs infrastructure that can wait, recover, and enforce per-tenant limits. Scale the session state, the workers that run the model loop, and the execution environments independently when their capacity or failure modes diverge. Anthropic’s Managed Agents architecture is a published example of that separation. [Scaling Managed Agents](https://www.anthropic.com/research/managed-agents)

## A portable architecture

```text
Client or event
  -> API authenticates caller, creates durable run, returns run ID
  -> Queue or durable workflow dispatches work
  -> Worker runs harness -> model provider
                       -> authorized tool gateway -> services or sandbox
                       -> session events and checkpoints -> database
                       -> artifacts and workspace references -> object store
  -> Event stream and status API -> client, approval, cancellation
  -> Traces and metrics -> operations and eval pipeline
```

| Component | Responsibility |
| --- | --- |
| Run API | Authenticate user and tenant, validate task limits, deduplicate submissions, expose status and streaming |
| Durable store | Record run state, approved actions, configuration version, leases or workflow history, and ordered events |
| Queue or workflow engine | Dispatch with bounded concurrency, centralize retry policy, wake approvals, and schedule delayed work |
| Workers | Run the model/tool loop, checkpoint at defined boundaries, enforce budgets, and release capacity while waiting for people |
| Tools and sandboxes | Apply scoped credentials and tool authorization, isolate untrusted execution, and return typed results |
| Artifacts and telemetry | Store large results by reference with scoped access, measure quality and spend, and support debugging |

Use asynchronous runs when steps may exceed request deadlines. Persist progress before exposing a new resumable state. Use event IDs for reconnect and tolerate duplicate delivery. A run is recoverable only if a new worker can pick it up with sufficient state and the artifacts required for its next step.

## Side effects, restarts and approvals

- **Submit durably.** Store a tenant-scoped idempotency key with the run ID. If the run store and queue are separate, use a transactional outbox or a managed workflow start with defined retry semantics. Workers still need to tolerate duplicate delivery. Standard SQS can deliver a message more than once, including during a visibility timeout. [SQS visibility timeout](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html)
- **Run under a lease or workflow owner.** Heartbeat long work. Use a version or fencing token where a stale worker might otherwise commit a state transition after another worker takes over. Record the current step, config version, artifact references, and safe replay boundaries.
- **Make writes reconcilable.** Record intent with a stable operation ID and an immutable payload reference, invoke the tool using an idempotency key where supported, and persist the result. If the response is lost, query the destination using that ID before issuing another write. With a provider that offers neither deduplication nor reconciliation, use human review for uncertain high-impact writes. Retrying a job can repeat a side effect even when the framework resumes successfully.
- **Build explicit wait and stop behavior.** Persist approval details and bind approvals to the exact action, resource and acting identity. Release the worker during the wait. Revalidate the scope on resume. Propagate cancellation to child work and distinguish requested cancellation from a completed stop with any external effects accounted for.
- **Test restore during version changes.** Pin a harness and tool contract version per run, keep state migrations compatible or drain old runs, and rehearse restoring both state and necessary artifacts. A durable workflow engine replays history. It needs deterministic orchestration, with model calls and I/O in activities. LangGraph checkpoint modes trade persistence latency against possible lost progress on crash. [Temporal replay semantics](https://docs.temporal.io/workflow-definition) · [LangGraph checkpoint durability](https://docs.langchain.com/oss/python/langgraph/checkpointers)

## Deployment ladder

1. **Queue and workers.** A container service, managed queue, PostgreSQL, object storage and one worker pool cover many products. Budget by provider and tenant. Add an isolated execution service before handing untrusted code to a worker with service credentials.
2. **Durable workflows.** Use a workflow engine when you have long approvals, multi-step compensations, scheduled wake-ups, or restoration across deployments. Keep business state and authorized writes inspectable. [Temporal workflow definition](https://docs.temporal.io/workflow-definition)
3. **Managed agent runtime.** Consider Claude Managed Agents for a hosted Claude harness, Bedrock AgentCore Runtime for running your own agent code in AWS, or Google Cloud Agent Runtime for managed deployment in the Gemini platform. Compare session lifetime, persistence and restore, region, network controls, audit export, identity and pricing. For example, AWS documents dedicated session isolation for its microVM compute option. Check the runtime mode and lifecycle limits that apply to your deployment. [Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview) · [AgentCore microVMs](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-how-it-works.html) · [Google Agent Runtime](https://docs.cloud.google.com/gemini-enterprise-agent-platform/build/runtime)
4. **Kubernetes.** Use managed Kubernetes when the existing platform or custom isolation, networking and scheduling requirements justify it. Put the API, orchestration workers and sandbox execution in appropriate separate pools or services. Scale workers from backlog and queue age. KEDA provides a queue scaler for SQS. Keep a separate quota limiter so pod scaling respects provider and downstream capacity. [KEDA SQS scaler](https://keda.sh/docs/latest/scalers/aws-sqs/)

## Capacity and operations

- **Capacity example.** At 12 runs per minute and 75 seconds of mean active work, steady-state average concurrency is roughly 15 active runs. At 8,000 input tokens per run on the model route, that load implies 96,000 input tokens per minute before retries. Size for bursts, p95, input and output quotas, per-tool concurrency, sandbox startup and retry amplification. An increase in workers cannot raise upstream quota.
- **Backpressure.** Bound concurrent runs, model requests and subagents per tenant. Limit runtime, attempts, tool calls and total spend. Use backoff with jitter on transient failures, dead-letter repeatedly failing work, and keep interactive capacity available when batch jobs surge.
- **Isolation.** Use least-privilege, short-lived credentials, authenticated tenant-bound tools, and policy checks at the point of action. Give browser or code execution a separate environment with contained filesystem and network access. Treat tool outputs as untrusted data and check facts before privileged writes. Scope secrets and artifact retrieval to the intended workload.
- **Key metrics.** Track queue age, end-to-end p95, per-step timings, active runs, retries, timeouts, checkpoint restores, wait time, verified success, and spend per verified success. Link each to run ID, configuration version and tenant under appropriate access controls. Export spans for model and tool activity. Omit or redact sensitive inputs and tool payloads by default and set retention explicitly. [OpenTelemetry GenAI conventions](https://github.com/open-telemetry/semantic-conventions-genai)
- **Failure drills.** Kill a worker immediately after an accepted tool call, duplicate a queue message, exhaust model quota, lose a sandbox, and resume a run after deployment. Verify the final external state, no duplicate write, intact approval and correct user-visible status. Test the kill switch and version rollback.
