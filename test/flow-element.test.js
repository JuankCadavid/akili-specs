"use strict";

// Source gate for the <akili-flow> web component (assets/flow/akili-flow-element.mjs).
//
// Node has no DOM, so this file proves PRESENCE and SIZE only: the module fits
// its byte budget, imports nothing but the two sibling modules, names no
// third-party URL or literal color, and carries every attribute, method, event
// and key mapping of the element contract. It cannot prove motion, focus or
// rendering: those run in a real browser (the rendered-evidence gate).

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const FILE = path.join(__dirname, "..", "assets", "flow", "akili-flow-element.mjs");
const src = fs.readFileSync(FILE, "utf8").replace(/\r\n/g, "\n");

test("module is at most 40 KB unminified", () => {
  assert.ok(Buffer.byteLength(src) <= 40 * 1024, `module is ${Buffer.byteLength(src)} bytes`);
});

test("imports only the renderer and the state module", () => {
  const specs = [...src.matchAll(/^\s*import\s*(?:[^;"']*?\bfrom\s*)?["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']/gm)].map((m) => m[1] || m[2]);
  assert.deepEqual(specs.sort(), ["./akili-flow-state.mjs", "./akili-flow.mjs"]);
});

test("names no third-party URL and no literal color", () => {
  const code = src.replace('NS = "http://www.w3.org/2000/svg"', "");
  assert.equal(/https?:\/\//.test(code), false, "a URL is in the module");
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(src), false, "a hex color is in the module: colors come from TOKENS");
});

test("carries every attribute, property, method and event of the element contract", () => {
  for (const a of ["src", "level", "theme", "autoplay", "expanded", "focus-node"]) assert.ok(src.includes(`"${a}"`), `attribute ${a}`);
  for (const m of ["get data()", "set data(", "play()", "pause()", "expand(id)", "collapse(id)", "focusNode(id)"]) assert.ok(src.includes(m), m);
  for (const e of ["select", "expand", "collapse", "level", "motion"]) assert.ok(src.includes(`"akili-flow:${e}"`), `event ${e}`);
  for (const v of ["--akili-flow-bg", "--akili-flow-ink", "--akili-flow-font-mono", "--akili-flow-font-sans", "--akili-flow-speed", "--akili-flow-track-"]) assert.ok(src.includes(v), v);
  assert.ok(src.includes("attachShadow"), "Shadow DOM");
});

test("maps Enter to activate and Shift+Enter to the reducer's step-on key", () => {
  assert.match(src, /e\.shiftKey \? \{ type: "key", key: "Shift\+Enter" \}/);
  assert.match(src, /\{ type: "activate", id: f\.id \}/);
});

test("lists every key, Shift+Enter included, in aria-keyshortcuts and the visible hint", () => {
  const list = src.match(/SHORTCUTS = "([^"]+)"/)[1].split(" ");
  for (const k of ["Tab", "Shift+Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Shift+Enter", "Enter", "Escape", "Plus", "Minus", "0", "Space"]) assert.ok(list.includes(k), `aria-keyshortcuts lacks ${k}`);
  assert.ok(src.includes('"aria-keyshortcuts"'));
  const hint = src.match(/const HINT =([\s\S]*?);\n/)[1];
  for (const k of ["Tab", "Shift+Tab", "↑", "↓", "←", "→", "Shift+Enter", "Enter", "Esc", "+", "−", "0", "Space"]) assert.ok(hint.includes(`<kbd>${k}</kbd>`), `hint lacks ${k}`);
});

test("accessibility DOM and motion guards are present", () => {
  for (const s of ['"role", "button"', "aria-expanded", 'aria-live="polite"', "IntersectionObserver", "visibilitychange", "prefers-reduced-motion"]) assert.ok(src.includes(s), s);
  assert.ok(src.includes("wants"), "the button reflects the reader's intent");
});

test("the button wording comes from the reducer's motionReason, and autoplay is observed", () => {
  assert.match(src, /observedAttributes = \[[^\]]*"autoplay"/);
  assert.ok(src.includes("motionReason(s)"), "button label");
  for (const t of ["Paused while zoomed out", "Paused while a panel is open", "Will play when visible", "Play motion", "Pause motion"]) assert.ok(src.includes(t), t);
});

test("Enter on a station is activate, on a track toggleTrack; the ring is redrawn after a refocus", () => {
  assert.match(src, /f\.kind === "node" \? \{ type: "activate", id: f\.id \} : \{ type: "toggleTrack", id: f\.id \}/);
  assert.match(src, /#refocus\(\) \{[^}]*?this\.#ring\(\);/);
});

test("switching panels cross-fades (the outgoing panel is kept and faded alongside the incoming one); closing fades first; Shift+Tab enters on the last track; Tab leaving keeps the roving tabindex", () => {
  assert.match(src, /else go\(panel && !this\.#mqR\.matches \? panel : null\)/, "a switch rebuilds at once with the outgoing panel");
  assert.match(src, /\.finished\.then\(\(\) => go\(\), \(\) => go\(\)\)/, "only a close waits for its fade-out");
  assert.equal((src.match(/animate\(\[\{ opacity: [01] \}, \{ opacity: [01] \}\], \{ duration: MS, easing: EASE/g) || []).length, 3, "fade-in, fade-out on close, fade-out on switch share MS and EASE");
  assert.match(src, /!this\.#s\.focus && !this\.#root\.contains\(e\.relatedTarget\) && e\.composedPath\(\)\[0\] !== this\.#btn\) \{[\s\S]*?key: "Shift\+Tab"/, "entry from outside after Shift+Tab goes through the reducer, but never when it landed on the pause button");
  assert.match(src, /if \(!s\.leave\) for \(const p of svg\.querySelectorAll\("\[data-proxy\]"\)\)/, "no tabindex reset while Tab is leaving (WebKit)");
});

test("backward entry stops on the pause button first: the focusin redirect to the last track skips a button target (owner decision 2026-12-07)", () => {
  const m = src.match(/#focusin\(e\) \{[\s\S]*?\n  \}/)[0];
  const guard = m.match(/if \(([^\n]*)\) \{\n\s*this\.#send\(\{ type: "key", key: "Shift\+Tab" \}\)/);
  assert.ok(guard, "the entry redirect exists");
  assert.match(guard[1], /!== this\.#btn/, "the redirect must not fire when the entry landed on the motion button");
});

test("Shift+Tab from the pause button lands on the last track (the button sits below the tracks)", () => {
  assert.match(src, /e\.key === "Tab" && e\.shiftKey && e\.composedPath\(\)\[0\]\.localName === "button"[\s\S]*?type: "blur"[\s\S]*?key: "Shift\+Tab"/);
});
