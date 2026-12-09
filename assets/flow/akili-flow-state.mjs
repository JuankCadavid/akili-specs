// Interaction state for <akili-flow>: a pure reducer, no DOM, no timers.
//
// The element is a shell: it feeds DOM events in as actions, calls reduce(),
// and applies what highlighted() and events() say. Everything here is plain
// data in and out, so every state and action pair is testable in Node.
//
// State: { data, level (0|1), scale, expanded (node id|null), hover (node id|
// null), focus ({kind:'track'|'node', id}|null), anchor (station where Left/
// Right rotation started, or null), rot ({dir:'out'|'in', i}|null: the target
// the rotation is on), wants (the reader's motion intent), playing (derived),
// inView, tabVisible, reducedMotion, leave (Tab went past the last track) }.
// The drawing level is 2 while a panel is open.

import { highlightSet, TOKENS } from "./akili-flow.mjs";

// Zoom thresholds (owner decision, design section 8.4). Below
// ZOOM_L0_BELOW the diagram is level 0, at or above it level 1. Level 2 is
// reached only through activate, never through zoom.
export const ZOOM_L0_BELOW = 0.75;
export const ZOOM_STEP = 1.25; // "+" multiplies the scale, "-" divides it
export const ZOOM_MIN = 0.25;
export const ZOOM_MAX = 4;

const tracksInOrder = (data) => data.tracks.slice().sort((a, b) => a.order - b.order);
const nodeOf = (data, id) => data.nodes.find((n) => n.id === id);
const hasTrack = (data, id) => data.tracks.some((t) => t.id === id);
const clamp = (v) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, v));
const isSpace = (k) => k === " " || k === "Space";

// playing is derived: the reader wants motion and nothing forbids it. Motion
// pauses by itself at level 0 and while a panel is open (design 8.4, owner
// decision), resuming on return to the full map unless the reader paused it.
const canPlay = (s) => !s.reducedMotion && s.inView && s.tabVisible && s.level === 1 && s.expanded == null;
const settle = (s) => ({ ...s, playing: s.wants && canPlay(s) });

// Why motion is not running, for the button: 'reduced' (wins over everything),
// 'paused' (the reader's own pause), 'zoomed-out', 'panel', 'hidden' (off-screen
// or hidden tab), or null while it runs.
export function motionReason(s) {
  if (s.reducedMotion) return "reduced";
  if (!s.wants) return "paused";
  if (s.level === 0) return "zoomed-out";
  if (s.expanded != null) return "panel";
  return s.inView && s.tabVisible ? null : "hidden";
}

export function initialState(data, options = {}) {
  const o = { autoplay: false, reducedMotion: false, inView: true, tabVisible: true, level: 1, ...options };
  return settle({
    data, level: o.level, scale: o.level === 0 ? ZOOM_L0_BELOW / 2 : 1, expanded: null, hover: null, focus: null, anchor: null, rot: null,
    wants: o.autoplay, playing: false, inView: o.inView, tabVisible: o.tabVisible, reducedMotion: o.reducedMotion, leave: false,
  });
}

// Zoom sets the level; a panel only exists at level 1, so level 0 closes it.
// Stations are not drawn at level 0, so a station focus moves to its track.
function setZoom(s, scale) {
  const level = scale < ZOOM_L0_BELOW ? 0 : 1;
  const out = { scale, level, expanded: level === 0 ? null : s.expanded };
  return level === 0 && s.focus && s.focus.kind === "node" ? { ...out, ...land({ kind: "track", id: nodeOf(s.data, s.focus.id).track }) } : out;
}

// Tab walks the tracks in order; before the first or past the last it leaves.
function tab(s, back) {
  const tracks = tracksInOrder(s.data);
  const cur = s.focus && (s.focus.kind === "track" ? s.focus.id : nodeOf(s.data, s.focus.id).track);
  const at = cur ? tracks.findIndex((t) => t.id === cur) : back ? tracks.length : -1;
  const to = at + (back ? -1 : 1);
  return to < 0 || to >= tracks.length ? { ...land(null), leave: true } : land({ kind: "track", id: tracks[to].id });
}

// Any move that is not a rotation lands on a focus; the station it lands on is
// the next anchor (a track or nothing has none).
const land = (focus) => ({ focus, anchor: focus && focus.kind === "node" ? focus.id : null, rot: null });

// Up and Down walk the stations of the focused track in member order (Down on
// a track enters its first station; the ends stay put). Right rotates in place
// over the anchor's out-edge targets in data order, Left over its in-edge
// sources, one per press, wrapping; the anchor does not change meanwhile. A
// whole-track end ("track:X") is a target: focus moves to that track. No edge
// in that direction: focus stays. Shift+Enter makes the focused target the
// anchor; every other move lands afresh (see land).
function arrow(s, k) {
  if (s.level === 0 || !s.focus) return {};
  const { kind, id } = s.focus;
  if (k === "ArrowUp" || k === "ArrowDown") {
    const members = s.data.nodes.filter((n) => n.track === (kind === "track" ? id : nodeOf(s.data, id).track)).map((n) => n.id);
    const next = kind === "track" ? (k === "ArrowDown" ? 0 : -1) : members.indexOf(id) + (k === "ArrowDown" ? 1 : -1);
    return members[next] ? land({ kind: "node", id: members[next] }) : {};
  }
  const base = s.anchor ?? (kind === "node" ? id : null);
  if (!base) return {};
  const out = k === "ArrowRight";
  const targets = [];
  for (const e of s.data.edges) {
    const end = out ? (e.from === base ? e.to : null) : e.to === base ? e.from : null;
    const t = !end ? null : nodeOf(s.data, end) ? { kind: "node", id: end } : String(end).startsWith("track:") && hasTrack(s.data, end.slice(6)) ? { kind: "track", id: end.slice(6) } : null;
    if (t && !targets.some((x) => x.kind === t.kind && x.id === t.id)) targets.push(t);
  }
  if (!targets.length) return {};
  const dir = out ? "out" : "in";
  const i = s.rot && s.rot.dir === dir ? (s.rot.i + 1) % targets.length : 0;
  return { focus: targets[i], anchor: base, rot: { dir, i } };
}

export function reduce(state, action) {
  return settle(step(state, action));
}

function step(state, action) {
  const s = { ...state, leave: false };
  const { data } = s;
  switch (action.type) {
    case "hover":
      return { ...s, hover: action.id && nodeOf(data, action.id) ? action.id : null };
    case "focus": {
      const kind = nodeOf(data, action.id) ? "node" : hasTrack(data, action.id) ? "track" : null;
      return kind ? { ...s, ...land({ kind, id: action.id }) } : s;
    }
    case "blur":
      return { ...s, ...land(null) };
    case "activate":
      return s.level === 1 && nodeOf(data, action.id) ? { ...s, expanded: action.id } : s;
    case "escape":
      return { ...s, expanded: null };
    case "toggleTrack":
      return hasTrack(data, action.id) ? { ...s, ...setZoom(s, s.level === 0 ? 1 : ZOOM_L0_BELOW / 2) } : s;
    case "zoom":
      return Number.isFinite(action.scale) ? { ...s, ...setZoom(s, clamp(action.scale)) } : s;
    case "key": {
      const k = action.key;
      if (isSpace(k)) return reduce(s, { type: s.wants ? "pause" : "play" });
      if (k === "Tab" || k === "Shift+Tab") return { ...s, ...tab(s, k === "Shift+Tab") };
      if (k === "Shift+Enter") return { ...s, ...(s.focus ? land(s.focus) : {}) };
      if (k === "+") return { ...s, ...setZoom(s, clamp(s.scale * ZOOM_STEP)) };
      if (k === "-") return { ...s, ...setZoom(s, clamp(s.scale / ZOOM_STEP)) };
      if (k === "0") return { ...s, ...setZoom(s, 1) };
      return k.startsWith("Arrow") ? { ...s, ...arrow(s, k) } : s;
    }
    case "visibility":
      return settle({ ...s, inView: action.inView, tabVisible: action.tabVisible });
    case "reducedMotion":
      return settle({ ...s, reducedMotion: !!action.value });
    case "play":
      // Reduced motion refuses the press outright; off-screen or a hidden tab
      // only defers it: the intent is kept and motion starts when visible.
      return s.reducedMotion ? s : settle({ ...s, wants: true });
    case "pause":
      return settle({ ...s, wants: false });
    default:
      return s;
  }
}

// FR-7 highlight: the lit nodes and edges (same set the renderer draws at L2)
// and the opacity of everything else. The open panel outranks hover, hover
// outranks focus; level 0 draws no nodes, so nothing is lit.
export function highlighted(state) {
  const id = state.expanded ?? state.hover ?? (state.focus && state.focus.kind === "node" ? state.focus.id : null);
  if (!id || state.level === 0) return { nodes: new Set(), edges: new Set(), dim: 1 };
  return { ...highlightSet(state.data, id), dim: TOKENS.light.dim };
}

// Events for one transition, in dispatch order.
export function events(prev, next) {
  const out = [];
  const sel = (s) => (s.focus && s.focus.kind === "node" ? s.focus.id : null);
  if (prev.expanded && prev.expanded !== next.expanded) out.push({ type: "collapse", id: prev.expanded });
  if (prev.level !== next.level) out.push({ type: "level", level: next.level });
  if (next.expanded && prev.expanded !== next.expanded) out.push({ type: "expand", id: next.expanded });
  if (sel(next) && sel(prev) !== sel(next)) out.push({ type: "select", id: sel(next) });
  if (prev.playing !== next.playing) out.push({ type: "motion", playing: next.playing });
  if (next.leave) out.push({ type: "leave" });
  return out;
}
