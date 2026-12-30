export const STYLE = `
:host { all: initial; }
* { box-sizing: border-box; }
.icon, .popup {
  --bg: #fff; --fg: #1d2330; --soft: #5d6678; --line: #e3e6ec; --accent: #2f5fd0; --bad: #b3261e;
  position: fixed; z-index: 2147483647; color: var(--fg); background: var(--bg);
  border: 1px solid var(--line); box-shadow: 0 6px 24px rgb(10 20 50 / .2);
  font: 14px/1.5 system-ui, "Segoe UI", sans-serif; text-align: left;
}
.icon { width: 30px; height: 30px; padding: 0; border-radius: 9px; cursor: pointer; display: grid; place-items: center; color: var(--accent); }
.icon:hover { background: var(--accent); color: var(--bg); }
.popup { width: min(340px, calc(100vw - 16px)); max-height: min(420px, calc(100vh - 16px)); overflow-y: auto; border-radius: 12px; padding: 12px 14px; overflow-wrap: anywhere; }
header { display: flex; gap: 8px; align-items: flex-start; }
.title { flex: 1; min-width: 0; }
.word { font-weight: 650; font-size: 16px; }
.quote { color: var(--soft); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.soft { color: var(--soft); font-size: 13px; }
.word + .soft { margin-left: 6px; }
.translation { margin-top: 6px; font-size: 15px; font-weight: 550; }
.tag { margin-left: 6px; font-size: 11px; font-weight: 400; color: var(--soft); }
.explanation:not(:empty) { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--line); }
p { margin: 0 0 6px; }
ul { margin: 0 0 6px; padding-left: 18px; }
.example { font-style: italic; }
.error { color: var(--bad); }
button { font: inherit; color: var(--accent); background: none; border: 0; border-radius: 6px; padding: 2px 6px; cursor: pointer; }
button:hover { background: color-mix(in srgb, var(--accent) 12%, transparent); }
button:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.square { width: 28px; height: 28px; padding: 0; display: grid; place-items: center; flex: none; }
.main { background: var(--accent); color: var(--bg); padding: 4px 12px; }
.main:hover { background: var(--accent); filter: brightness(1.1); }
footer { display: flex; justify-content: flex-end; gap: 4px; margin-top: 8px; font-size: 13px; }
svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
@media (prefers-color-scheme: dark) {
  .icon, .popup { --bg: #20242e; --fg: #eceff5; --soft: #a4adbd; --line: #39404e; --accent: #8fb0ff; --bad: #ffb4ab; }
}
`;
