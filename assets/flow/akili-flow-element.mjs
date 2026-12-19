// <akili-flow>: the interactive AKILI flow diagram as a web component.
//
// A thin shell (no third-party runtime). Every decision comes from the pure
// reducer in akili-flow-state.mjs (focus, rotation, zoom, expand, motion
// intent); the drawing comes from render() in akili-flow.mjs. This file turns
// DOM events into reducer actions, applies what highlighted() and events()
// return, and runs the motion (Web Animations) and the accessibility DOM.
//
// Attributes: src, level, theme (light|dark|auto), autoplay, expanded,
// focus-node. Property: data. Methods: play(), pause(), expand(id),
// collapse(id), focusNode(id). Events: akili-flow:select, :expand, :collapse,
// :level, :motion. Colors and fonts are CSS custom properties: --akili-flow-bg,
// -ink, -dots, -bug, -dim, -speed, -font-mono, -font-sans and -track-<id>.

import { render, validate, TOKENS } from "./akili-flow.mjs";
import { initialState, reduce, highlighted, events, motionReason, ZOOM_L0_BELOW } from "./akili-flow-state.mjs";

// The button says why motion is not running (the reducer decides; this is wording).
const MOTION_LABEL = {
  reduced: "Motion off (reduced motion)", paused: "Play motion", "zoomed-out": "Paused while zoomed out",
  panel: "Paused while a panel is open", hidden: "Will play when visible",
};
const MOTION_SAY = {
  reduced: "Motion is off: reduced motion is set", paused: "Motion paused", "zoomed-out": "Motion paused while zoomed out",
  panel: "Motion paused while a panel is open", hidden: "Motion will play when the diagram is visible",
};

const NS = "http://www.w3.org/2000/svg";
const MS = 220; // panel fade, ms (design 8.3 transition)
const EASE = "cubic-bezier(0.2,0,0,1)";
const RELAY = 90; // ms between loop edges
const SPEED = 48; // px/s when --akili-flow-speed is unset
// Every key the component answers, for aria-keyshortcuts (ARIA key names).
const SHORTCUTS = "Tab Shift+Tab ArrowUp ArrowDown ArrowLeft ArrowRight Shift+Enter Enter Escape Plus Minus 0 Space";
const DETAIL = {
  "akili-flow:select": (e) => ({ nodeId: e.id }),
  "akili-flow:expand": (e) => ({ groupId: e.id }),
  "akili-flow:collapse": (e) => ({ groupId: e.id }),
  "akili-flow:level": (e) => ({ level: e.level }),
  "akili-flow:motion": (e) => ({ playing: e.playing }),
};
const HINT =
  "<kbd>Tab</kbd> <kbd>Shift+Tab</kbd> tracks · <kbd>↑</kbd> <kbd>↓</kbd> stations in a track · <kbd>←</kbd> <kbd>→</kbd> follow routes, in place · " +
  "<kbd>Shift+Enter</kbd> step on to the station · <kbd>Enter</kbd> open · <kbd>Esc</kbd> close · " +
  "<kbd>+</kbd> <kbd>−</kbd> <kbd>0</kbd> zoom · <kbd>Space</kbd> motion";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const svgEl = (tag, attrs) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
};
function bbox(els) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const el of els) {
    try {
      const b = el.getBBox();
      x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height);
    } catch { /* not rendered */ }
  }
  return x0 < x1 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

// One scheme: every token as a private variable that an --akili-flow-* custom
// property can override. The SVG is drawn once with the light hex values and
// the attribute rules below re-point them, so a theme switch re-renders nothing.
const scheme = (t) =>
  `--_bg:var(--akili-flow-bg,${t.ground});--_ink:var(--akili-flow-ink,${t.ink});--_dots:var(--akili-flow-dots,${t.dots});` +
  `--_bug:var(--akili-flow-bug,${t.bug});--_dim:var(--akili-flow-dim,${t.dim});` +
  Object.entries(t.track).map(([k, v]) => `--_track-${k}:var(--akili-flow-track-${k},${v});`).join("");
// Foundation's token equals ink in both themes, so ink comes last and wins:
// --akili-flow-track-foundation has no effect on the drawing (documented limit).
const recolor = [...Object.keys(TOKENS.light.track).map((k) => [TOKENS.light.track[k], "track-" + k]),
  [TOKENS.light.ground, "bg"], [TOKENS.light.dots, "dots"], [TOKENS.light.bug, "bug"], [TOKENS.light.ink, "ink"]]
  .map(([hex, v]) => `[fill="${hex}"]{fill:var(--_${v})}[stroke="${hex}"]{stroke:var(--_${v})}`).join("");

const CSS = `
:host{display:block;contain:content}
.root{position:relative;${scheme(TOKENS.light)}--_mono:var(--akili-flow-font-mono,'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);
--_sans:var(--akili-flow-font-sans,system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif);
background:var(--_bg);color:var(--_ink);font:13px/1.45 var(--_sans);border-radius:8px}
.root.dark{${scheme(TOKENS.dark)}}
.stage{overflow:auto}
.stage svg{display:block;width:100%;min-width:900px;height:auto;max-width:none}/* 900 px keeps text at the static figure's floor; a narrower host scrolls the stage */
text{font-family:var(--_sans)}text[font-family^="'JetBrains"]{font-family:var(--_mono)}
${recolor}
[data-node]{cursor:pointer;outline:none}[data-proxy]{outline:none}
.dim{opacity:var(--_dim)}
.ring rect{fill:none;pointer-events:none}.ring .g{stroke:var(--_bg);stroke-width:6}.ring .i{stroke:var(--_ink);stroke-width:2}
.flow,.pulse{fill:none;stroke-linecap:round;pointer-events:none}
.flow{stroke:var(--_ink);stroke-width:3;opacity:.55}.pulse{stroke:var(--_bug);stroke-width:6;opacity:.75}
.bar{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;padding:8px 16px 12px}
.hint{margin:0;flex:1 1 24em;font-size:12px}
kbd{font:11px var(--_mono);border:1px solid var(--_dots);border-radius:3px;padding:0 4px;white-space:nowrap}
button{font:inherit;color:var(--_ink);background:var(--_bg);border:1px solid var(--_ink);border-radius:4px;padding:4px 12px;min-height:32px;cursor:pointer}
button:focus-visible{outline:2px solid var(--_ink);outline-offset:2px}
button:disabled{border-color:var(--_dots);cursor:default}
.err{padding:16px;margin:0}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;margin:0;padding:0}
`;

class AkiliFlow extends HTMLElement {
  static observedAttributes = ["src", "level", "theme", "autoplay", "expanded", "focus-node"];
  #s = null; #data = null; #root; #stage; #btn; #live; #outline;
  #key = ""; #src = ""; #tok = 0; #layer = null; #quiet = false;
  #inView = true; #tabVisible = true;
  #mqR = matchMedia("(prefers-reduced-motion: reduce)");
  #mqD = matchMedia("(prefers-color-scheme: dark)");
  #io = null;
  // Which way the last Tab went, so a focus that enters from outside lands on the first
  // track (Tab); Shift+Tab lands on the motion button first, then the last track (owner decision
  // 2026-12-07; WebKit skips buttons, so there it lands on the last track).
  #back = false;
  #onK = (e) => { this.#back = e.key === "Tab" && e.shiftKey; };
  #onP = () => { this.#back = false; };
  #onU = () => { this.#back = false; }; // the focus move of a Tab happens before its keyup, so nothing lingers
  #onR = () => this.#send({ type: "reducedMotion", value: this.#mqR.matches });
  #onD = () => this.#theme();
  #onV = () => { this.#tabVisible = !document.hidden; this.#vis(); };

  constructor() {
    super();
    const r = this.attachShadow({ mode: "open" });
    r.innerHTML = `<style>${CSS}</style><div class="root"><div class="stage" part="stage"></div>` +
      `<div class="bar"><button type="button" class="motion"></button><p class="hint">${HINT}</p></div>` +
      `<div class="sr" role="status" aria-live="polite"></div><ul class="sr" aria-label="AKILI flow outline"></ul></div>`;
    this.#root = r;
    this.#stage = r.querySelector(".stage");
    this.#btn = r.querySelector("button");
    this.#live = r.querySelector("[aria-live]");
    this.#outline = r.querySelector("ul");
    this.#btn.addEventListener("click", () => this.#send({ type: this.#s?.wants ? "pause" : "play" }));
    r.addEventListener("keydown", (e) => this.#keydown(e));
    r.addEventListener("focusin", (e) => this.#focusin(e));
    r.addEventListener("focusout", (e) => {
      if (!this.#quiet && !r.contains(e.relatedTarget)) this.#send({ type: "blur" });
    });
    this.#stage.addEventListener("click", (e) => this.#click(e));
    this.#stage.addEventListener("pointerover", (e) => {
      const id = e.target.closest?.("[data-node]")?.dataset.node ?? null;
      if (this.#s && id !== this.#s.hover) this.#send({ type: "hover", id });
    });
    this.#stage.addEventListener("pointerleave", () => this.#s && this.#s.hover && this.#send({ type: "hover", id: null }));
    this.#stage.addEventListener("wheel", (e) => {
      if (!this.#s || !e.ctrlKey) return; // plain wheel scrolls the page; a pinch arrives as ctrl+wheel
      e.preventDefault();
      this.#send({ type: "key", key: e.deltaY < 0 ? "+" : "-" });
    }, { passive: false });
  }

  connectedCallback() {
    this.#mqR.addEventListener("change", this.#onR);
    this.#mqD.addEventListener("change", this.#onD);
    document.addEventListener("visibilitychange", this.#onV);
    window.addEventListener("keydown", this.#onK, true);
    window.addEventListener("pointerdown", this.#onP, true);
    window.addEventListener("keyup", this.#onU, true);
    this.#tabVisible = !document.hidden;
    if (typeof IntersectionObserver === "function") {
      this.#io = new IntersectionObserver((en) => { this.#inView = en[en.length - 1].isIntersecting; this.#vis(); });
      this.#io.observe(this);
    }
    this.#theme();
    if (!this.#data && this.hasAttribute("src")) this.#load();
  }

  disconnectedCallback() {
    this.#mqR.removeEventListener("change", this.#onR);
    this.#mqD.removeEventListener("change", this.#onD);
    document.removeEventListener("visibilitychange", this.#onV);
    window.removeEventListener("keydown", this.#onK, true);
    window.removeEventListener("pointerdown", this.#onP, true);
    window.removeEventListener("keyup", this.#onU, true);
    this.#io?.disconnect();
    this.#stopMotion();
  }

  attributeChangedCallback(name, _old, val) {
    if (name === "theme") return this.#theme();
    if (name === "src") return this.isConnected && this.#load();
    if (!this.#s) return;
    if (name === "autoplay") this.#send({ type: val === null ? "pause" : "play" });
    else if (name === "level") this.#send({ type: "zoom", scale: val === "0" ? ZOOM_L0_BELOW / 2 : 1 });
    else if (name === "expanded") val ? this.expand(val) : this.collapse();
    else if (name === "focus-node" && val) this.focusNode(val);
  }

  get data() { return this.#data; }
  set data(d) { this.#init(d); }

  play() { this.#send({ type: "play" }); }
  pause() { this.#send({ type: "pause" }); }
  expand(id) {
    if (this.#s?.level === 0) this.#send({ type: "zoom", scale: 1 });
    this.#send({ type: "activate", id });
  }
  collapse(id) {
    if (this.#s && (!id || id === this.#s.expanded)) this.#send({ type: "escape" });
  }
  focusNode(id) {
    if (this.#s?.level === 0) this.#send({ type: "zoom", scale: 1 });
    this.#send({ type: "focus", id });
    this.#refocus();
  }

  // ------------------------------------------------------------------ setup

  async #load() {
    const src = this.getAttribute("src");
    if (!src || src === this.#src) return; // an upgrade fires attributeChanged and connected both
    this.#src = src;
    try {
      this.#init(await (await fetch(src)).json());
    } catch (err) {
      this.#stage.innerHTML = `<p class="err">The flow diagram could not be loaded: ${esc(err.message)}</p>`;
    }
  }

  #init(data) {
    const errors = validate(data);
    if (errors.length) {
      this.#stage.innerHTML = `<p class="err">The flow data is not valid: ${esc(errors[0])}</p>`;
      return;
    }
    this.#data = data;
    this.#key = "";
    this.#s = initialState(data, {
      autoplay: this.hasAttribute("autoplay"), reducedMotion: this.#mqR.matches,
      inView: this.#inView, tabVisible: this.#tabVisible, level: this.getAttribute("level") === "0" ? 0 : 1,
    });
    this.#outline.innerHTML = this.#mirror();
    this.#paint(null);
    const ex = this.getAttribute("expanded"), fn = this.getAttribute("focus-node");
    if (ex) this.expand(ex);
    if (fn) this.focusNode(fn);
  }

  #theme() {
    const t = this.getAttribute("theme");
    this.#root.querySelector(".root").classList.toggle("dark", t === "dark" || (t !== "light" && this.#mqD.matches));
  }

  // The visually hidden mirror: tracks, then their stations, then each one's routes.
  #mirror() {
    const d = this.#data;
    const name = (id) => (String(id).startsWith("track:") ? d.tracks.find((t) => t.id === id.slice(6))?.label + " track" : d.nodes.find((n) => n.id === id)?.label) || id;
    const route = (e, dir, other) => `<li>${dir} ${esc(name(other))} (${esc(e.type)}${e.label ? ": " + esc(e.label) : ""})</li>`;
    return d.tracks.slice().sort((a, b) => a.order - b.order).map((t) =>
      `<li>${esc(t.label)}<ul>` + d.nodes.filter((n) => n.track === t.id).map((n) =>
        `<li>${esc(n.label)}${n.sublabel ? ": " + esc(n.sublabel) : ""}<ul>` +
        d.edges.filter((e) => e.from === n.id).map((e) => route(e, "to", e.to)).join("") +
        d.edges.filter((e) => e.to === n.id).map((e) => route(e, "from", e.from)).join("") + "</ul></li>").join("") + "</ul></li>").join("");
  }

  // ---------------------------------------------------------------- dispatch

  #send(action) {
    const prev = this.#s;
    if (!prev) return null;
    const next = (this.#s = reduce(prev, action));
    const evs = events(prev, next);
    for (const ev of evs) {
      const name = "akili-flow:" + ev.type; // "leave" is internal and has no event
      if (DETAIL[name]) this.dispatchEvent(new CustomEvent(name, { detail: DETAIL[name](ev), bubbles: true, composed: true }));
    }
    this.#announce(prev, next);
    this.#paint(prev);
    return next;
  }

  #announce(prev, next) {
    const label = (id) => this.#data.nodes.find((n) => n.id === id)?.label;
    const say = [];
    if (prev.expanded && prev.expanded !== next.expanded) say.push(`${label(prev.expanded)} collapsed`);
    if (next.expanded && prev.expanded !== next.expanded) {
      const n = this.#data.nodes.find((x) => x.id === next.expanded);
      say.push(`${n.label} expanded, ${(n.details || []).length} items`);
    }
    // The intent changed, or the zoom paused or resumed motion; panel and tab changes stay quiet.
    const was = motionReason(prev), now = motionReason(next);
    if (prev.wants !== next.wants || prev.reducedMotion !== next.reducedMotion || (was !== now && (was === "zoomed-out" || now === "zoomed-out"))) {
      say.push(MOTION_SAY[now] || "Motion playing");
    }
    if (say.length) this.#live.textContent = say.join(". ");
  }

  #vis() { this.#send({ type: "visibility", inView: this.#inView, tabVisible: this.#tabVisible }); }

  // ------------------------------------------------------------------ input

  #keydown(e) {
    if (this.#s && e.key === "Tab" && e.shiftKey && e.composedPath()[0].localName === "button") {
      // The pause button sits below the tracks: Shift+Tab from it walks them backward from the last.
      this.#send({ type: "blur" });
      this.#send({ type: "key", key: "Shift+Tab" });
      e.preventDefault();
      return this.#refocus();
    }
    if (!this.#s || e.altKey || e.ctrlKey || e.metaKey || e.composedPath()[0].localName === "button") return;
    const f = this.#s.focus, k = e.key;
    let a = null;
    if (k === "Enter") {
      // Enter opens the focused station (a rotated target included); on a track
      // it toggles the track view. Shift+Enter is the reducer's step-on key and never expands.
      a = e.shiftKey ? { type: "key", key: "Shift+Enter" } : !f ? null : f.kind === "node" ? { type: "activate", id: f.id } : { type: "toggleTrack", id: f.id };
    } else if (k === "Escape") a = { type: "escape" };
    else if (k === "Tab") a = { type: "key", key: e.shiftKey ? "Shift+Tab" : "Tab" };
    else if (k === " ") a = { type: "key", key: " " };
    else if (k === "+" || k === "=") a = { type: "key", key: "+" };
    else if (k === "-" || k === "_") a = { type: "key", key: "-" };
    else if (k === "0") a = { type: "key", key: "0" };
    else if (k.startsWith("Arrow")) a = { type: "key", key: k };
    if (!a) return;
    const wasOpen = !!this.#s.expanded;
    const next = this.#send(a);
    if (k === "Escape" && !wasOpen) return;
    if (k === "Tab" && next.leave) return; // past either end: let the browser move on
    e.preventDefault();
    this.#refocus();
  }

  #focusin(e) {
    const back = this.#back;
    this.#back = false; // consumed by the first focus move
    // Entering backward lands on the pause button first (Chromium: it is the last tab stop), so the
    // redirect is for the browsers that skip buttons (WebKit): there the entry goes straight to the last track.
    if (this.#s && back && !this.#s.focus && !this.#root.contains(e.relatedTarget) && e.composedPath()[0] !== this.#btn) {
      this.#send({ type: "key", key: "Shift+Tab" }); // entering backward past the button: the reducer lands on the last track
      return this.#refocus();
    }
    const el = e.target.closest?.("[data-node],[data-proxy]");
    if (!el || !this.#s) return;
    const kind = el.dataset.node ? "node" : "track", id = el.dataset.node || el.dataset.proxy, f = this.#s.focus;
    if (!f || f.kind !== kind || f.id !== id) this.#send({ type: "focus", id });
  }

  #click(e) {
    const s = this.#s, node = e.target.closest("[data-node]");
    if (!s) return;
    if (node) {
      const id = node.dataset.node;
      this.#send({ type: "focus", id });
      node.focus({ preventScroll: true });
      this.#send(s.expanded === id ? { type: "escape" } : { type: "activate", id });
    } else if (s.level === 0) {
      const t = e.target.closest("[data-track],[data-track-text]");
      if (t) this.#send({ type: "toggleTrack", id: t.dataset.track || t.dataset.trackText });
    } else if (s.expanded && !e.target.closest("[data-panel]")) this.#send({ type: "escape" });
  }

  // ---------------------------------------------------------------- drawing

  get #svg() { return this.#stage.querySelector("svg"); }

  #focusEl() {
    const f = this.#s.focus;
    return f ? this.#stage.querySelector(f.kind === "node" ? `[data-node="${f.id}"]` : `[data-proxy="${f.id}"]`) : null;
  }

  #refocus() {
    const el = this.#s.focus && this.#focusEl();
    if (el && this.#root.activeElement !== el) el.focus();
    this.#ring(); // the ring needs :focus-visible, which holds only once the element has focus
  }

  #ring() {
    const svg = this.#svg, s = this.#s;
    if (!svg) return;
    svg.querySelector(".ring")?.remove();
    const el = s.focus && this.#focusEl(), b = el && el.matches(":focus-visible") && bbox([el]);
    if (!b) return;
    const ring = svgEl("g", { class: "ring" });
    for (const c of ["g", "i"]) ring.appendChild(svgEl("rect", { class: c, x: b.x - 6, y: b.y - 6, width: b.w + 12, height: b.h + 12, rx: 8 }));
    svg.appendChild(ring);
  }

  #paint(prev) {
    const s = this.#s, key = (s.expanded ? 2 : s.level) + "|" + (s.expanded || "");
    if (key === this.#key) return this.#decorate();
    this.#key = key;
    const tok = ++this.#tok;
    const panel = prev && prev.expanded && this.#stage.querySelector("[data-panel]");
    const go = (outgoing) => {
      if (tok !== this.#tok) return;
      const had = !!this.#root.activeElement;
      const old = outgoing && outgoing.cloneNode(true);
      this.#rebuild();
      if (old && s.expanded) { // switching panels: the old one fades out over the new one
        old.setAttribute("aria-hidden", "true");
        old.setAttribute("pointer-events", "none");
        this.#svg.appendChild(old);
        old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MS, easing: EASE, fill: "forwards" }).finished.then(() => old.remove(), () => old.remove());
      }
      this.#decorate();
      if (had) this.#refocus();
      const p = this.#stage.querySelector("[data-panel]");
      if (p && !this.#mqR.matches) p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MS, easing: EASE });
      // The panel lies in its band below the map; bring it into view (nearest edge, instant under reduced motion).
      p?.querySelector("[data-panel-box]")?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: this.#mqR.matches ? "instant" : "smooth" });
    };
    // Closing: the panel fades out first, then the band goes. Switching: the outgoing panel is
    // kept under the incoming one and both fade over the same 220 ms (a cross-fade, no empty band).
    if (panel && !this.#mqR.matches && !s.expanded) panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MS, easing: EASE, fill: "forwards" }).finished.then(() => go(), () => go());
    else go(panel && !this.#mqR.matches ? panel : null);
  }

  #rebuild() {
    const s = this.#s, d = this.#data, lvl = s.expanded ? 2 : s.level;
    this.#stopMotion(); // cancel the WAAPI animations before their targets are replaced
    this.#quiet = true;
    this.#stage.innerHTML = render(d, { level: lvl, expanded: s.expanded || undefined, theme: "light", motion: "none" });
    this.#quiet = false;
    this.#layer = null;
    const svg = this.#svg;
    svg.removeAttribute("width");
    svg.removeAttribute("height");
    svg.setAttribute("role", "group"); // role=img would hide the stations from assistive tech
    for (const g of svg.querySelectorAll("[data-node]")) {
      const n = d.nodes.find((x) => x.id === g.dataset.node);
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", n.label + (n.sublabel ? ": " + n.sublabel : ""));
      g.setAttribute("aria-keyshortcuts", SHORTCUTS);
    }
    for (const t of d.tracks.slice().sort((a, b) => a.order - b.order)) {
      const b = bbox(lvl === 0 ? svg.querySelectorAll(`[data-frame="${t.id}"]`) : [...svg.querySelectorAll("[data-node]")].filter((g) => g.dataset.track === t.id));
      if (!b) continue;
      svg.appendChild(svgEl("rect", { "data-proxy": t.id, role: "group", "aria-label": t.label + " track", "aria-keyshortcuts": SHORTCUTS, x: b.x, y: b.y, width: b.w, height: b.h, fill: "none", "pointer-events": "none" }));
    }
  }

  // Everything that changes without a re-render: roving tabindex, aria state,
  // the FR-7 highlight, the focus ring, zoom, the motion button and the motion.
  #decorate() {
    const s = this.#s, svg = this.#svg;
    if (!svg) return;
    const cur = s.focus && s.focus.kind + ":" + s.focus.id, first = this.#data.tracks.slice().sort((a, b) => a.order - b.order)[0].id;
    // While Tab is leaving, the roving tabindex stays put: WebKit starts its default Tab
    // move from the focused element's slot, and a reset to the first track would send it back there.
    for (const g of svg.querySelectorAll("[data-node]")) {
      if (!s.leave) g.setAttribute("tabindex", cur === "node:" + g.dataset.node ? 0 : -1);
      g.setAttribute("aria-expanded", s.expanded === g.dataset.node);
    }
    if (!s.leave) for (const p of svg.querySelectorAll("[data-proxy]")) {
      p.setAttribute("tabindex", cur === "track:" + p.dataset.proxy || (!cur && p.dataset.proxy === first) ? 0 : -1);
    }
    const h = highlighted(s), on = !s.expanded && h.nodes.size > 0; // the open panel dims through render()
    const lit = (el, id, set) => el.classList.toggle("dim", on && !set.has(id));
    svg.querySelectorAll("[data-node]").forEach((el) => lit(el, el.dataset.node, h.nodes));
    svg.querySelectorAll("[data-edge],[data-for],[data-edge-label],[data-flow]").forEach((el) => lit(el, el.dataset.edge || el.dataset.for || el.dataset.edgeLabel || el.dataset.flow, h.edges));
    svg.style.width = s.scale > 1 ? s.scale * 100 + "%" : "";
    this.#ring();
    // The button shows the reader's intent (wants) and, when motion waits, why.
    this.#btn.disabled = s.reducedMotion;
    this.#btn.textContent = MOTION_LABEL[motionReason(s)] || "Pause motion";
    this.#motion();
  }

  // ----------------------------------------------------------------- motion

  #stopMotion() {
    if (!this.#layer) return;
    this.#layer.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    this.#layer.remove();
    this.#layer = null;
  }

  // A dash travels each edge at --akili-flow-speed (duration = length / speed);
  // the loop's edges start 90 ms apart as a relay; Bug Track edges pulse one at
  // a time. Runs only at level 1 while the reducer says playing.
  #motion() {
    const s = this.#s, svg = this.#svg;
    if (!(s.playing && svg)) return this.#stopMotion(); // the reducer already pauses at level 0 and with a panel open
    if (this.#layer) return;
    const speed = parseFloat(getComputedStyle(this).getPropertyValue("--akili-flow-speed")) || SPEED;
    const g = (this.#layer = svgEl("g", { "data-motion": "" }));
    const track = (id) => this.#data.nodes.find((n) => n.id === id)?.track;
    const relay = this.#data.edges.filter((e) => e.type === "sequence" && track(e.from) === "loop" && track(e.to) === "loop").map((e) => e.id);
    const bugs = [];
    for (const p of svg.querySelectorAll("path[data-edge]")) {
      const id = p.dataset.edge, len = p.getTotalLength(), bug = p.dataset.type === "bug", dash = bug ? 28 : 14;
      if (!len) continue;
      const o = svgEl("path", { class: bug ? "pulse" : "flow", d: p.getAttribute("d"), "data-flow": id, "stroke-dasharray": `${dash} ${Math.ceil(len) + dash}`, "stroke-dashoffset": dash });
      g.appendChild(o);
      const frames = [{ strokeDashoffset: dash }, { strokeDashoffset: -len }], duration = ((len + dash) / speed) * 1000;
      if (bug) bugs.push({ o, frames, duration });
      else o.animate(frames, { duration, iterations: Infinity, delay: Math.max(0, relay.indexOf(id)) * RELAY });
    }
    svg.insertBefore(g, svg.querySelector("[data-node]"));
    const pulse = (i) => {
      if (this.#layer !== g || !bugs.length) return;
      const { o, frames, duration } = bugs[i % bugs.length];
      o.animate(frames, { duration, endDelay: 900 }).onfinish = () => pulse(i + 1);
    };
    pulse(0);
  }
}

if (!customElements.get("akili-flow")) customElements.define("akili-flow", AkiliFlow);
export { AkiliFlow };
