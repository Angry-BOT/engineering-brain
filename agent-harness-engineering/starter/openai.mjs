// Optional policy adapter. The model receives tool descriptions and prior observations.
export function openAI({ model = process.env.OPENAI_MODEL, apiKey = process.env.OPENAI_API_KEY } = {}) {
  if (!model || !apiKey) throw new Error("Set OPENAI_MODEL and OPENAI_API_KEY for --live");

  return async ({ task, tools, history }) => {
    const messages = [{ role: "user", content: task }];
    for (const [index, step] of history.entries()) {
      const id = `call_${index}`;
      const fn = { name: step.tool, arguments: JSON.stringify(step.args) };
      messages.push(
        { role: "assistant", tool_calls: [{ id, type: "function", function: fn }] },
        { role: "tool", tool_call_id: id, content: JSON.stringify(step.observation) },
      );
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(30_000),
      body: JSON.stringify({
        model, messages, tools: tools.map(functionTool),
        tool_choice: "required", parallel_tool_calls: false, store: false,
      }),
    });
    if (!response.ok) throw new Error(`OpenAI HTTP ${response.status}`);
    const data = await response.json();
    const calls = data.choices?.[0]?.message?.tool_calls;
    if (calls?.length !== 1 || calls[0].type !== "function") {
      throw new Error("Expected one function call from the model");
    }
    const fn = calls[0].function;
    return { tool: fn.name, args: JSON.parse(fn.arguments) };
  };
}

function functionTool({ name, description, fields }) {
  const properties = Object.fromEntries(Object.entries(fields).map(([key, help]) =>
    [key, { type: "string", description: help }]
  ));
  return {
    type: "function",
    function: {
      name, description, strict: true,
      parameters: { type: "object", properties, required: Object.keys(fields), additionalProperties: false },
    },
  };
}
