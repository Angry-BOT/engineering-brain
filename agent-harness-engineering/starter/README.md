# Runnable agent harness

This folder is a self-contained Node.js starter. It includes a bounded tool loop, a support-ticket example, and a regression suite. Use Node.js 20 or newer. The default run uses a deterministic policy and works offline with zero package installs.

## Try it

Run these from the repository root.

```sh
node agent-harness-engineering/starter/run.mjs T-42
node agent-harness-engineering/starter/evals.mjs
```

`T-42` is a fictional password-reset question. The assigned ticket ID comes from the CLI. The `lookup_ticket` tool reads a local table in [support.mjs](support.mjs). The policy sees the ticket and password-reset guidance, then proposes a draft. The write tool checks the account against the lookup, records the draft and its source IDs, and ends the run at `needs_approval`. The CLI prints JSON with the tool trace and draft. Delivery and approval processing are outside this demo.

| Try this ID | Expected result |
| --- | --- |
| `T-42` (default) | Sam Lee, account `A-17`, one pending draft |
| `T-43` | Another Sam Lee, account `A-28`, one pending draft |
| `T-44` | Ambiguous account, blocked before writing |
| `T-404` | Missing ticket, blocked before writing |

Each CLI invocation starts fresh. Within one shared draft map, replaying the same ticket preserves its pending draft. The demo exits with code 1 on a blocked or failed run. The eval suite treats expected blocks as passes and exits nonzero on a failed assertion.

## Try a model

For an optional live run, set `OPENAI_API_KEY` and `OPENAI_MODEL` in your environment. Use a model that supports strict function tools on Chat Completions. These commands send the example task and tool observations to OpenAI and incur API usage.

```sh
node agent-harness-engineering/starter/run.mjs T-42 --live
node agent-harness-engineering/starter/evals.mjs --live
```

The first five evals exercise the selected policy. The others inject specific tool calls to exercise permissions, input validation, the turn limit and replay. The draft checks look for password and email guidance, which is a simple content check. Review the actual wording separately. [OpenAI function calling guide](https://developers.openai.com/api/docs/guides/function-calling?api-mode=chat)

## Reuse it

Copy this directory. Keep [harness.mjs](harness.mjs) and use [support.mjs](support.mjs) as the example for your domain.

1. Define a task and tools. Each tool declares a description, required string fields, and an `execute(args)` function. Return `{ observation }` to continue or `{ status, reason }` to finish. Enforce permissions inside the tool and bind resources to the caller’s scope.
2. Supply a policy with the signature `decide({ task, tools, history })`. It returns one `{ tool, args }` proposal. The harness allows four turns by default. Each turn permits one call. The [OpenAI adapter](openai.mjs) has a 30-second timeout per model request. Set deadlines for any external tools you add.
3. Use the same entry point in the CLI and [evals](evals.mjs). Seed fresh state for each case, assert the actual result, and include a case that must be blocked. To persist work across processes, replace the map with a store that enforces a unique key for each intended write.

For example, you can supply your own ticket reader in a module alongside `support.mjs`. A reader returns a ticket with `name`, `accountId` and `issue`, or `undefined` for a missing ticket.

```js
import { prepareReply } from "./support.mjs";

const records = new Map([
  ["T-90", { name: "Priya", accountId: "A-90", issue: "I forgot my password." }],
]);
const run = await prepareReply({ ticketId: "T-90", lookup: id => records.get(id) });
console.log(run.draft);
```

The sample policy and guidance cover password resets. For a different task, change the guidance, tools and expected outcomes together.
