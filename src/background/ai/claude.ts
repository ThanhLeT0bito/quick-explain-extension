import Anthropic from "@anthropic-ai/sdk";
import { errorForStatus, LookupError } from "./errors";
import { parseJson } from "./http";
import type { Complete } from "./types";

export const claude: Complete = async ({ system, user, schema, model, key, signal }) => {
  // The key belongs to the person using this browser and only the service worker holds it.
  const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 0 });
  try {
    const message = await client.messages.create(
      {
        model,
        max_tokens: 4000,
        system,
        messages: [{ role: "user", content: user }],
        output_config: { effort: "low", format: { type: "json_schema", schema: { ...schema } } },
      },
      { signal },
    );
    if (message.stop_reason !== "end_turn") throw new LookupError("badAnswer", message.stop_reason ?? undefined);
    return parseJson(message.content.map((block) => (block.type === "text" ? block.text : "")).join(""));
  } catch (error) {
    if (error instanceof Anthropic.APIError && error.status) {
      const body = error.error as { error?: { message?: string } } | undefined;
      throw errorForStatus(error.status, body?.error?.message);
    }
    throw error;
  }
};
