import type { ErrorCode, Explanation, LookupReply, LookupRequest, RuntimeMessage } from "../shared/messages";
import { withoutMarks } from "../shared/format";
import { MAX_TEXT } from "../shared/text";
import { button, element, iconButton } from "./dom";
import { extensionAlive, lookup } from "./lookup";
import { Overlay } from "./overlay";
import { placePopup } from "./position";
import type { Selected } from "./selection";
import { showFormatted } from "./show-format";

const message = (name: string) => (extensionAlive() ? chrome.i18n.getMessage(name) : "");

const send = (runtimeMessage: RuntimeMessage) => {
  if (extensionAlive()) chrome.runtime.sendMessage(runtimeMessage).catch(() => undefined);
};

export function showPopup(selected: Selected, explainNow: boolean, onClose: () => void): Overlay {
  // Read now: after an extension update chrome.i18n stops working in this page.
  const reloadText = message("errorReload") || "Quick Explain was updated. Reload the page.";
  const popup = element("section", "popup");
  popup.setAttribute("role", "dialog");
  popup.setAttribute("aria-label", "Quick Explain");

  let spoke = false;
  const overlay = new Overlay(popup, () => {
    if (spoke) send({ type: "stopSpeaking" });
    onClose();
  });
  const { signal } = overlay;

  const title = element("div", "title");
  const pronunciation = element("span", "soft");
  if (selected.kind === "word") title.append(element("span", "word", selected.text), pronunciation);
  else title.append(element("div", "quote", selected.text));

  let copyText = "";
  const copy = iconButton("copy", message("copy"), async () => {
    const copied = await navigator.clipboard.writeText(copyText).then(() => true, () => false);
    copy.title = message(copied ? "copied" : "copyFailed");
    copy.setAttribute("aria-label", copy.title);
    copy.classList.add(copied ? "good" : "error");
  }, "square");
  copy.hidden = true;

  const header = element("header");
  header.append(
    title,
    iconButton("sound", message("listen"), () => {
      spoke = true;
      send({ type: "speak", text: selected.text });
    }, "square"),
    copy,
    iconButton("settings", message("settings"), () => send({ type: "openOptions" }), "square"),
    iconButton("close", message("close"), () => overlay.dispose(), "square"),
  );

  const translation = element("div", selected.formatted ? "translation formatted" : "translation");
  const explanation = element("div", "explanation");
  translation.setAttribute("aria-live", "polite");
  explanation.setAttribute("aria-live", "polite");

  const explainButton = button(message("explain"), () => explain(), "main");
  explainButton.hidden = true;
  const row = element("div", "row");
  row.append(translation, explainButton);
  popup.append(header, row, explanation);
  if (selected.kind === "sentence") {
    // As wide as the selected text, so a long answer needs fewer lines; the style sheet sets the limits.
    popup.style.setProperty("--selected", `${Math.round(selected.range.getBoundingClientRect().width)}px`);
  }

  let aiTranslated = false;

  const place = () => {
    const rect = selected.range.getBoundingClientRect();
    // A range whose text was removed from the page has no box; stay where we are.
    if (rect.width === 0 && rect.height === 0 && popup.style.top) return;
    const { left, top } = placePopup(rect, popup.getBoundingClientRect(), { width: innerWidth, height: innerHeight });
    popup.style.left = `${left}px`;
    popup.style.top = `${top}px`;
  };

  const showError = (target: HTMLElement, code: ErrorCode, detail: string | undefined, retry: () => void, keep = false) => {
    const texts: Record<ErrorCode, string> = {
      noKey: message("errorNoKey"),
      badKey: message("errorBadKey"),
      rateLimit: message("errorRateLimit"),
      busy: message("errorBusy"),
      network: message("errorNetwork"),
      timeout: message("errorTimeout"),
      badAnswer: message("errorBadAnswer"),
      provider: `${message("errorProvider")}${detail ? ` (${detail})` : ""}`,
      unavailable: "",
      reload: reloadText,
    };
    if (!keep) target.replaceChildren();
    target.append(element("p", code === "noKey" || keep ? "soft" : "error", texts[code]));
    if (code === "noKey" || code === "badKey") {
      target.append(button(message("openSettings"), () => send({ type: "openOptions" })));
    } else if (code !== "reload" && code !== "unavailable") {
      target.append(button(message("retry"), retry));
    }
  };

  const showTranslation = (text: string, ai: boolean) => {
    if (aiTranslated && !ai) return;
    aiTranslated = ai;
    copyText = selected.formatted ? withoutMarks(text) : text;
    copy.hidden = false;
    translation.replaceChildren(...(selected.formatted ? showFormatted(text) : [text]));
    translation.title = ai ? "AI" : "Chrome";
  };

  const showExplanation = (value: Explanation) => {
    showTranslation(value.translation, true);
    pronunciation.textContent = [value.ipa, value.partOfSpeech].filter(Boolean).join("  ");
    explanation.replaceChildren(element("p", "", value.meaning));
    if (value.points.length > 0) {
      const list = element("ul");
      list.append(...value.points.map((point) => element("li", "", point)));
      explanation.append(list);
    }
    if (value.example) explanation.append(element("p", "example", value.example));
  };

  const request = (part: LookupRequest["part"], by: LookupRequest["by"], done: (reply: LookupReply) => void) =>
    lookup({ part, kind: selected.kind, text: selected.text, formatted: selected.formatted, sentence: selected.sentence, by }, signal, (reply) => {
      done(reply);
      place();
    });

  const translate = (by: LookupRequest["by"]) => {
    translation.replaceChildren(element("span", "soft", message("translating")));
    request("translate", by, (reply) => {
      if (reply.ok && reply.part === "translate") {
        showTranslation(reply.translation, reply.source === "ai");
        if (reply.preview && !aiTranslated) improve();
      } else if (!reply.ok && !aiTranslated) showError(translation, reply.code, reply.detail, () => translate(by));
    });
  };

  /** Chrome's translation is on screen; replace it when the AI's arrives, keep it when that fails. */
  const improve = () => {
    const waiting = element("p", "soft", message("aiTranslating"));
    translation.append(waiting);
    request("translate", "ai", (reply) => {
      waiting.remove();
      if (reply.ok && reply.part === "translate") showTranslation(reply.translation, true);
      else if (!reply.ok && !aiTranslated) {
        const before = translation.childNodes.length;
        const retry = () => {
          while (translation.childNodes.length > before) translation.lastChild!.remove();
          improve();
        };
        showError(translation, reply.code, reply.detail, retry, true);
      }
    });
  };

  const explain = () => {
    explainButton.hidden = true;
    explanation.replaceChildren(element("p", "soft", message("explaining")));
    request("explain", "ai", (reply) => {
      if (reply.ok && reply.part === "explain") showExplanation(reply.explanation);
      else if (!reply.ok) showError(explanation, reply.code, reply.detail, explain);
    });
    place();
  };

  if (selected.text.length > MAX_TEXT) {
    translation.replaceChildren(element("span", "error", message("tooLong")));
  } else {
    translate(explainNow ? "chrome" : "any");
    if (explainNow) explain();
    else explainButton.hidden = !extensionAlive();
  }
  place();

  let frame = 0;
  const follow = (event: Event) => {
    if (overlay.owns(event)) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(place);
  };
  window.addEventListener("scroll", follow, { capture: true, passive: true, signal });
  window.addEventListener("resize", follow, { signal });
  signal.addEventListener("abort", () => cancelAnimationFrame(frame), { once: true });
  return overlay;
}
