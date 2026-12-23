// The policy proposes one call per turn. Only a registered tool can finish a run.
export async function runAgent({ task, decide, tools, maxTurns = 4 }) {
  if (!Number.isSafeInteger(maxTurns) || maxTurns < 1) {
    throw new RangeError("maxTurns must be a positive integer");
  }

  const definitions = Object.entries(tools).map(([name, { description, fields }]) => ({
    name, description, fields,
  }));
  const history = [];
  const trace = [];

  for (let turn = 1; turn <= maxTurns; turn++) {
    const step = { turn, tool: null };
    trace.push(step);
    try {
      const call = await decide({ task, tools: definitions, history });
      if (typeof call?.tool !== "string") {
        return { status: "failed", reason: "invalid_decision", trace };
      }
      step.tool = call.tool;
      if (!Object.hasOwn(tools, call.tool)) {
        return { status: "blocked", reason: "unknown_tool", trace };
      }

      const tool = tools[call.tool];
      if (!validArguments(tool.fields, call.args)) {
        return { status: "blocked", reason: "invalid_arguments", trace };
      }
      const result = await tool.execute(call.args);
      if (result.status) {
        return { status: result.status, reason: result.reason, trace };
      }
      history.push({ tool: call.tool, args: call.args, observation: result.observation });
    } catch (error) {
      return { status: "failed", reason: error.message, trace };
    }
  }
  return { status: "blocked", reason: "turn_limit", trace };
}

// This starter supports required, non-empty string fields only.
function validArguments(fields, args) {
  if (!args || typeof args !== "object" || Array.isArray(args)) return false;
  const names = Object.keys(fields);
  return Object.keys(args).length === names.length && names.every(name =>
    Object.hasOwn(args, name) && typeof args[name] === "string" && args[name].trim() !== ""
  );
}
