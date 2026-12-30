import { findLanguage, LANGUAGES } from "../shared/languages";
import type { ErrorCode, LookupReply, RuntimeMessage } from "../shared/messages";
import { byId, localize, t } from "../shared/page";
import { DEFAULT_MODELS, loadSettings, updateSettings, type Action, type Provider, type Settings } from "../shared/settings";

const KEY_PAGES: Record<Provider, string> = {
  gemini: "https://aistudio.google.com/apikey",
  groq: "https://console.groq.com/keys",
  claude: "https://platform.claude.com/settings/keys",
};

const MODELS: Record<Provider, string[]> = {
  gemini: [DEFAULT_MODELS.gemini, "gemini-3.6-flash", "gemini-3.5-flash-lite"],
  groq: [DEFAULT_MODELS.groq, "openai/gpt-oss-20b"],
  claude: [DEFAULT_MODELS.claude, "claude-sonnet-5-6", "claude-opus-5-6"],
};

const ERRORS: Partial<Record<ErrorCode, string>> = {
  noKey: "errorNoKey",
  badKey: "errorBadKey",
  rateLimit: "errorRateLimit",
  busy: "errorBusy",
  timeout: "errorTimeout",
  badAnswer: "errorBadAnswer",
  provider: "errorProvider",
};

const provider = byId<HTMLSelectElement>("provider");
const key = byId<HTMLInputElement>("key");
const model = byId<HTMLInputElement>("model");
const test = byId<HTMLButtonElement>("test");
const testResult = byId("testResult");
const target = byId<HTMLSelectElement>("target");
const translator = byId<HTMLSelectElement>("translator");
const explainIn = byId<HTMLSelectElement>("explainIn");
const download = byId<HTMLButtonElement>("download");
const quickState = byId("quickState");

let settings: Settings;
let downloading = false;

const option = (value: string, text: string) => new Option(text, value);

function setStatus(node: HTMLElement, text: string, tone: "" | "good" | "bad" = ""): void {
  node.textContent = text;
  node.className = tone;
}

async function save(change: (current: Settings) => Partial<Settings>): Promise<void> {
  settings = await updateSettings(change);
  render();
}

function render(): void {
  const current = settings.provider;
  const saved = settings.keys[current];
  provider.value = current;
  key.value = "";
  key.placeholder = saved ? t("keySaved", saved.slice(-4)) : t("keyNone");
  byId("removeKey").hidden = !saved;
  byId<HTMLAnchorElement>("getKey").href = KEY_PAGES[current];
  model.value = settings.models[current];
  byId("models").replaceChildren(...MODELS[current].map((name) => option(name, name)));
  for (const name of ["doubleClick", "select"] as const) byId<HTMLSelectElement>(name).value = settings[name];
  target.value = settings.target;
  explainIn.value = settings.explainIn;
  translator.value = settings.translator;
  byId("quick").hidden = settings.translator === "ai";

  byId("noSites").hidden = settings.disabledHosts.length > 0;
  byId("sites").replaceChildren(
    ...settings.disabledHosts.map((host) => {
      const item = document.createElement("li");
      const turnOn = document.createElement("button");
      turnOn.textContent = t("turnOn");
      turnOn.onclick = () =>
        void save((current) => ({ disabledHosts: current.disabledHosts.filter((other) => other !== host) }));
      item.append(host, turnOn);
      return item;
    }),
  );
}

const pair = () => ({ sourceLanguage: "en", targetLanguage: findLanguage(settings.target).chrome ?? "" });

async function renderQuick(): Promise<void> {
  if (downloading) return;
  const wanted = pair();
  const state =
    typeof Translator === "undefined" || !wanted.targetLanguage ? "unavailable" : await Translator.availability(wanted);
  if (wanted.targetLanguage !== pair().targetLanguage) return;
  download.hidden = state === "available" || state === "unavailable";
  if (state === "available") setStatus(quickState, t("quickReady"), "good");
  else setStatus(quickState, t(state === "unavailable" ? "quickUnavailable" : "quickNeeded"));
}

download.onclick = async () => {
  downloading = true;
  download.disabled = target.disabled = true;
  let failed = false;
  try {
    setStatus(quickState, t("downloading", "0"));
    const translator = await Translator.create({
      ...pair(),
      monitor: (monitor) =>
        monitor.addEventListener("downloadprogress", (event) =>
          setStatus(quickState, t("downloading", String(Math.round((event as ProgressEvent).loaded * 100)))),
        ),
    });
    translator.destroy();
  } catch {
    failed = true;
  }
  downloading = false;
  download.disabled = target.disabled = false;
  await renderQuick();
  if (failed) setStatus(quickState, t("downloadFailed"), "bad");
};

provider.onchange = () => {
  setStatus(testResult, "");
  void save(() => ({ provider: provider.value as Provider }));
};

byId<HTMLFormElement>("keyForm").onsubmit = (event) => {
  event.preventDefault();
  const value = key.value.trim();
  key.value = "";
  if (value) void save((current) => ({ keys: { ...current.keys, [current.provider]: value } }));
};

byId("removeKey").onclick = () => void save((current) => ({ keys: { ...current.keys, [current.provider]: "" } }));

model.onchange = () => void save((current) => ({ models: { ...current.models, [current.provider]: model.value } }));

for (const name of ["doubleClick", "select"] as const) {
  const box = byId<HTMLSelectElement>(name);
  box.append(
    option("explain", t("actionExplain")),
    option("translate", t("actionTranslate")),
    option("icon", t("actionIcon")),
    option("off", t("actionOff")),
  );
  box.onchange = () => void save(() => ({ [name]: box.value as Action }));
}

target.append(
  ...LANGUAGES.map(({ code, name, nativeName }) => option(code, nativeName === name ? name : `${nativeName} (${name})`)),
);
target.onchange = async () => {
  await save(() => ({ target: target.value }));
  await renderQuick();
};
translator.onchange = () => void save(() => ({ translator: translator.value as Settings["translator"] }));
explainIn.onchange = () => void save(() => ({ explainIn: explainIn.value as Settings["explainIn"] }));

test.onclick = async () => {
  test.disabled = true;
  const typed = key.value.trim();
  key.value = "";
  if (typed) await save((current) => ({ keys: { ...current.keys, [current.provider]: typed } }));
  setStatus(testResult, t("testing"));
  const message: RuntimeMessage = { type: "testAi" };
  const reply: LookupReply = await chrome.runtime.sendMessage(message);
  if (reply.ok && reply.part === "translate") setStatus(testResult, t("testOk", reply.translation), "good");
  else if (!reply.ok) {
    const detail = reply.code === "provider" && reply.detail ? ` (${reply.detail})` : "";
    setStatus(testResult, t(ERRORS[reply.code] ?? "errorNetwork") + detail, "bad");
  }
  test.disabled = false;
};

localize();
settings = await loadSettings();
render();
await renderQuick();

// Keeps the list right when a site is turned off from the toolbar while this page is open; ends with the page.
chrome.storage.onChanged.addListener(async (_changes, area) => {
  if (area !== "local") return;
  const typed = key.value;
  settings = await loadSettings();
  render();
  key.value = typed;
});
