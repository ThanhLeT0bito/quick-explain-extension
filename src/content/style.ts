export const STYLE = `
:host { all: initial; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
.icon, .popup {
  --bg: #fff; --fg: #1d2330; --soft: #5d6678; --line: #e3e6ec; --accent: #2f5fd0; --bad: #b3261e; --good: #1f7a42;
  position: fixed; z-index: 2147483647; color: var(--fg); background: var(--bg);
  border: 1px solid var(--line); box-shadow: 0 6px 24px rgb(10 20 50 / .2);
  font: 13px/1.45 system-ui, "Segoe UI", sans-serif; text-align: left;
}
.icon { width: 30px; height: 30px; padding: 0; border-radius: 9px; cursor: pointer; display: grid; place-items: center; color: var(--accent); }
.icon:hover { background: var(--accent); color: var(--bg); }
.popup { --width: clamp(300px, var(--selected, 0px), 720px); width: max-content; min-width: min(var(--selected, 0px), 720px, calc(100vw - 16px)); max-width: min(var(--width), calc(100vw - 16px)); max-height: min(400px, calc(100vh - 16px)); overflow-y: auto; scrollbar-width: thin; border-radius: 10px; padding: 6px 6px 8px 10px; overflow-wrap: anywhere; }
header { display: flex; align-items: center; }
.title { flex: 1; min-width: 0; margin-right: 8px; }
.row { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 2px 4px; }
.word { font-weight: 650; font-size: 14px; }
.quote { font-size: 12px; color: var(--soft); display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
.soft { color: var(--soft); font-size: 12px; }
.word + .soft { margin-left: 6px; }
.translation { flex: 1 1 auto; max-width: 100%; font-size: 14px; font-weight: 550; }
.translation p { margin: 2px 0 0; font-size: 12px; font-weight: 400; }
.formatted { font-size: 13px; font-weight: 400; }
.line { display: flex; gap: 6px; }
.line + .line { margin-top: 3px; }
.line > div { min-width: 0; }
.marker { flex: none; color: var(--soft); }
.heading, strong { font-weight: 650; }
.heading { font-size: 14px; }
code { font: 12px/1.4 ui-monospace, Consolas, monospace; padding: 0 4px; border-radius: 4px; background: color-mix(in srgb, var(--soft) 20%, transparent); }
.explanation:not(:empty) { margin: 6px 4px 0 0; padding-top: 6px; border-top: 1px solid var(--line); }
p { margin: 0 0 4px; }
p:last-child { margin-bottom: 0; }
ul { margin: 0 0 4px; padding-left: 18px; }
.example { font-style: italic; }
.error { color: var(--bad); }
.square.good { color: var(--good); }
.square.error { color: var(--bad); }
button { font: inherit; color: var(--accent); background: none; border: 0; border-radius: 6px; padding: 2px 6px; cursor: pointer; }
button:hover { background: color-mix(in srgb, var(--accent) 12%, transparent); }
button:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.square { width: 24px; height: 24px; padding: 0; display: grid; place-items: center; flex: none; }
.main { background: var(--accent); color: var(--bg); padding: 1px 9px; font-size: 12px; }
.main:hover { background: var(--accent); filter: brightness(1.1); }
svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
@media (prefers-color-scheme: dark) {
  .icon, .popup { --bg: #20242e; --fg: #eceff5; --soft: #a4adbd; --line: #39404e; --accent: #8fb0ff; --bad: #ffb4ab; --good: #8fd6a5; }
}
`;
