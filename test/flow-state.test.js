"use strict";

// Interaction-state gate for the AKILI flow component (assets/flow/akili-flow-state.mjs).
//
// The reducer is pure: state and action in, state out, no DOM and no timers.
// The table below runs every action type from four starting states (L1-idle,
// focused, expanded, reduced-motion) and checks the fields it must change and
// the events it must emit. Expected values are written out here from the FR-7
// rules and read off the data file, never recomputed with the reducer's code.
// Node built-ins only; the ES module is loaded with a dynamic import.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");

const ROOT = path.join(__dirname, "..");
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/flow/akili-flow.json"), "utf8"));
const TRACKS = DATA.tracks.slice().sort((a, b) => a.order - b.order).map((t) => t.id);

let S, R;
test.before(async () => {
  S = await import(pathToFileURL(path.join(ROOT, "assets/flow/akili-flow-state.mjs")).href);
  R = await import(pathToFileURL(path.join(ROOT, "assets/flow/akili-flow.mjs")).href);
});

const run = (s, ...actions) => actions.reduce((x, a) => S.reduce(x, a), s);
const key = (k) => ({ type: "key", key: k });
const node = (id) => ({ kind: "node", id });
const track = (id) => ({ kind: "track", id });
const ev = {
  expand: (id) => ({ type: "expand", id }),
  collapse: (id) => ({ type: "collapse", id }),
  level: (level) => ({ type: "level", level }),
  select: (id) => ({ type: "select", id }),
  motion: (playing) => ({ type: "motion", playing }),
};

// The four starting states of the Disqualifier clause.
const FROM = {
  "L1-idle": () => S.initialState(DATA),
  focused: () => run(S.initialState(DATA), { type: "focus", id: "constitution" }),
  expanded: () => run(S.initialState(DATA), { type: "activate", id: "propose" }),
  "reduced-motion": () => S.initialState(DATA, { autoplay: true, reducedMotion: true }),
};

// [state, action, fields that must hold afterwards, events in order]
const ROWS = [];
const add = (from, action, patch, events = []) => ROWS.push([from, action, patch, events]);
const collapsed = (from) => (from === "expanded" ? [ev.collapse("propose")] : []);

for (const from of Object.keys(FROM)) {
  const exp = from === "expanded" ? "propose" : null;
  const foc = from === "focused" ? node("constitution") : null;
  add(from, { type: "hover", id: "audit" }, { hover: "audit", expanded: exp });
  add(from, { type: "hover", id: null }, { hover: null });
  add(from, { type: "blur" }, { focus: null, expanded: exp });
  add(from, { type: "escape" }, { expanded: null, focus: foc }, collapsed(from));
  add(from, { type: "zoom", scale: 0.5 }, { level: 0, expanded: null }, [...collapsed(from), ev.level(0)]);
  add(from, { type: "toggleTrack", id: "loop" }, { level: 0, expanded: null }, [...collapsed(from), ev.level(0)]);
  add(from, key("-"), { scale: 0.8, level: 1, expanded: exp });
  add(from, key("+"), { scale: 1.25, level: 1, expanded: exp });
  add(from, key("0"), { scale: 1, level: 1, expanded: exp });
  add(from, key("Tab"), { focus: track(from === "focused" ? "loop" : "foundation"), expanded: exp });
  add(from, { type: "visibility", inView: false, tabVisible: true }, { playing: false, inView: false });
  add(from, { type: "pause" }, { playing: false });
}
// activate: from every state; moving the panel is one collapse then one expand.
add("L1-idle", { type: "activate", id: "propose" }, { expanded: "propose", level: 1 }, [ev.expand("propose")]);
add("focused", { type: "activate", id: "propose" }, { expanded: "propose", focus: node("constitution") }, [ev.expand("propose")]);
add("expanded", { type: "activate", id: "specify" }, { expanded: "specify" }, [ev.collapse("propose"), ev.expand("specify")]);
add("expanded", { type: "activate", id: "propose" }, { expanded: "propose" });
add("reduced-motion", { type: "activate", id: "propose" }, { expanded: "propose" }, [ev.expand("propose")]);
// focus: a node emits select, a track does not.
for (const from of Object.keys(FROM)) {
  add(from, { type: "focus", id: "specify" }, { focus: node("specify") }, [ev.select("specify")]);
  add(from, { type: "focus", id: "operate" }, { focus: track("operate") });
}
// arrows: forward follows an out-edge, back follows an in-edge, none stays put.
add("focused", key("ArrowRight"), { focus: node("propose") }, [ev.select("propose")]);
add("L1-idle", key("ArrowRight"), { focus: null });
add("expanded", key("ArrowDown"), { focus: null, expanded: "propose" });
add("reduced-motion", key("ArrowUp"), { focus: null });
// motion: play and Space toggle, except while reduced motion is on.
for (const from of ["L1-idle", "focused", "expanded"]) {
  // A press with a panel open is kept as the reader's intent but does not run (auto-pause).
  const runs = from !== "expanded";
  add(from, { type: "play" }, { playing: runs, wants: true }, runs ? [ev.motion(true)] : []);
  add(from, key(" "), { playing: runs, wants: true }, runs ? [ev.motion(true)] : []);
  add(from, { type: "reducedMotion", value: true }, { reducedMotion: true, playing: false });
  add(from, { type: "reducedMotion", value: false }, { reducedMotion: false, playing: false });
}
add("reduced-motion", { type: "play" }, { playing: false, reducedMotion: true });
add("reduced-motion", key(" "), { playing: false });
add("reduced-motion", { type: "reducedMotion", value: true }, { playing: false });
add("reduced-motion", { type: "reducedMotion", value: false }, { playing: true, reducedMotion: false }, [ev.motion(true)]);
add("reduced-motion", { type: "visibility", inView: true, tabVisible: true }, { playing: false });

add("focused", key("ArrowLeft"), { focus: node("audit") }, [ev.select("audit")]);

test("state x action table: every action from L1-idle, focused, expanded, reduced-motion", () => {
  const types = new Set();
  for (const [from, action, patch, events] of ROWS) {
    const prev = FROM[from]();
    const next = S.reduce(prev, action);
    const label = `${from} + ${JSON.stringify(action)}`;
    for (const k of Object.keys(patch)) assert.deepEqual(next[k], patch[k], `${label}: ${k}`);
    assert.deepEqual(S.events(prev, next), events, `${label}: events`);
    types.add(action.type);
  }
  // Every action type of design section 6 is exercised from every starting state.
  for (const t of ["hover", "focus", "blur", "activate", "escape", "key", "zoom", "toggleTrack", "visibility", "reducedMotion", "play", "pause"]) {
    for (const from of Object.keys(FROM)) assert.ok(ROWS.some((r) => r[0] === from && r[1].type === t), `${from} has no ${t} row`);
  }
  assert.equal(types.size, 12);
});

test("an action never mutates its input state", () => {
  const prev = Object.freeze({ ...FROM.expanded() });
  const before = JSON.stringify({ ...prev, data: null });
  for (const [, action] of ROWS) S.reduce(prev, action);
  assert.equal(JSON.stringify({ ...prev, data: null }), before);
});

test("unknown actions and unknown ids change nothing", () => {
  for (const a of [{ type: "nope" }, { type: "hover", id: "ghost" }, { type: "focus", id: "ghost" }, { type: "activate", id: "ghost" },
    { type: "toggleTrack", id: "ghost" }, { type: "zoom", scale: NaN }]) {
    const prev = FROM.focused();
    assert.deepEqual(S.reduce(prev, a), prev, JSON.stringify(a));
  }
});

test("zoom changes the level at the fixed threshold, never to L2", () => {
  assert.equal(S.ZOOM_L0_BELOW, 0.75);
  const at = (scale) => run(S.initialState(DATA), { type: "zoom", scale });
  assert.equal(at(S.ZOOM_L0_BELOW - 0.0001).level, 0);
  assert.equal(at(S.ZOOM_L0_BELOW).level, 1);
  assert.equal(at(S.ZOOM_L0_BELOW + 0.0001).level, 1);
  assert.equal(at(S.ZOOM_MAX * 10).level, 1);
  assert.equal(at(S.ZOOM_MAX * 10).scale, S.ZOOM_MAX);
  assert.equal(at(S.ZOOM_MIN / 10).scale, S.ZOOM_MIN);
  // The level event fires on the crossing only, not on a zoom inside a level.
  const l1 = at(1);
  assert.deepEqual(S.events(l1, S.reduce(l1, { type: "zoom", scale: 2 })), []);
  assert.deepEqual(S.events(l1, S.reduce(l1, { type: "zoom", scale: 0.7 })), [ev.level(0)]);
});

test("a node cannot be expanded at level 0, and toggleTrack returns to L1", () => {
  const l0 = run(S.initialState(DATA), { type: "toggleTrack", id: "loop" });
  assert.equal(S.reduce(l0, { type: "activate", id: "propose" }).expanded, null);
  const back = S.reduce(l0, { type: "toggleTrack", id: "loop" });
  assert.equal(back.level, 1);
  assert.deepEqual(S.events(l0, back), [ev.level(1)]);
});

test("Tab visits the tracks in track order, then leaves: focus is never trapped", () => {
  let s = S.initialState(DATA);
  const seen = [];
  for (let i = 0; i < TRACKS.length; i++) {
    s = S.reduce(s, key("Tab"));
    seen.push(s.focus.id);
    assert.equal(s.leave, false);
  }
  assert.deepEqual(seen, TRACKS);
  const out = S.reduce(s, key("Tab"));
  assert.equal(out.focus, null);
  assert.equal(out.leave, true);
  assert.deepEqual(S.events(s, out), [{ type: "leave" }]);
  assert.equal(S.reduce(out, { type: "hover", id: null }).leave, false);
  // Shift+Tab walks back and leaves before the first track.
  const last = S.reduce(S.initialState(DATA), key("Shift+Tab"));
  assert.deepEqual(last.focus, track(TRACKS[TRACKS.length - 1]));
  assert.equal(run(S.initialState(DATA), key("Tab"), key("Shift+Tab")).leave, true);
  // Entry (focus none, e.g. after leaving or from outside): Tab lands on the first track, Shift+Tab on the last.
  const outside = run(S.initialState(DATA), { type: "focus", id: "foundation" }, { type: "blur" });
  assert.deepEqual(S.reduce(outside, key("Tab")).focus, track(TRACKS[0]));
  assert.deepEqual(S.reduce(outside, key("Shift+Tab")).focus, track("platform"));
  assert.equal(TRACKS[TRACKS.length - 1], "platform");
});

test("arrows: a track enters its first node; a node with no matching edge stays put", () => {
  assert.deepEqual(run(S.initialState(DATA), { type: "focus", id: "foundation" }, key("ArrowDown")).focus, node("constitution"));
  for (const [id, k] of [["seo", "ArrowRight"], ["seo", "ArrowLeft"], ["seo", "ArrowUp"], ["marketing", "ArrowRight"], ["finops", "ArrowDown"], ["harness", "ArrowDown"]]) {
    const prev = run(S.initialState(DATA), { type: "focus", id });
    const next = S.reduce(prev, key(k));
    assert.deepEqual(next.focus, node(id), `${id} ${k}`);
    assert.deepEqual(S.events(prev, next), []);
  }
  // At level 0 no node is drawn, so arrows do not move into one.
  const l0 = run(S.initialState(DATA), { type: "focus", id: "foundation" }, { type: "zoom", scale: 0.5 });
  assert.deepEqual(S.reduce(l0, key("ArrowDown")).focus, track("foundation"));
});

test("arrows: Up and Down walk the track's stations in member order; Right needs an edge", () => {
  const at = (id, ...keys) => run(S.initialState(DATA), { type: "focus", id }, ...keys.map(key)).focus;
  assert.deepEqual(at("platform", "ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown"), node("harness"));
  assert.deepEqual(at("loop", "ArrowDown", "ArrowDown"), node("specify"));
  assert.deepEqual(at("specify", "ArrowUp"), node("propose"));
  assert.deepEqual(at("operate", "ArrowRight"), track("operate")); // a track has no edges
  assert.deepEqual(at("harness", "ArrowUp", "ArrowUp"), node("panel"));
});

test("arrows: Right and Left rotate in place over the anchor's out-edge targets and in-edge sources", () => {
  const f = (id) => ({ type: "focus", id });
  const press = (s, k, n) => Array.from({ length: n }).reduce((x) => S.reduce(x, key(k)), s);
  const seq = (s, k, n) => Array.from({ length: n }, (_, i) => press(s, k, i + 1).focus);
  // audit out-edges in data order: propose, quick, constitution. The anchor stays audit.
  assert.deepEqual(seq(run(S.initialState(DATA), f("audit")), "ArrowRight", 4), ["propose", "quick", "constitution", "propose"].map(node));
  // propose in-edges in data order: constitution, kaizen, security, review, quick, audit.
  assert.deepEqual(seq(run(S.initialState(DATA), f("propose")), "ArrowLeft", 7),
    ["constitution", "kaizen", "security", "review", "quick", "audit", "constitution"].map(node));
  assert.equal(press(run(S.initialState(DATA), f("audit")), "ArrowRight", 2).anchor, "audit");
  // Any other move ends the rotation; the landed station is the next anchor.
  const moved = run(S.initialState(DATA), f("audit"), key("ArrowRight"), key("ArrowDown"));
  assert.deepEqual([moved.focus, moved.anchor], [node("specify"), "specify"]);
  assert.deepEqual(S.reduce(moved, key("ArrowRight")).focus, node("execute"));
  // A fresh focus starts the rotation over.
  assert.deepEqual(run(S.initialState(DATA), f("audit"), key("ArrowRight"), key("ArrowRight"), f("audit"), key("ArrowRight")).focus, node("propose"));
});

test("Shift+Enter steps on: the focused target becomes the anchor and expands nothing", () => {
  const a = run(S.initialState(DATA), { type: "focus", id: "audit" }, key("ArrowRight"));
  const stepped = S.reduce(a, key("Shift+Enter"));
  assert.deepEqual(stepped.focus, node("propose"));
  assert.equal(stepped.anchor, "propose");
  assert.equal(stepped.expanded, null);
  assert.deepEqual(S.events(a, stepped), []);
  assert.deepEqual(S.reduce(stepped, key("ArrowRight")).focus, node("specify")); // propose's first out-edge target
  assert.deepEqual(run(stepped, key("ArrowRight"), key("ArrowRight")).focus, node("quick"));
  // On a track target it clears the anchor; Down then enters the track's first station.
  const onTrack = run(S.initialState(DATA), { type: "focus", id: "resume" }, key("ArrowRight"), key("Shift+Enter"));
  assert.deepEqual([onTrack.focus, onTrack.anchor], [track("loop"), null]);
  assert.deepEqual(S.reduce(onTrack, key("ArrowDown")).focus, node("propose"));
});

test("a track end is a target: resume and panel rotate to the spec loop track", () => {
  for (const id of ["resume", "panel"]) {
    const s = run(S.initialState(DATA), { type: "focus", id }, key("ArrowRight"));
    assert.deepEqual(s.focus, track("loop"), id);
    assert.deepEqual(S.reduce(s, key("ArrowRight")).focus, track("loop"), `${id}: a single target wraps onto itself`);
    assert.deepEqual(S.reduce(s, key("ArrowLeft")).focus, track("loop"), `${id}: Left has no in-edge, stays put`);
  }
});

test("keyboard walk: Tab, Shift+Tab, Up, Down, Left, Right and Shift+Enter reach every station", () => {
  const keys = ["Tab", "Shift+Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Shift+Enter"];
  const id = (s) => JSON.stringify([s.focus, s.anchor, s.rot, s.leave]);
  const start = S.initialState(DATA);
  const seen = new Map([[id(start), start]]);
  const reached = new Set();
  // Breadth first over the keyboard states; stops once every station is reached.
  for (const s of seen.values()) {
    if (s.focus && s.focus.kind === "node") reached.add(s.focus.id);
    if (reached.size === DATA.nodes.length) break;
    for (const k of keys) {
      const n = S.reduce(s, key(k));
      if (!seen.has(id(n))) seen.set(id(n), n);
    }
    assert.ok(seen.size < 50000, "state space bounded");
  }
  assert.deepEqual(DATA.nodes.map((n) => n.id).filter((n) => !reached.has(n)), [], "unreached stations");
  assert.equal(reached.size, 21);
  assert.ok(reached.has("harness"));
});

test("motion: visibility and reduced motion force playing off and block play", () => {
  const playing = S.initialState(DATA, { autoplay: true });
  assert.equal(playing.playing, true);
  for (const [name, a] of [["out of view", { type: "visibility", inView: false, tabVisible: true }],
    ["tab hidden", { type: "visibility", inView: true, tabVisible: false }], ["reduced", { type: "reducedMotion", value: true }]]) {
    const off = S.reduce(playing, a);
    assert.equal(off.playing, false, name);
    assert.deepEqual(S.events(playing, off), [ev.motion(false)], name);
    assert.equal(S.reduce(off, { type: "play" }).playing, false, `${name}: play blocked`);
    assert.equal(S.reduce(off, key(" ")).playing, false, `${name}: Space blocked`);
  }
  // Back in view with the tab shown, the reader's intent resumes; a pause stays paused.
  const hidden = S.reduce(playing, { type: "visibility", inView: false, tabVisible: true });
  assert.equal(S.reduce(hidden, { type: "visibility", inView: true, tabVisible: true }).playing, true);
  const paused = run(playing, { type: "pause" }, { type: "visibility", inView: false, tabVisible: true }, { type: "visibility", inView: true, tabVisible: true });
  assert.equal(paused.playing, false);
  // A play blocked by visibility keeps the reader's intent and starts when visible again.
  const offscreen = run(S.initialState(DATA), { type: "visibility", inView: false, tabVisible: true }, { type: "play" });
  assert.equal(offscreen.playing, false);
  assert.equal(run(offscreen, { type: "visibility", inView: true, tabVisible: true }).playing, true);
  // Space toggles.
  assert.equal(run(playing, key(" ")).playing, false);
  assert.equal(run(playing, key(" "), key("Space")).playing, true);
});

test("highlight: hover and focus light the node, its edges and neighbors; the rest dims to 25 %", () => {
  const lit = (s) => S.highlighted(s);
  const ids = (set) => [...set].sort();
  const around = (id) => ({
    edges: DATA.edges.filter((e) => e.from === id || e.to === id).map((e) => e.id).sort(),
    nodes: [...new Set([id, ...DATA.edges.filter((e) => e.from === id).map((e) => e.to), ...DATA.edges.filter((e) => e.to === id).map((e) => e.from)])]
      .filter((n) => !String(n).startsWith("track:")).sort(),
  });
  for (const make of [(id) => run(S.initialState(DATA), { type: "hover", id }), (id) => run(S.initialState(DATA), { type: "focus", id })]) {
    const h = lit(make("propose"));
    assert.equal(h.dim, 0.25);
    assert.deepEqual(ids(h.nodes), around("propose").nodes);
    assert.deepEqual(ids(h.edges), around("propose").edges);
  }
  const alone = lit(run(S.initialState(DATA), { type: "hover", id: "seo" }));
  assert.deepEqual([ids(alone.nodes), ids(alone.edges), alone.dim], [["seo"], [], 0.25]);
  // Nothing hovered or focused: nothing lit, nothing dimmed. A focused track lights nothing.
  for (const s of [S.initialState(DATA), run(S.initialState(DATA), { type: "focus", id: "loop" })]) {
    const none = lit(s);
    assert.deepEqual([none.nodes.size, none.edges.size, none.dim], [0, 0, 1]);
  }
  // Expanded outranks hover; level 0 lights nothing.
  const e = run(S.initialState(DATA), { type: "activate", id: "propose" }, { type: "hover", id: "seo" });
  assert.deepEqual(ids(lit(e).nodes), around("propose").nodes);
  assert.equal(lit(run(e, { type: "zoom", scale: 0.5 })).nodes.size, 0);
});

test("highlight: same semantics as the renderer, including the track endpoint rule", () => {
  for (const n of DATA.nodes) {
    const want = R.highlightSet(DATA, n.id);
    const got = S.highlighted(run(S.initialState(DATA), { type: "hover", id: n.id }));
    assert.deepEqual([...got.nodes].sort(), [...want.nodes].sort(), n.id);
    assert.deepEqual([...got.edges].sort(), [...want.edges].sort(), n.id);
  }
  // An edge into a track lights every member of that track when the OTHER end
  // is focused, but is not lit when the focused node merely belongs to the track.
  const fromResume = S.highlighted(run(S.initialState(DATA), { type: "hover", id: "resume" }));
  for (const n of DATA.nodes.filter((x) => x.track === "loop")) assert.ok(fromResume.nodes.has(n.id), n.id);
  assert.ok(fromResume.edges.has("resume-track-loop"));
  assert.equal(S.highlighted(run(S.initialState(DATA), { type: "hover", id: "propose" })).edges.has("resume-track-loop"), false);
});

test("zoom out: a station focus moves to its track; the next key is still received", () => {
  const at = (id) => run(S.initialState(DATA), { type: "focus", id });
  for (const [name, a] of [["zoom", { type: "zoom", scale: 0.5 }], ["-", key("-")], ["toggleTrack", { type: "toggleTrack", id: "loop" }]]) {
    const z = name === "-" ? run(at("propose"), key("-"), key("-"), key("-")) : run(at("propose"), a);
    assert.equal(z.level, 0, name);
    assert.deepEqual(z.focus, track("loop"), name);
    assert.deepEqual([z.anchor, z.rot], [null, null], `${name}: rotation ends`);
    assert.equal(run(z, key("0")).level, 1, `${name}: 0 reaches level 1 from the track focus`);
  }
  // A track focus stays; no focus stays none; a rotated target maps to its own track.
  assert.deepEqual(run(run(S.initialState(DATA), { type: "focus", id: "operate" }), { type: "zoom", scale: 0.5 }).focus, track("operate"));
  assert.equal(run(S.initialState(DATA), { type: "zoom", scale: 0.5 }).focus, null);
  assert.deepEqual(run(at("propose"), key("ArrowRight"), { type: "zoom", scale: 0.5 }).focus, track("loop"));
  // Zooming within level 1 leaves the station focus alone.
  assert.deepEqual(run(at("propose"), key("+")).focus, node("propose"));
});

test("Enter in the shell: activate opens the focused target, a rotated one included; a track gets no activate", () => {
  // The element maps Enter to { type: "activate", id: focus.id } for a station
  // (string-checked in flow-element.test.js); this checks what the reducer does with it.
  const rotated = run(S.initialState(DATA), { type: "focus", id: "propose" }, key("ArrowRight"));
  assert.equal(rotated.focus.kind, "node");
  assert.notEqual(rotated.focus.id, "propose");
  assert.equal(run(rotated, { type: "activate", id: rotated.focus.id }).expanded, rotated.focus.id);
  const onTrack = run(S.initialState(DATA), { type: "focus", id: "operate" });
  assert.equal(run(onTrack, { type: "activate", id: "operate" }).expanded, null, "an id that is not a station opens nothing");
  // On a track Enter is toggleTrack: level 1 to 0 and back.
  assert.equal(run(onTrack, { type: "toggleTrack", id: "operate" }).level, 0);
  assert.equal(run(onTrack, { type: "toggleTrack", id: "operate" }, { type: "toggleTrack", id: "operate" }).level, 1);
});

test("motion auto-pause: level 0 and an open panel pause with a reason and an event; return resumes", () => {
  const on = S.initialState(DATA, { autoplay: true });
  assert.deepEqual([on.playing, S.motionReason(on)], [true, null]);
  for (const [name, a, reason] of [["zoomed out", { type: "zoom", scale: 0.5 }, "zoomed-out"], ["panel", { type: "activate", id: "propose" }, "panel"]]) {
    const off = S.reduce(on, a);
    assert.deepEqual([off.playing, off.wants, S.motionReason(off)], [false, true, reason], name);
    assert.deepEqual(S.events(on, off).filter((e) => e.type === "motion"), [ev.motion(false)], name);
    const back = S.reduce(off, name === "panel" ? { type: "escape" } : key("0"));
    assert.deepEqual([back.playing, S.motionReason(back)], [true, null], `${name}: resumes on return`);
    assert.deepEqual(S.events(off, back).filter((e) => e.type === "motion"), [ev.motion(true)], `${name}: resume event`);
  }
  // Zoom out while a panel is open: the reason is the zoom.
  assert.equal(S.motionReason(run(on, { type: "activate", id: "propose" }, { type: "zoom", scale: 0.5 })), "zoomed-out");
  // The reader's own pause survives an L2 round trip and an L0 round trip.
  const paused = run(on, { type: "pause" });
  for (const there of [{ type: "activate", id: "propose" }, { type: "zoom", scale: 0.5 }]) {
    const away = S.reduce(paused, there);
    assert.deepEqual([away.playing, S.motionReason(away)], [false, "paused"]);
    const back = run(away, { type: "escape" }, key("0"));
    assert.deepEqual([back.playing, back.wants, S.motionReason(back)], [false, false, "paused"]);
  }
  // Pressing play while zoomed out keeps the intent and starts on return.
  const wanted = run(S.initialState(DATA), { type: "zoom", scale: 0.5 }, { type: "play" });
  assert.deepEqual([wanted.playing, wanted.wants], [false, true]);
  assert.equal(run(wanted, key("0")).playing, true);
  // Off-screen and hidden-tab keep their reason.
  assert.equal(S.motionReason(run(on, { type: "visibility", inView: false, tabVisible: true })), "hidden");
  assert.equal(S.motionReason(run(on, { type: "visibility", inView: true, tabVisible: false })), "hidden");
});

test("motion auto-pause: reduced motion wins at level 1, level 0 and with a panel open", () => {
  const r = S.initialState(DATA, { autoplay: true, reducedMotion: true });
  for (const s of [r, run(r, { type: "zoom", scale: 0.5 }), run(r, { type: "activate", id: "propose" })]) {
    assert.deepEqual([s.playing, S.motionReason(s)], [false, "reduced"]);
    assert.equal(run(s, { type: "play" }).playing, false);
  }
  assert.equal(S.motionReason(run(S.initialState(DATA, { autoplay: true }), { type: "reducedMotion", value: true }, { type: "zoom", scale: 0.5 })), "reduced");
});
