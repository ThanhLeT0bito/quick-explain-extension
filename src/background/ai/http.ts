import { errorForStatus, LookupError } from "./errors";

export async function postJson(
  url: string,
  headers: Record<string, string>,
  body: unknown,
  signal: AbortSignal,
): Promise<any> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal,
  });
  const payload = await response.json().catch(() => {
    signal.throwIfAborted();
    return null;
  });
  if (!response.ok) throw errorForStatus(response.status, payload?.error?.message);
  return payload;
}

export function parseJson(text: unknown): unknown {
  try {
    return JSON.parse(text as string);
  } catch {
    throw new LookupError("badAnswer");
  }
}
