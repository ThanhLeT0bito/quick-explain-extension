/** Helpers for the extension's own pages. */
export const t = (name: string, value?: string): string => chrome.i18n.getMessage(name, value);

export const byId = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

/** Fills every element marked data-i18n. */
export function localize(): void {
  document.documentElement.lang = chrome.i18n.getUILanguage();
  for (const node of document.querySelectorAll<HTMLElement>("[data-i18n]")) node.textContent = t(node.dataset.i18n!);
}
