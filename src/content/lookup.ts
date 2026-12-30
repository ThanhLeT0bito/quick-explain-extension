import { LOOKUP_PORT, type LookupReply, type LookupRequest } from "../shared/messages";

/** False once the extension was updated or removed while this page stayed open. */
export const extensionAlive = (): boolean => Boolean(chrome.runtime?.id);

/** Sends one request; aborting closes the port, which cancels the AI call. Never resolves after an abort. */
export function lookup(request: LookupRequest, signal: AbortSignal, done: (reply: LookupReply) => void): void {
  if (signal.aborted) return;
  let port: chrome.runtime.Port;
  try {
    port = chrome.runtime.connect({ name: LOOKUP_PORT });
  } catch {
    done({ ok: false, code: "reload" });
    return;
  }
  const close = () => port.disconnect();
  const finish = (reply: LookupReply) => {
    signal.removeEventListener("abort", close);
    if (!signal.aborted) done(reply);
  };
  signal.addEventListener("abort", close, { once: true });
  port.onMessage.addListener((reply: LookupReply) => {
    port.disconnect();
    finish(reply);
  });
  // Only fires when the other side goes away before answering.
  port.onDisconnect.addListener(() => finish({ ok: false, code: extensionAlive() ? "network" : "reload" }));
  port.postMessage(request);
}
