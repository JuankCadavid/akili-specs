"use strict";

// Bounded CloudFormation-YAML reader (design.md DD-4, DD-27, P-17).
//
// parse(text) -> { tree } | { notRead: reason }
//
// Supported: block mappings and sequences (a sequence may sit at its key's
// indent), simple flow collections (they may span lines), plain / single- /
// double-quoted scalars, `|` and `>` block scalars, comments, one leading `---`,
// and the short-form tags !Ref !GetAtt !Sub !Join !Select !Split !If !Equals
// !Not !And !Or !Condition !FindInMap !ImportValue !Base64 !Cidr !GetAZs.
// Tags become their JSON long form ({Ref: x}, {"Fn::Sub": x}, ...).
//
// Fail closed: anchors, aliases, merge keys, a second document, complex keys,
// directives, unknown tags, tab indentation, duplicate keys and multi-line
// quoted scalars make the whole file `notRead`. Parsing is all-or-nothing: the
// reader throws internally and returns either a complete tree or a reason, so
// no caller can ever see a partial resource list.
//
// Text inside a block scalar is never tag-parsed: a CloudFront function body
// holding `!name` is just a string (P-17).
//
// Input hygiene (DD-27): every map is a null-prototype object, so `__proto__`,
// `constructor` and `prototype` are plain keys; nesting deeper than 64 is
// `nesting too deep`. The caller (discover.cjs) strips the BOM and normalizes
// line endings; this module reads LF text.

const MAX_DEPTH = 64;

const SHORT_TAGS = new Set([
  "Ref", "GetAtt", "Sub", "Join", "Select", "Split", "If", "Equals", "Not", "And", "Or",
  "Condition", "FindInMap", "ImportValue", "Base64", "Cidr", "GetAZs",
]);

class NotRead extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

const unsupported = (feature) => new NotRead(`unsupported YAML: ${feature}`);
const tooDeep = () => new NotRead("nesting too deep");

function safeTagName(token) {
  return String(token).slice(0, 40).replace(/[^A-Za-z0-9!:_.-]/g, "?");
}

const isSpace = (c) => c === " " || c === "\t";

// A quote opens a quoted scalar only at the start of a token, so an apostrophe inside a plain word is just text.
function opensQuote(s, i) {
  if (s[i] !== '"' && s[i] !== "'") return false;
  if (i === 0) return true;
  return /[\s\[{,:]/.test(s[i - 1]);
}

// Index just past the closing quote of the quoted scalar opening at s[i], or -1 when it does not close on this line.
function quotedEnd(s, i) {
  const q = s[i];
  for (let j = i + 1; j < s.length; j++) {
    if (q === '"') {
      if (s[j] === "\\") j++;
      else if (s[j] === '"') return j + 1;
    } else if (s[j] === "'") {
      if (s[j + 1] === "'") j++;
      else return j + 1;
    }
  }
  return -1;
}

function stripComment(s) {
  for (let i = 0; i < s.length; i++) {
    if (opensQuote(s, i)) {
      const end = quotedEnd(s, i);
      if (end < 0) return s;
      i = end - 1;
    } else if (s[i] === "#" && (i === 0 || isSpace(s[i - 1]))) {
      return s.slice(0, i);
    }
  }
  return s;
}

function unquote(raw) {
  const q = raw[0];
  const body = raw.slice(1, -1);
  if (q === "'") return body.replace(/''/g, "'");
  const simple = { n: "\n", t: "\t", r: "\r", "0": "\0", a: "\x07", b: "\b", e: "\x1b", f: "\f", v: "\v", " ": " ", '"': '"', "/": "/", "\\": "\\", N: "\x85", _: "\xa0", L: " ", P: " " };
  let out = "";
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c !== "\\") {
      out += c;
      continue;
    }
    const n = body[++i];
    if (n in simple) out += simple[n];
    else if (n === "x" || n === "u" || n === "U") {
      const len = n === "x" ? 2 : n === "u" ? 4 : 8;
      const hex = body.slice(i + 1, i + 1 + len);
      if (hex.length !== len || !/^[0-9a-fA-F]+$/.test(hex)) throw unsupported("escape sequence");
      out += String.fromCodePoint(parseInt(hex, 16));
      i += len;
    } else throw unsupported("escape sequence");
  }
  return out;
}

function plainScalar(text) {
  const t = text.trim();
  if (/^(~|null|Null|NULL)$/.test(t)) return null;
  if (/^(true|True|TRUE)$/.test(t)) return true;
  if (/^(false|False|FALSE)$/.test(t)) return false;
  if (/^[-+]?(0|[1-9][0-9]*)$/.test(t)) {
    const n = Number(t);
    return Number.isSafeInteger(n) ? n : t;
  }
  if (/^[-+]?(\.[0-9]+|[0-9]+\.[0-9]*)([eE][-+]?[0-9]+)?$/.test(t) || /^[-+]?[0-9]+[eE][-+]?[0-9]+$/.test(t)) return Number(t);
  return t;
}

function checkPlain(t) {
  if (/(^|\s):(\s|$)|:$/.test(t) || /: /.test(t)) throw unsupported("ambiguous plain scalar");
  if (/^[@`%]/.test(t) || /^[?-](\s|$)/.test(t) || /^[,\]}#]/.test(t)) throw unsupported("plain scalar indicator");
}

// A quoted or plain scalar occupying all of `text`.
function scalarOf(text) {
  const t = text.trim();
  if (t === "") return null;
  if (t[0] === '"' || t[0] === "'") {
    const end = quotedEnd(t, 0);
    if (end < 0) throw unsupported("multi-line quoted scalar");
    if (end !== t.length) throw unsupported("text after quoted scalar");
    return unquote(t);
  }
  checkPlain(t);
  return plainScalar(t);
}

// Position of the `:` that closes a mapping key at the start of `text`, or null when `text` is not `key: ...`.
function findKey(text) {
  const c = text[0];
  if (c === undefined || "!&*[{|>".includes(c)) return null;
  if (c === '"' || c === "'") {
    const end = quotedEnd(text, 0);
    if (end < 0) return null;
    let k = end;
    while (k < text.length && isSpace(text[k])) k++;
    if (text[k] === ":" && (k + 1 === text.length || isSpace(text[k + 1]))) return { colon: k, quoted: true };
    return null;
  }
  for (let i = 0; i < text.length; i++) {
    if (text[i] === ":" && (i + 1 === text.length || isSpace(text[i + 1]))) return { colon: i, quoted: false };
  }
  return null;
}

const isSeqLine = (text) => text === "-" || text.startsWith("- ");

// Bracket balance of a flow collection joined from several lines, ignoring quoted text: `st` carries depth and an open-quote state across appended pieces, so a
// multi-line flow collection is scanned once (linear) while counting exactly as one pass over the whole joined text.
// A piece after the first starts with a space, so a quote can never open at its index 0 and the
// single-quote lookahead never needs a character from a later piece.
function flowScan(st, piece, first) {
  const s = piece;
  let i = 0;
  if (st.q) {
    // inside a quoted scalar opened by an earlier piece
    i = st.j;
  }
  while (i < s.length) {
    if (st.q) {
      const q = st.q;
      let closed = false;
      for (; i < s.length; i++) {
        if (q === '"') {
          if (s[i] === "\\") i++;
          else if (s[i] === '"') { closed = true; i++; break; }
        } else if (s[i] === "'") {
          if (s[i + 1] === "'") i++;
          else { closed = true; i++; break; }
        }
      }
      if (!closed) { st.j = Math.max(0, i - s.length); return; }
      st.q = null;
      continue;
    }
    const opens = (s[i] === '"' || s[i] === "'") && (i === 0 ? first : /[\s\[{,:]/.test(s[i - 1]));
    if (opens) {
      st.q = s[i];
      i++;
    } else {
      if (s[i] === "[" || s[i] === "{") st.depth++;
      else if (s[i] === "]" || s[i] === "}") st.depth--;
      i++;
    }
  }
  st.j = 0;
}

const FLOW_TAG = /![^\s,\[\]{}]*/y;

function applyTag(name, value) {
  const out = Object.create(null);
  if (name === "Ref" || name === "Condition") out[name] = value;
  else if (name === "GetAtt") {
    if (typeof value === "string") {
      const dot = value.indexOf(".");
      out["Fn::GetAtt"] = dot < 0 ? [value] : [value.slice(0, dot), value.slice(dot + 1)];
    } else out["Fn::GetAtt"] = value;
  } else out[`Fn::${name}`] = value;
  return out;
}

class Parser {
  constructor(text) {
    this.lines = text.split("\n");
    this.i = 0;
  }

  run() {
    this.skipDocumentStart();
    const first = this.peek();
    if (!first) return null;
    const tree = this.parseBlockAt(1);
    const rest = this.peek();
    if (rest) throw unsupported("inconsistent indentation");
    return tree;
  }

  skipDocumentStart() {
    for (; this.i < this.lines.length; this.i++) {
      const raw = this.lines[this.i];
      if (/^\s*(#.*)?$/.test(raw)) continue;
      if (/^---\s*(#.*)?$/.test(raw)) this.i++;
      return;
    }
  }

  // Advances over blank and comment lines; returns the next significant line without consuming it.
  peek() {
    while (this.i < this.lines.length) {
      const raw = this.lines[this.i];
      if (/^(---|\.\.\.)(\s|$)/.test(raw)) throw unsupported("multi-document stream");
      if (raw[0] === "%") throw unsupported("directive");
      let indent = 0;
      while (indent < raw.length && raw[indent] === " ") indent++;
      if (raw[indent] === "\t") {
        if (raw.slice(indent).trim() === "") {
          this.i++;
          continue;
        }
        throw unsupported("tab indentation");
      }
      const text = stripComment(raw.slice(indent)).trimEnd();
      if (text === "") {
        this.i++;
        continue;
      }
      return { indent, text, idx: this.i };
    }
    return null;
  }

  parseBlockAt(depth) {
    const ln = this.peek();
    if (isSeqLine(ln.text)) return this.parseSeq(ln.indent, depth);
    if (findKey(ln.text) || ln.text[0] === "?") return this.parseMap(ln.indent, depth);
    this.i = ln.idx + 1;
    return this.parseValue(ln.text, ln.indent - 1, depth, false);
  }

  parseMap(indent, depth) {
    if (depth > MAX_DEPTH) throw tooDeep();
    const map = Object.create(null);
    for (;;) {
      const ln = this.peek();
      if (!ln || ln.indent < indent) break;
      if (ln.indent > indent) throw unsupported("inconsistent indentation");
      if (ln.text === "?" || ln.text.startsWith("? ")) throw unsupported("complex key");
      if (isSeqLine(ln.text)) throw unsupported("unexpected sequence entry");
      const k = findKey(ln.text);
      if (!k) {
        if (ln.text[0] === "&") throw unsupported("anchor");
        if (ln.text[0] === "*") throw unsupported("alias");
        if (ln.text[0] === "!") throw unsupported("tagged key");
        throw unsupported("mapping entry without a key");
      }
      const rawKey = ln.text.slice(0, k.colon).trimEnd();
      const key = k.quoted ? unquote(rawKey) : rawKey;
      if (key in map) throw unsupported("duplicate key");
      const rest = ln.text.slice(k.colon + 1).trim();
      this.i = ln.idx + 1;
      map[key] = this.parseValue(rest, indent, depth + 1, true);
    }
    return map;
  }

  parseSeq(indent, depth) {
    if (depth > MAX_DEPTH) throw tooDeep();
    const arr = [];
    for (;;) {
      const ln = this.peek();
      if (!ln || ln.indent < indent) break;
      if (ln.indent > indent) throw unsupported("inconsistent indentation");
      if (!isSeqLine(ln.text)) break;
      const rest = ln.text === "-" ? "" : ln.text.slice(2).trimStart();
      const col = indent + (ln.text.length - rest.length);
      this.i = ln.idx + 1;
      if (rest !== "" && (isSeqLine(rest) || findKey(rest) || rest[0] === "?")) {
        // `- key: v` and `- - x`: re-read the remainder as a block that starts at its own column.
        this.lines[ln.idx] = " ".repeat(col) + rest;
        this.i = ln.idx;
        arr.push(this.parseBlockAt(depth + 1));
      } else {
        arr.push(this.parseValue(rest, indent, depth + 1, false));
      }
    }
    return arr;
  }

  // `rest` is the comment-stripped text after `key:` or `- `; this.i is the line after it.
  parseValue(rest, parentIndent, depth, inMap) {
    if (rest === "") {
      const next = this.peek();
      if (next && next.indent > parentIndent) return this.parseBlockAt(depth);
      if (inMap && next && next.indent === parentIndent && isSeqLine(next.text)) return this.parseSeq(next.indent, depth);
      return null;
    }
    const c = rest[0];
    if (c === "&") throw unsupported("anchor");
    if (c === "*") throw unsupported("alias");
    if (c === "!") {
      const m = /^(\S+)(?:\s+(.*))?$/.exec(rest);
      const token = m[1];
      const name = token.slice(1);
      if (token[1] === "!" || !SHORT_TAGS.has(name)) throw unsupported(`tag ${safeTagName(token)}`);
      if (depth > MAX_DEPTH) throw tooDeep(); // a tag wraps its value in one more level
      return applyTag(name, this.parseValue((m[2] || "").trim(), parentIndent, depth + 1, false));
    }
    if (c === "|" || c === ">") return this.blockScalar(rest, parentIndent);
    if (c === "[" || c === "{") return this.flowValue(rest, depth);
    return scalarOf(rest);
  }

  blockScalar(header, parentIndent) {
    const m = /^([|>])(?:([1-9])([+-]?)|([+-]?)([1-9])?)$/.exec(header);
    if (!m) throw unsupported("block scalar header");
    const style = m[1];
    const chomp = m[3] || m[4] || "";
    const explicit = Number(m[2] || m[5] || 0);
    let blockIndent = explicit ? Math.max(parentIndent, 0) + explicit : -1;
    const body = [];
    let j = this.i;
    for (; j < this.lines.length; j++) {
      const raw = this.lines[j];
      if (raw.trim() === "") {
        body.push("");
        continue;
      }
      let indent = 0;
      while (raw[indent] === " ") indent++;
      if (blockIndent < 0) {
        if (indent <= parentIndent) break;
        blockIndent = indent;
      }
      if (indent < blockIndent) break;
      body.push(raw.slice(blockIndent));
    }
    // trailing blank lines belong to the chomping decision, but never to lines past the scalar
    let end = body.length;
    while (end > 0 && body[end - 1] === "") end--;
    const trailing = body.length - end;
    this.i = j;
    const content = body.slice(0, end);
    let text;
    if (style === "|") text = content.join("\n");
    else {
      text = "";
      let blanks = 0;
      content.forEach((line, n) => {
        if (n === 0) {
          text = line;
          return;
        }
        if (line === "") {
          blanks++;
          return;
        }
        const prev = content[n - 1 - blanks];
        const moreIndented = /^[ \t]/.test(line) || /^[ \t]/.test(prev);
        text += blanks > 0 ? "\n".repeat(moreIndented ? blanks + 1 : blanks) : moreIndented ? "\n" : " ";
        text += line;
        blanks = 0;
      });
    }
    if (content.length === 0) return chomp === "+" ? "\n".repeat(trailing) : "";
    if (chomp === "-") return text;
    if (chomp === "+") return text + "\n".repeat(trailing + 1);
    return text + "\n";
  }

  // `first` starts with [ or {; further lines are joined until the brackets balance.
  flowValue(first, depth) {
    const parts = [first];
    const st = { depth: 0, q: null, j: 0 };
    flowScan(st, first, true);
    while (st.depth > 0) {
      const next = this.peek();
      if (!next) throw unsupported("unterminated flow collection");
      this.i = next.idx + 1;
      const piece = " " + next.text.trim();
      parts.push(piece);
      flowScan(st, piece, false);
    }
    const text = parts.length === 1 ? first : parts.join("");
    const ctx = { s: text, p: 0 };
    const value = this.flowNode(ctx, depth);
    skipFlowSpace(ctx);
    if (ctx.p < ctx.s.length) throw unsupported("text after flow collection");
    return value;
  }

  flowNode(ctx, depth) {
    skipFlowSpace(ctx);
    const s = ctx.s;
    const c = s[ctx.p];
    if (c === "[" || c === "{") {
      if (depth > MAX_DEPTH) throw tooDeep();
      return c === "[" ? this.flowSeq(ctx, depth) : this.flowMap(ctx, depth);
    }
    if (c === '"' || c === "'") {
      const end = quotedEnd(s, ctx.p);
      if (end < 0) throw unsupported("multi-line quoted scalar");
      const raw = s.slice(ctx.p, end);
      ctx.p = end;
      return unquote(raw);
    }
    if (c === "&") throw unsupported("anchor");
    if (c === "*") throw unsupported("alias");
    if (c === "!") {
      FLOW_TAG.lastIndex = ctx.p;
      const m = FLOW_TAG.exec(s);
      const token = m[0];
      const name = token.slice(1);
      if (token[1] === "!" || !SHORT_TAGS.has(name)) throw unsupported(`tag ${safeTagName(token)}`);
      ctx.p += token.length;
      if (depth > MAX_DEPTH) throw tooDeep();
      return applyTag(name, this.flowNode(ctx, depth + 1));
    }
    return this.flowPlain(ctx);
  }

  flowPlain(ctx) {
    const s = ctx.s;
    const start = ctx.p;
    while (ctx.p < s.length) {
      const c = s[ctx.p];
      if (c === "," || c === "]" || c === "}") break;
      if (c === ":" && (ctx.p + 1 === s.length || /[\s,\]}]/.test(s[ctx.p + 1]))) break;
      ctx.p++;
    }
    const text = s.slice(start, ctx.p).trim();
    if (text === "") return null;
    if (/^[@`%#]/.test(text)) throw unsupported("plain scalar indicator");
    return plainScalar(text);
  }

  flowSeq(ctx, depth) {
    const arr = [];
    ctx.p++;
    for (;;) {
      skipFlowSpace(ctx);
      if (ctx.p >= ctx.s.length) throw unsupported("unterminated flow collection");
      if (ctx.s[ctx.p] === "]") {
        ctx.p++;
        return arr;
      }
      if (ctx.s[ctx.p] === ",") throw unsupported("empty flow entry");
      arr.push(this.flowNode(ctx, depth + 1));
      skipFlowSpace(ctx);
      if (ctx.s[ctx.p] === ":") throw unsupported("flow pair in a sequence");
      if (ctx.s[ctx.p] === ",") ctx.p++;
      else if (ctx.s[ctx.p] !== "]") throw unsupported("flow collection syntax");
    }
  }

  flowMap(ctx, depth) {
    const map = Object.create(null);
    ctx.p++;
    for (;;) {
      skipFlowSpace(ctx);
      if (ctx.p >= ctx.s.length) throw unsupported("unterminated flow collection");
      if (ctx.s[ctx.p] === "}") {
        ctx.p++;
        return map;
      }
      if (ctx.s[ctx.p] === ",") throw unsupported("empty flow entry");
      if (/[\[{?]/.test(ctx.s[ctx.p])) throw unsupported("complex key");
      const key = this.flowNode(ctx, depth + 1);
      if (key !== null && typeof key === "object") throw unsupported("complex key");
      const k = String(key);
      skipFlowSpace(ctx);
      let value = null;
      if (ctx.s[ctx.p] === ":") {
        ctx.p++;
        skipFlowSpace(ctx);
        if (ctx.s[ctx.p] !== "," && ctx.s[ctx.p] !== "}") value = this.flowNode(ctx, depth + 1);
      }
      if (k in map) throw unsupported("duplicate key");
      map[k] = value;
      skipFlowSpace(ctx);
      if (ctx.s[ctx.p] === ",") ctx.p++;
      else if (ctx.s[ctx.p] !== "}") throw unsupported("flow collection syntax");
    }
  }
}

function skipFlowSpace(ctx) {
  while (ctx.p < ctx.s.length && isSpace(ctx.s[ctx.p])) ctx.p++;
}

function parse(text) {
  try {
    return { tree: new Parser(text).run() };
  } catch (err) {
    if (err instanceof NotRead) return { notRead: err.reason };
    if (err instanceof RangeError) return { notRead: "nesting too deep" };
    throw err;
  }
}

module.exports = { MAX_DEPTH, parse };
