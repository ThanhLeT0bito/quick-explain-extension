import type { OffscreenReply, RuntimeMessage } from "../shared/messages";

let current: { target: string; translator: Promise<Translator> } | undefined;

async function translate(lines: string[], target: string): Promise<string[] | null> {
  if (typeof Translator === "undefined") return null;
  if (current?.target !== target) {
    const pair = { sourceLanguage: "en", targetLanguage: target };
    if ((await Translator.availability(pair)) !== "available") return null;
    void current?.translator.then((old) => old.destroy(), () => undefined);
    current = { target, translator: Translator.create(pair) };
  }
  const used = current;
  try {
    const translator = await used.translator;
    const translated: string[] = [];
    for (const line of lines) translated.push(await translator.translate(line));
    return translated;
  } catch (error) {
    if (current === used) current = undefined;
    throw error;
  }
}

// Lives as long as this document, which Chrome closes with the extension.
chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, reply: (value: OffscreenReply) => void) => {
  if (message.type !== "offscreenTranslate") return false;
  translate(message.lines, message.target).then(
    (lines) => reply({ lines }),
    () => reply({ lines: null }),
  );
  return true;
});
