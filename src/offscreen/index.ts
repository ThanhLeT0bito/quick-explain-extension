import type { OffscreenReply, RuntimeMessage } from "../shared/messages";

let current: { target: string; translator: Promise<Translator> } | undefined;

async function translate(text: string, target: string): Promise<string | null> {
  if (typeof Translator === "undefined") return null;
  if (current?.target !== target) {
    const pair = { sourceLanguage: "en", targetLanguage: target };
    if ((await Translator.availability(pair)) !== "available") return null;
    void current?.translator.then((old) => old.destroy(), () => undefined);
    current = { target, translator: Translator.create(pair) };
  }
  const used = current;
  try {
    return await (await used.translator).translate(text);
  } catch (error) {
    if (current === used) current = undefined;
    throw error;
  }
}

// Lives as long as this document, which Chrome closes with the extension.
chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, reply: (value: OffscreenReply) => void) => {
  if (message.type !== "offscreenTranslate") return false;
  translate(message.text, message.target).then(
    (translation) => reply({ translation }),
    () => reply({ translation: null }),
  );
  return true;
});
