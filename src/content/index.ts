import type { RuntimeMessage, TabMessage } from "../shared/messages";
import type { Action, PageSettings } from "../shared/settings";
import { sameLanguage } from "../shared/text";
import { showIcon } from "./icon";
import { extensionAlive } from "./lookup";
import type { Overlay } from "./overlay";
import { showPopup } from "./popup";
import { isControl, readSelection, type Selected } from "./selection";

/** Long enough to tell a double-click from the start of a triple-click. */
const DOUBLE_CLICK_WAIT_MS = 250;

let settings: PageSettings | undefined;
let page: AbortController | undefined;
let overlay: Overlay | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;

function topHost(): string {
  const origins = location.ancestorOrigins;
  const top = origins.length > 0 ? origins[origins.length - 1]! : location.origin;
  return URL.canParse(top) ? new URL(top).hostname : "";
}

function open(create: (onClose: () => void) => Overlay): void {
  overlay?.dispose();
  const created = create(() => {
    if (overlay === created) overlay = undefined;
  });
  overlay = created;
}

const openPopup = (selected: Selected, explainNow: boolean) =>
  open((onClose) => showPopup(selected, explainNow, onClose));

function act(action: Action, selected: Selected): void {
  if (action === "off") return;
  if (action === "explain" || action === "translate") openPopup(selected, action === "explain");
  else open((onClose) => showIcon(selected, () => openPopup(selected, false), onClose));
}

function onMouseUp(event: MouseEvent): void {
  if (event.button !== 0 || overlay?.owns(event) || isControl(event.composedPath()[0])) return;

  const doubleClick = event.detail === 2;
  clearTimeout(timer);
  // The browser updates the selection after mouseup when a click clears it.
  timer = setTimeout(
    () => {
      const selected = readSelection();
      if (!selected || !settings) return;
      if (!extensionAlive()) {
        // Updated while this page was open: say so once, then stop listening.
        page?.abort();
        openPopup(selected, false);
        return;
      }
      if (!doubleClick || selected.text.includes(" ")) return act(settings.select, selected);
      const action = settings.doubleClick;
      // Reading a page already in your own language: no popup, and no AI request, on every double-click.
      const readable = sameLanguage(selected.pageLanguage, settings.target);
      act(action !== "off" && readable ? "icon" : action, selected);
    },
    doubleClick ? DOUBLE_CLICK_WAIT_MS : 0,
  );
}

function start(): void {
  if (page) return;
  page = new AbortController();
  const options = { capture: true, signal: page.signal };
  window.addEventListener("mousedown", () => clearTimeout(timer), options);
  window.addEventListener("mouseup", onMouseUp, options);
}

function stop(): void {
  clearTimeout(timer);
  overlay?.dispose();
  page?.abort();
  page = undefined;
}

function apply(next: PageSettings): void {
  settings = next;
  const enabled = !next.disabledHosts.includes(topHost()) && (next.doubleClick !== "off" || next.select !== "off");
  if (enabled) start();
  else stop();
}

// Must stay while the page is open, so that a page turned off can be turned on again. Chrome drops it with the page.
chrome.runtime.onMessage.addListener((message: TabMessage) => {
  if (message.type === "pageSettings") apply(message.settings);
});

const ask: RuntimeMessage = { type: "getPageSettings" };
chrome.runtime.sendMessage(ask).then(
  (reply: PageSettings | undefined) => reply && !settings && apply(reply),
  () => undefined,
);
