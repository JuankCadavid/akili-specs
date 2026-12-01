"use strict";

// Redaction classes of FR-11 with the exact boundaries of DD-26.
//
// scan(text) -> sorted, unique class names found in text.
// scrub(value) -> the same value with every match replaced by <redacted:CLASS>
//                 (the account class reads <redacted:account>, FR-11 scenario 1).
//
// Fail-closed note (DD-26): numbers elsewhere in the skill are decimal strings
// with a fraction, so a 12-digit quantity never trips the account class; a bare
// 12-digit run still does.

// Each class: `scan` decides whether the class is present; `scrub` is the span
// replaced (wider than `scan` for ARNs so the whole ARN, account included, goes).
const KEY_WORD = "(?:secret|access[_-]?key|private[_-]?key)";
const B64 = "[A-Za-z0-9/+]";
const SESSION_WORD = "(?:session[_-]?token|x-amz-security-token)";

const DEFS = [
  {
    cls: "secret-key",
    placeholder: "secret-key",
    // 40 base64 characters, not part of a longer run, next to a key word on the same line (either order).
    scan: new RegExp(
      `${KEY_WORD}[^\\n]{0,40}?(?<![A-Za-z0-9/+=])${B64}{40}(?![A-Za-z0-9/+=])` +
        `|(?<![A-Za-z0-9/+=])${B64}{40}(?![A-Za-z0-9/+=])[^\\n]{0,40}?${KEY_WORD}`,
      "gi"
    ),
  },
  {
    cls: "session-token",
    placeholder: "session-token",
    scan: new RegExp(
      `${SESSION_WORD}[\\s"':=]{0,6}[A-Za-z0-9/+=_-]{40,}` + "|(?<![A-Za-z0-9])(?:IQoJb3JpZ2lu|FwoGZXIvYXdz)[A-Za-z0-9/+=_-]{20,}",
      "gi"
    ),
  },
  {
    cls: "arn",
    placeholder: "arn",
    scan: /(?<![A-Za-z0-9])arn:[a-z][a-z0-9-]*:/g,
    scrub: /(?<![A-Za-z0-9])arn:[a-z][a-z0-9-]*:[^\s"'`<>,;()\[\]{}\\]*/g,
  },
  {
    cls: "access-key",
    placeholder: "access-key",
    scan: /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g,
  },
  {
    cls: "physical-id",
    placeholder: "physical-id",
    scan: /(?<![A-Za-z0-9-])(?:(?:vpc|subnet|sg|vpce|i|eni)-(?:[0-9a-f]{17}|[0-9a-f]{8})|db-[A-Z0-9]{26})(?![A-Za-z0-9])/g,
  },
  {
    cls: "email",
    placeholder: "email",
    scan: /[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]{1,63}(?:\.[A-Za-z0-9-]{1,63})*\.[A-Za-z]{2,24}/g,
  },
  {
    cls: "account-id",
    placeholder: "account",
    // 12 digits; not adjacent to a digit or "_" (a comma never shields a run, DD-26); not followed by "." + digit; not preceded by digit + ".".
    scan: /(?<![\d_])(?<!\d\.)\d{12}(?![\d_])(?!\.\d)/g,
  },
];

const CLASSES = Object.freeze(DEFS.map((d) => d.cls).sort());

function scan(text) {
  if (typeof text !== "string") throw new TypeError("redact.scan takes a string");
  const found = new Set();
  for (const def of DEFS) {
    def.scan.lastIndex = 0;
    if (def.scan.test(text)) found.add(def.cls);
    def.scan.lastIndex = 0;
  }
  return [...found].sort();
}

function scrubString(text) {
  let out = text;
  for (const def of DEFS) {
    const re = def.scrub || def.scan;
    re.lastIndex = 0;
    out = out.replace(re, `<redacted:${def.placeholder}>`);
    re.lastIndex = 0;
  }
  return out;
}

function scrub(value) {
  if (typeof value === "string") return scrubString(value);
  if (Array.isArray(value)) return value.map(scrub);
  if (value !== null && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    const out = {};
    for (const key of Object.keys(value)) out[key] = scrub(value[key]);
    return out;
  }
  return value;
}

module.exports = { CLASSES, scan, scrub };
