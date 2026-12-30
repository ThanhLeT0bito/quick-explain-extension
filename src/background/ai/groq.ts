import { LookupError } from "./errors";
import { parseJson, postJson } from "./http";
import type { Complete } from "./types";

export const groq: Complete = async ({ system, user, schema, model, key, signal }) => {
  // Only the gpt-oss models are known to support strict schemas; others get the schema in the prompt.
  const strict = model.startsWith("openai/gpt-oss");
  const payload = await postJson(
    "https://api.groq.com/openai/v1/chat/completions",
    { authorization: `Bearer ${key}` },
    {
      model,
      messages: [
        { role: "system", content: strict ? system : `${system}\nJSON schema: ${JSON.stringify(schema)}` },
        { role: "user", content: user },
      ],
      response_format: strict
        ? { type: "json_schema", json_schema: { name: "answer", strict: true, schema } }
        : { type: "json_object" },
    },
    signal,
  );
  const choice = payload?.choices?.[0];
  if (choice?.finish_reason !== "stop") throw new LookupError("badAnswer", choice?.finish_reason);
  return parseJson(choice.message?.content);
};
