import { LookupError } from "./errors";
import { parseJson, postJson } from "./http";
import type { Complete, JsonSchema } from "./types";

/** Gemini's responseSchema wants upper-case types and no additionalProperties. */
const geminiSchema = ({ properties, required }: JsonSchema) => ({
  type: "OBJECT",
  properties: Object.fromEntries(
    Object.entries(properties).map(([name, { type, items, description }]) => [
      name,
      { type: type.toUpperCase(), description, ...(items && { items: { type: "STRING" } }) },
    ]),
  ),
  required,
});

export const gemini: Complete = async ({ system, user, schema, model, key, signal }) => {
  const payload = await postJson(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    { "x-goog-api-key": key },
    {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: geminiSchema(schema),
        // Lookups need speed. These two can go below "low"; other models may reject it.
        thinkingConfig: { thinkingLevel: /^gemini-3\.(5-flash-lite|6-flash)$/.test(model) ? "minimal" : "low" },
      },
    },
    signal,
  );
  const candidate = payload?.candidates?.[0];
  if (candidate?.finishReason !== "STOP") throw new LookupError("badAnswer", candidate?.finishReason);
  const parts: { text?: string; thought?: boolean }[] = candidate.content?.parts ?? [];
  return parseJson(parts.map((part) => (part.thought ? "" : (part.text ?? ""))).join(""));
};
