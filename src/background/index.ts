import { findLanguage } from "../shared/languages";
import { LOOKUP_PORT, type Explanation, type LookupReply, type LookupRequest, type RuntimeMessage, type TabMessage } from "../shared/messages";
import { MAX_FORMATTED, translateFormatted } from "../shared/format";
import { loadSettings, normalize, pageSettings } from "../shared/settings";
import { cleanText, MAX_SENTENCE, MAX_TEXT } from "../shared/text";
import { askAi } from "./ai";
import { LookupError } from "./ai/errors";
import { explainPrompt, readExplanation, readTranslation, translatePrompt } from "./ai/prompt";
import { AnswerCache } from "./cache";
import { translateWithChrome } from "./chrome-translator";

// Content scripts run inside web pages, so they must not be able to read the API keys.
void chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });

const cache = new AnswerCache(chrome.storage.session);

async function lookup(request: LookupRequest, signal: AbortSignal): Promise<LookupReply> {
  const settings = await loadSettings();
  const target = findLanguage(settings.target);

  if (request.part === "translate" && request.by !== "ai") {
    const translation = await translateFormatted(request.formatted || request.text, (lines) =>
      translateWithChrome(lines, target),
    );
    const preview = settings.translator === "ai" && request.by === "any";
    if (translation) return { ok: true, part: "translate", translation, source: "chrome", preview };
    if (request.by === "chrome") throw new LookupError("unavailable");
  }

  signal.throwIfAborted();
  const key = JSON.stringify([
    request.part, request.kind, request.formatted || request.text, request.sentence,
    settings.provider, settings.models[settings.provider], settings.target, settings.explainIn,
  ]);

  if (request.part === "translate") {
    let translation = await cache.get<string>(key);
    if (!translation) {
      translation = await askAi(settings, translatePrompt(request, target), readTranslation, signal);
      await cache.set(key, translation);
    }
    return { ok: true, part: "translate", translation, source: "ai", preview: false };
  }

  let explanation = await cache.get<Explanation>(key);
  if (!explanation) {
    const prompt = explainPrompt(request, target, settings.explainIn === "english");
    explanation = await askAi(settings, prompt, readExplanation, signal);
    await cache.set(key, explanation);
  }
  return { ok: true, part: "explain", explanation };
}

function failure(error: unknown): LookupReply {
  return error instanceof LookupError
    ? { ok: false, code: error.code, detail: error.detail }
    : { ok: false, code: "network" };
}

// These listeners live as long as the service worker. Port listeners die with their port.
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== LOOKUP_PORT) return;
  const abort = new AbortController();
  port.onDisconnect.addListener(() => abort.abort());
  port.onMessage.addListener(async (raw: LookupRequest) => {
    const request: LookupRequest = {
      part: raw.part === "explain" ? "explain" : "translate",
      kind: raw.kind === "word" ? "word" : "sentence",
      text: cleanText(String(raw.text)).slice(0, MAX_TEXT),
      formatted: String(raw.formatted ?? "").slice(0, MAX_FORMATTED),
      sentence: cleanText(String(raw.sentence)).slice(0, MAX_SENTENCE),
      by: raw.by === "chrome" || raw.by === "ai" ? raw.by : "any",
    };
    const reply = await lookup(request, abort.signal).catch(failure);
    if (!abort.signal.aborted) port.postMessage(reply);
  });
});

chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, reply) => {
  switch (message.type) {
    case "getPageSettings":
      loadSettings().then((settings) => reply(pageSettings(settings)));
      return true;
    case "testAi": {
      const request: LookupRequest = { part: "translate", kind: "word", text: "hello", formatted: "", sentence: "", by: "ai" };
      loadSettings()
        .then((settings) =>
          askAi(settings, translatePrompt(request, findLanguage(settings.target)), readTranslation, new AbortController().signal),
        )
        .then((translation): LookupReply => ({ ok: true, part: "translate", translation, source: "ai", preview: false }))
        .catch(failure)
        .then(reply);
      return true;
    }
    case "openOptions":
      void chrome.runtime.openOptionsPage();
      return false;
    case "speak":
      chrome.tts.speak(message.text.slice(0, MAX_TEXT), { lang: "en-US", rate: 0.95 });
      return false;
    case "stopSpeaking":
      chrome.tts.stop();
      return false;
    default:
      return false;
  }
});

chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== "local" || !changes.settings) return;
  const message: TabMessage = { type: "pageSettings", settings: pageSettings(normalize(changes.settings.newValue)) };
  for (const tab of await chrome.tabs.query({})) {
    // Tabs without the content script (chrome:// pages, tabs opened before installing) reject this.
    if (tab.id !== undefined) chrome.tabs.sendMessage(tab.id, message).catch(() => undefined);
  }
});

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") void chrome.runtime.openOptionsPage();
});
