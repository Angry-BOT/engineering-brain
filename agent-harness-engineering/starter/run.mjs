import { parseArgs } from "node:util";
import { openAI } from "./openai.mjs";
import { prepareReply } from "./support.mjs";

try {
  const { values, positionals } = parseArgs({
    options: { live: { type: "boolean" } },
    allowPositionals: true,
  });
  const ticketId = positionals[0] ?? "T-42";
  if (positionals.length > 1 || !/^T-\d+$/.test(ticketId)) {
    throw new Error("Usage: node run.mjs [T-42] [--live]");
  }
  const decide = values.live ? openAI() : undefined;
  const result = await prepareReply({ ticketId, decide });
  console.log(JSON.stringify(result, null, 2));
  if (result.status !== "needs_approval") process.exitCode = 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
