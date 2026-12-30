import { byId, localize, t } from "../shared/page";
import { loadSettings, updateSettings } from "../shared/settings";

localize();
byId("settings").onclick = () => void chrome.runtime.openOptionsPage();

const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const url = tab?.url && URL.canParse(tab.url) ? new URL(tab.url) : undefined;
const host = url && /^https?:$/.test(url.protocol) ? url.hostname : undefined;
const toggle = byId<HTMLButtonElement>("toggle");

function show(disabledHosts: string[]): void {
  if (!host) {
    byId("state").textContent = t("siteUnsupported");
    return;
  }
  const off = disabledHosts.includes(host);
  byId("state").textContent = t(off ? "siteOff" : "siteOn", host);
  toggle.textContent = t(off ? "turnOnSite" : "turnOff");
  toggle.hidden = false;
}

toggle.onclick = async () => {
  const { disabledHosts } = await updateSettings((settings) => ({
    disabledHosts: settings.disabledHosts.includes(host!)
      ? settings.disabledHosts.filter((item) => item !== host)
      : [...settings.disabledHosts, host!],
  }));
  show(disabledHosts);
};

show((await loadSettings()).disabledHosts);
