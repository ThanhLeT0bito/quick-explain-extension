// Runs the built extension in the installed Chrome, in its own profile, with fake AI answers.
import assert from "node:assert/strict";
import { mkdir, rm } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import puppeteer from "puppeteer-core";

const out = path.resolve(".e2e");
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

const LONG = "word ".repeat(300);
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Test</title>
<style>body{font:18px/1.6 Georgia;margin:60px;height:2400px}</style>
<h1>Reading page</h1>
<p id="p">Old news first. The network stayed <b id="word">resilient</b> under heavy load. More text follows here.</p>
<p id="wide">Every engineer on the platform team agreed that the new design would keep the whole network stable even when traffic doubled overnight.</p>
<p id="vi" lang="vi"><span id="viword">xin</span> chào các bạn</p>
<p><input id="input" value="resilient text"> <button id="button">resilient</button></p>
<div id="edit" contenteditable>editable resilient</div>
<p id="long">${LONG}</p>
<div id="rich"><p>This updates it only on success (<code>SAVE_BUTTON</code>, above):</p>
<ul><li><code>DARK_MODE</code> is not in <code>isKnown</code>,
 so it returns early.</li><li>Inside the menu:<ol start="3"><li>nested item</li></ol></li></ul>
<p>Basket 2 shows <strong>$250</strong> instead.<br>Next <b>line</b>.</p><p style="display:none">hidden</p><p id="richend"><b>Fix:</b> add a test.</p></div>
<iframe id="frame" src="/frame" width="600" height="400"></iframe></html>`;
const frame = `<!doctype html><html lang="en"><p>Framed <b id="word">resilient</b> text.</p></html>`;
const server = http.createServer((request, response) => {
  response.setHeader("content-type", "text/html");
  response.end(request.url === "/frame" ? frame : html);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const site = `http://127.0.0.1:${server.address().port}/`;

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: process.env.HEADED !== "1",
  pipe: true,
  enableExtensions: [path.resolve("dist")],
  userDataDir: path.join(out, "profile"),
  defaultViewport: { width: 1000, height: 700 },
});

let failed = 0;
async function check(name, run) {
  try {
    await run();
    console.log(`ok    ${name}`);
  } catch (error) {
    failed++;
    console.log(`FAIL  ${name}\n      ${error.stack}`);
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(what, probe, ms = 4000) {
  const end = Date.now() + ms;
  for (;;) {
    const value = await probe();
    if (value) return value;
    if (Date.now() > end) throw new Error(`Timed out: ${what}`);
    await sleep(40);
  }
}

try {
  const target = await browser.waitForTarget((t) => t.type() === "service_worker" && t.url().endsWith("background.js"));
  const id = new URL(target.url()).host;
  const worker = await target.worker();
  await worker.evaluate(() => {
    globalThis.ai = { calls: [], aborted: 0, delay: 0, status: 200 };
    globalThis.fetch = (url, init) =>
      new Promise((resolve, reject) => {
        const body = JSON.parse(init.body);
        ai.calls.push({ url: String(url), body });
        init.signal.addEventListener("abort", () => { ai.aborted++; reject(init.signal.reason); });
        const answer = {
          translation: "kiên cường", ipa: "/rɪˈzɪliənt/", partOfSpeech: "adj", meaning: "<b>Vẫn chạy</b> được sau sự cố.",
          example: "She is resilient under stress.", points: ["“heavy load”: tải nặng"],
        };
        const payload = ai.status === 200
          ? { candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(answer) }] } }] }
          : { error: { message: "nope" } };
        setTimeout(() => resolve(new Response(JSON.stringify(payload), { status: ai.status })), ai.delay);
      });
  });
  const ai = (change = {}) => worker.evaluate((c) => (Object.assign(ai, c), { ...ai }), change);
  const set = async (change) => {
    await worker.evaluate(async (c) => {
      const { settings } = await chrome.storage.local.get("settings");
      await chrome.storage.local.set({ settings: { ...settings, ...c } });
    }, change);
    await sleep(150);
  };
  const reset = async (page) => {
    await page.keyboard.press("Escape");
    await page.mouse.click(900, 20);
    await sleep(60);
    await ai({ calls: [], aborted: 0, delay: 0, status: 200 });
  };

  // The popup lives in a closed shadow root, which only the DevTools protocol can look into.
  const inspect = async (page, className) => {
    const client = (page.cdp ??= await page.createCDPSession());
    const { root } = await client.send("DOM.getDocument", { depth: -1, pierce: true });
    const find = (node) => {
      const attributes = node.attributes ?? [];
      if (attributes[attributes.indexOf("class") + 1]?.split(" ").includes(className) && attributes.includes("class")) return node;
      for (const child of [...(node.children ?? []), ...(node.shadowRoots ?? []), ...(node.contentDocument ? [node.contentDocument] : [])]) {
        const hit = find(child);
        if (hit) return hit;
      }
      return null;
    };
    const node = find(root);
    if (!node) return null;
    try {
      const { outerHTML } = await client.send("DOM.getOuterHTML", { nodeId: node.nodeId });
      const { model } = await client.send("DOM.getBoxModel", { nodeId: node.nodeId });
      const [left, top, , , right, bottom] = model.border;
      return { html: outerHTML, left, top, right, bottom, x: (left + right) / 2, y: (top + bottom) / 2 };
    } catch {
      return null; // Changed while being read.
    }
  };
  const popupWith = (page, text) =>
    until(`popup with "${text}"`, async () => {
      const popup = await inspect(page, "popup");
      return popup?.html.includes(text) && popup;
    });
  const box = (page, selector) => page.$eval(selector, (node) => {
    const { left, top, width, height, bottom, right } = node.getBoundingClientRect();
    return { left, top, right, bottom, x: left + width / 2, y: top + height / 2 };
  });
  const clicks = async (page, selector, count) => {
    const { x, y } = await box(page, selector);
    await page.mouse.click(x, y, { count });
  };
  const drag = async (page, selector) => {
    const area = await box(page, selector);
    await page.mouse.move(area.left + 1, area.top + 12);
    await page.mouse.down();
    await page.mouse.move(area.left + 300, area.top + 12, { steps: 4 });
    await page.mouse.up();
  };

  const options = await until("options page after install", async () =>
    (await browser.pages()).find((p) => p.url() === `chrome-extension://${id}/options.html`));
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]);
  await page.goto(site);

  await check("no key: popup points to settings and calls no AI", async () => {
    await clicks(page, "#word", 2);
    await popupWith(page, "Open settings");
    assert.equal((await ai()).calls.length, 0);
  });

  await check("options: saving a key works and never shows it", async () => {
    await options.bringToFront();
    await options.type("#key", "test-key-1234");
    await options.keyboard.press("Enter");
    await until("saved key", () => options.$eval("#key", (n) => n.placeholder.includes("1234") && n.value === ""));
    assert.ok(!(await options.content()).includes("test-key"));
    await options.click("#test");
    await until("test result", () => options.$eval("#testResult", (n) => n.textContent.includes("kiên cường")));
    await options.screenshot({ path: path.join(out, "options.png"), fullPage: true });
  });
  // Chrome stops drawing background tabs, so every later check needs this one in front.
  await page.bringToFront();

  await check("double-click explains at once, with one AI call and the sentence", async () => {
    await reset(page);
    await clicks(page, "#word", 2);
    const popup = await popupWith(page, "Vẫn chạy");
    const { calls } = await ai();
    assert.equal(calls.length, 1);
    assert.ok(JSON.stringify(calls[0].body).includes("The network stayed resilient under heavy load."));
    assert.ok(!JSON.stringify(calls[0].body).includes("Old news"));
    assert.ok(popup.html.includes("&lt;b&gt;Vẫn chạy"), "AI text must not become HTML");
    const word = await box(page, "#word");
    assert.ok(popup.top >= word.bottom && popup.top < word.bottom + 20);
    await page.screenshot({ path: path.join(out, "popup-light.png") });
  });

  await check("same word again comes from the cache", async () => {
    await reset(page);
    await clicks(page, "#word", 2);
    await popupWith(page, "Vẫn chạy");
    assert.equal((await ai()).calls.length, 0);
  });

  await check("popup follows the text on scroll; Escape and outside click close it", async () => {
    const before = await inspect(page, "popup");
    await page.evaluate(() => scrollBy(0, 60));
    await until("popup moved", async () => Math.abs((await inspect(page, "popup")).top - (before.top - 60)) < 2);
    await page.evaluate(() => scrollTo(0, 0));
    await page.keyboard.press("Escape");
    assert.equal(await inspect(page, "popup"), null);
    await clicks(page, "#word", 2);
    await popupWith(page, "Vẫn chạy");
    await page.mouse.click(900, 20);
    assert.equal(await inspect(page, "popup"), null);
  });

  await check("selecting shows only the icon; the icon translates; Explain asks the AI", async () => {
    await reset(page);
    await drag(page, "#p");
    const icon = await until("icon", () => inspect(page, "icon"));
    await sleep(200);
    assert.equal((await ai()).calls.length, 0);
    await page.screenshot({ path: path.join(out, "icon.png") });
    await page.mouse.click(icon.x, icon.y);
    await popupWith(page, "kiên cường");
    const main = await until("Explain", () => inspect(page, "main"));
    await page.mouse.click(main.x, main.y);
    const popup = await popupWith(page, "tải nặng");
    const selected = await page.evaluate(() => getSelection().getRangeAt(0).getBoundingClientRect().width);
    assert.ok(Math.abs(popup.right - popup.left - Math.max(300, selected)) <= 2, `popup ${popup.right - popup.left}, selected ${selected}`);
    assert.equal(await inspect(page, "icon"), null);
  });

  await check("popup stays small", async () => {
    await reset(page);
    await set({ doubleClick: "icon" });
    await clicks(page, "#word", 2);
    const icon = await until("icon", () => inspect(page, "icon"));
    await page.mouse.click(icon.x, icon.y);
    const small = await popupWith(page, "kiên cường");
    await page.screenshot({ path: path.join(out, "popup-small.png") });
    assert.ok(small.right - small.left <= 240 && small.bottom - small.top <= 70, JSON.stringify({ ...small, html: "" }));
    await set({ doubleClick: "explain" });
    await reset(page);
    await clicks(page, "#word", 2);
    const full = await popupWith(page, "Vẫn chạy");
    assert.ok(full.right - full.left <= 300 && full.bottom - full.top <= 190, JSON.stringify({ ...full, html: "" }));
  });

  await check("a long selection gives an equally wide popup, up to a limit", async () => {
    for (const [selector, expected] of [["#p", null], ["#wide", 720]]) {
      await reset(page);
      await clicks(page, selector, 3);
      const icon = await until("icon", () => inspect(page, "icon"));
      await page.mouse.click(icon.x, icon.y);
      const popup = await popupWith(page, "kiên cường");
      const selected = await page.evaluate(() => getSelection().getRangeAt(0).getBoundingClientRect().width);
      const width = popup.right - popup.left;
      assert.ok(Math.abs(width - (expected ?? Math.min(720, selected))) <= 2, `${selector}: popup ${width}, selected ${selected}`);
      if (selector === "#p") await page.screenshot({ path: path.join(out, "popup-wide.png") });
    }
  });

  await check("translate only: opens at once and leaves explaining to the button", async () => {
    await options.bringToFront();
    await options.select("#doubleClick", "translate");
    await options.select("#select", "translate");
    await page.bringToFront();
    for (const act of [() => clicks(page, "#word", 2), () => drag(page, "#p")]) {
      await reset(page);
      await act();
      await popupWith(page, "kiên cường");
      assert.ok(await inspect(page, "main"), "Explain button");
      assert.ok(!(await inspect(page, "popup")).html.includes("Vẫn chạy"));
    }
    await reset(page);
    await clicks(page, "#viword", 2);
    await until("icon", () => inspect(page, "icon"));
    await set({ doubleClick: "explain", select: "icon" });
  });

  await check("translator: Chrome by default, the AI with its sentence when chosen", async () => {
    await worker.evaluate(() => {
      globalThis.realSend = chrome.runtime.sendMessage;
      chrome.runtime.sendMessage = async () => ({ lines: ["bản dịch Chrome"] });
    });
    await set({ doubleClick: "translate", target: "ko" }); // Another cache key.
    await reset(page);
    await clicks(page, "#word", 2);
    await popupWith(page, "bản dịch Chrome");
    assert.equal((await ai()).calls.length, 0);
    await options.bringToFront();
    await options.select("#translator", "ai");
    await until("quick section hidden", () => options.$eval("#quick", (n) => n.hidden));
    await options.screenshot({ path: path.join(out, "options-ai.png"), fullPage: true });
    await page.bringToFront();
    await reset(page);
    await clicks(page, "#word", 2);
    await popupWith(page, "kiên cường");
    const { calls } = await ai();
    assert.equal(calls.length, 1);
    assert.ok(JSON.stringify(calls[0].body).includes("The network stayed resilient under heavy load."));
    // Slow AI: Chrome's translation is there meanwhile. Failing AI: it stays.
    await set({ target: "th" });
    await reset(page);
    await ai({ delay: 900 });
    await clicks(page, "#word", 2);
    await popupWith(page, "AI is translating");
    assert.ok((await inspect(page, "popup")).html.includes("bản dịch Chrome"));
    await popupWith(page, "kiên cường");
    assert.ok(!(await inspect(page, "popup")).html.includes("bản dịch Chrome"));
    await set({ target: "ja" });
    await reset(page);
    await ai({ status: 503 });
    await clicks(page, "#word", 2);
    const kept = await popupWith(page, "overloaded");
    assert.ok(kept.html.includes("bản dịch Chrome"));
    await page.screenshot({ path: path.join(out, "popup-busy.png") });
    await worker.evaluate(() => { chrome.runtime.sendMessage = globalThis.realSend; });
    await set({ doubleClick: "explain", target: "vi", translator: "chrome" });
  });

  await check("translation keeps paragraphs, lists, bold and code", async () => {
    await reset(page);
    await worker.evaluate(() => {
      globalThis.sent = [];
      globalThis.realSend = chrome.runtime.sendMessage;
      chrome.runtime.sendMessage = async ({ lines }) => (sent.push(...lines), { lines: lines.map((l) => "VI " + l.replace("**$250**", "** $ 250 **")) });
    });
    await page.$eval("#rich", (node) => node.scrollIntoView({ block: "center" }));
    const from = await box(page, "#rich p");
    const to = await box(page, "#richend");
    await page.mouse.move(from.left + 1, from.top + 12);
    await page.mouse.down();
    await page.mouse.move(to.left + 200, to.top + 14, { steps: 6 });
    await page.mouse.up();
    const icon = await until("icon", () => inspect(page, "icon"));
    await page.mouse.click(icon.x, icon.y);
    const popup = await popupWith(page, "VI ");
    assert.deepEqual(await worker.evaluate(() => sent), [
      "This updates it only on success ({0}, above):", "{0} is not in {1}, so it returns early.", "Inside the menu:",
      "nested item", "Basket 2 shows **$250** instead.", "Next **line**.", "**Fix:** add a test.",
    ]);
    for (const piece of ["<code class=\"\">SAVE_BUTTON</code>", "<strong class=\"\">$250</strong>", ">3.</span>", ">•</span>"]) assert.ok(popup.html.includes(piece), piece + "\n" + popup.html);
    await page.screenshot({ path: path.join(out, "popup-rich.png") });
    // The AI gets the same structure.
    const main = await until("Explain", () => inspect(page, "main"));
    await page.mouse.click(main.x, main.y);
    await popupWith(page, "Vẫn chạy");
    const body = (await ai()).calls[0].body;
    assert.ok(JSON.parse(body.contents[0].parts[0].text).text.includes("\n- `DARK_MODE` is not in `isKnown`, so it returns early.\n- Inside the menu:\n  3. nested item\n"));
    await worker.evaluate(() => { chrome.runtime.sendMessage = globalThis.realSend; });
    await page.evaluate(() => scrollTo(0, 0));
  });

  await check("triple-click is a selection, not a double-click", async () => {
    await reset(page);
    await clicks(page, "#p", 3);
    await until("icon", () => inspect(page, "icon"));
    await sleep(350);
    assert.equal(await inspect(page, "popup"), null);
    assert.equal((await ai()).calls.length, 0);
  });

  await check("inputs, buttons and editable text are left alone", async () => {
    for (const selector of ["#input", "#button", "#edit"]) {
      await reset(page);
      await clicks(page, selector, 2);
      await sleep(350);
      assert.equal((await inspect(page, "popup")) ?? (await inspect(page, "icon")), null, selector);
    }
  });

  await check("double-click in the reader's own language only shows the icon", async () => {
    await reset(page);
    await clicks(page, "#viword", 2);
    await until("icon", () => inspect(page, "icon"));
    assert.equal((await ai()).calls.length, 0);
  });

  await check("too long: says so, sends nothing", async () => {
    await reset(page);
    await clicks(page, "#long", 3);
    const icon = await until("icon", () => inspect(page, "icon"));
    await page.mouse.click(icon.x, icon.y);
    await popupWith(page, "shorter text");
    assert.equal((await ai()).calls.length, 0);
  });

  await check("closing the popup cancels the AI request", async () => {
    await reset(page);
    await set({ explainIn: "english" }); // Another cache key.
    await ai({ delay: 3000 });
    await clicks(page, "#word", 2);
    await until("request sent", async () => (await ai()).calls.length === 1);
    await page.keyboard.press("Escape");
    await until("request aborted", async () => (await ai()).aborted === 1);
  });

  await check("rate limit shows an error, and Try again works", async () => {
    await reset(page);
    await ai({ status: 429 });
    await clicks(page, "#word", 2);
    await popupWith(page, "limit is used up");
    assert.equal((await ai({ status: 200 })).calls.length, 1);
    const popup = await inspect(page, "explanation");
    await page.mouse.click(popup.left + 20, popup.bottom - 12);
    await popupWith(page, "Vẫn chạy");
  });

  await check("works inside an iframe", async () => {
    await reset(page);
    await page.$eval("#frame", (node) => node.scrollIntoView({ block: "center" }));
    const outer = await box(page, "#frame");
    const inner = await (await (await page.$("#frame")).contentFrame()).$eval("#word", (node) => {
      const { left, top, width, height } = node.getBoundingClientRect();
      return { x: left + width / 2, y: top + height / 2 };
    });
    await page.mouse.click(outer.left + 2 + inner.x, outer.top + 2 + inner.y, { count: 2 });
    await popupWith(page, "Vẫn chạy");
    await page.mouse.click(outer.left + 500, outer.top + 380);
    await page.evaluate(() => scrollTo(0, 0));
  });

  await check("settings apply to open tabs: off, icon, and turned-off sites", async () => {
    await reset(page);
    await set({ doubleClick: "icon" });
    await clicks(page, "#word", 2);
    await until("icon", () => inspect(page, "icon"));
    await set({ doubleClick: "explain", disabledHosts: ["127.0.0.1"] });
    assert.equal(await inspect(page, "icon"), null);
    await clicks(page, "#word", 2);
    await sleep(400);
    assert.equal(await inspect(page, "popup"), null);
    await until("site listed", () => options.$eval("#sites", (n) => n.textContent.includes("127.0.0.1")));
    await set({ disabledHosts: [] });
    await clicks(page, "#word", 2);
    await popupWith(page, "Vẫn chạy");
  });

  await check("web pages cannot read the keys", async () => {
    const client = await page.createCDPSession();
    const worlds = [];
    client.on("Runtime.executionContextCreated", ({ context }) => worlds.push(context));
    await client.send("Runtime.enable");
    const world = await until("content script world", () => worlds.find((c) => c.origin.startsWith("chrome-extension://") || c.name === "Quick Explain"));
    const { result } = await client.send("Runtime.evaluate", {
      contextId: world.id, awaitPromise: true, returnByValue: true,
      expression: `chrome.storage.local.get().then((v) => JSON.stringify(v), (e) => "denied: " + e.message)`,
    });
    assert.match(result.value, /^denied/);
  });

  await check("opening and closing 50 times leaves nothing behind", async () => {
    await reset(page);
    const count = async () => {
      await page.cdp.send("HeapProfiler.collectGarbage");
      const { metrics } = await page.cdp.send("Performance.getMetrics");
      return metrics.find((m) => m.name === "JSEventListeners").value;
    };
    await page.cdp.send("Performance.enable");
    const round = async () => {
      await clicks(page, "#word", 2);
      await until("popup", () => inspect(page, "popup"));
      await page.keyboard.press("Escape");
      await page.mouse.click(900, 20);
    };
    await round();
    const before = await count();
    for (let i = 0; i < 50; i++) await round();
    const after = await count();
    assert.equal(await page.$$eval("quick-explain", (nodes) => nodes.length), 0);
    assert.ok(after <= before + 5, `listeners grew from ${before} to ${after}`);
  });

  await check("dark theme", async () => {
    await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "dark" }]);
    await clicks(page, "#word", 2);
    await popupWith(page, "Vẫn chạy");
    await page.screenshot({ path: path.join(out, "popup-dark.png") });
  });

  await check("toolbar popup opens without errors", async () => {
    const toolbar = await browser.newPage();
    const errors = [];
    toolbar.on("pageerror", (error) => errors.push(error.message));
    await toolbar.goto(`chrome-extension://${id}/toolbar.html`);
    await until("state", () => toolbar.$eval("#state", (n) => n.textContent));
    assert.deepEqual(errors, []);
    await toolbar.close();
  });
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? `${failed} failed` : "All passed");
process.exitCode = failed ? 1 : 0;
