import type { Language } from "../shared/languages";
import type { OffscreenReply, RuntimeMessage } from "../shared/messages";

let creating: Promise<void> | undefined;

async function ensureOffscreen(): Promise<void> {
  if (await chrome.offscreen.hasDocument()) return;
  creating ??= chrome.offscreen
    .createDocument({
      url: "offscreen.html",
      reasons: [chrome.offscreen.Reason.DOM_PARSER],
      justification: "Runs Chrome's built-in translator, which needs a document.",
    })
    .finally(() => (creating = undefined));
  await creating;
}

/** Translates on this computer; null when Chrome cannot (language not offered or not downloaded). */
export async function translateWithChrome(lines: string[], target: Language): Promise<string[] | null> {
  if (!target.chrome) return null;
  try {
    await ensureOffscreen();
    const message: RuntimeMessage = { type: "offscreenTranslate", lines, target: target.chrome };
    const reply: OffscreenReply | undefined = await chrome.runtime.sendMessage(message);
    return reply?.lines ?? null;
  } catch {
    return null;
  }
}
