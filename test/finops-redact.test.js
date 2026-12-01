"use strict";

// @akili-spec changes/akili-finops (T1)
//
// Seam: scan() and scrub() of lib/redact.cjs (FR-11, DD-26). Fixtures are
// literal strings assembled at runtime from parts, so that no real-looking
// identifier (and no 12-digit run) is committed to this public repository
// (NFR-5). Expected classes are written by hand, never derived from the
// patterns under test.

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const redact = require(path.join(__dirname, "..", ".claude", "skills", "finops", "scripts", "lib", "redact.cjs"));

const digits = (...d) => d.join("");
// 12 synthetic digits, assembled so the literal never appears in the repo.
const ACCT = digits(1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2);
const ACCT2 = digits(2, 1, 0, 9, 8, 7, 6, 5, 4, 3, 2, 1);
const THIRTEEN = ACCT + "3";
const hex = (n) => "0a1b2c3d4e5f60718".repeat(2).slice(0, n);
const upper26 = "ABCDEFGHIJ0123456789KLMNOP".slice(0, 26);
const arnOf = (...parts) => ["arn", ...parts].join(":");
const base64 = (n) => "AbCdEfGhIjKlMnOpQrStUvWxYz0123456789/+Ab".repeat(2).slice(0, n);

test("account-id: 12 digits, bare or inside text, plus the sentence-ending case", () => {
  assert.deepEqual(redact.scan(ACCT), ["account-id"]);
  assert.deepEqual(redact.scan(`account ${ACCT} owns it`), ["account-id"]);
  assert.deepEqual(redact.scan(`"id": "${ACCT}"`), ["account-id"]);
  assert.deepEqual(redact.scan(`owned by ${ACCT}.`), ["account-id"]); // ends a sentence
  assert.deepEqual(redact.scan(`owned by ${ACCT}. Next`), ["account-id"]);
  assert.deepEqual(redact.scan(`${ACCT}\n${ACCT2}`), ["account-id"]);
});

test("account-id false positives stay clean (DD-26 boundaries)", () => {
  assert.deepEqual(redact.scan(`"${ACCT}.000"`), []); // a quantity with a fraction
  assert.deepEqual(redact.scan(`${ACCT}.5`), []);
  assert.deepEqual(redact.scan(`3.${ACCT}`), []); // fraction of a decimal
  assert.deepEqual(redact.scan(THIRTEEN), []); // 13-digit total
  assert.deepEqual(redact.scan(`total ${THIRTEEN}.00`), []);
  assert.deepEqual(redact.scan(`x_${ACCT}`), []);
  assert.deepEqual(redact.scan(`${ACCT}_x`), []);
  assert.deepEqual(redact.scan("12345678901"), []); // 11 digits
});

test("arn: any partition string, the whole ARN is one class here, account inside adds account-id", () => {
  assert.deepEqual(redact.scan(arnOf("aws", "s3", "", "", "bucket-name")), ["arn"]);
  assert.deepEqual(redact.scan(arnOf("aws-cn", "iam", "", "", "role/x")), ["arn"]);
  assert.deepEqual(redact.scan(arnOf("aws-us-gov", "kms", "us-gov-west-1", "", "key/k")), ["arn"]);
  // FR-11 scenario "Gate catches a leak": arn + account-id
  assert.deepEqual(redact.scan(arnOf("aws", "iam", "", ACCT, "user/x")), ["account-id", "arn"]);
  // not an ARN: a word that merely ends in "arn", or "arn" without a partition
  assert.deepEqual(redact.scan("learn:basics: a lesson"), []);
  assert.deepEqual(redact.scan("warn: careful"), []);
  assert.deepEqual(redact.scan("arn is short for a name"), []);
});

test("access-key: AKIA/ASIA + 16 with word boundaries", () => {
  assert.deepEqual(redact.scan("key " + "AKIA" + "ABCDEFGH01234567"), ["access-key"]);
  assert.deepEqual(redact.scan("key=" + "ASIA" + "ABCDEFGH01234567" + ";"), ["access-key"]);
  assert.deepEqual(redact.scan("AKIA" + "ABCDEFGH0123456"), []); // 15 chars
  assert.deepEqual(redact.scan("AKIA" + "ABCDEFGH01234567" + "8"), []); // 17 chars, no boundary
  assert.deepEqual(redact.scan("XAKIA" + "ABCDEFGH01234567"), []);
  assert.deepEqual(redact.scan("AKIB" + "ABCDEFGH01234567"), []);
});

test("secret-key: 40 base64 chars adjacent to a key word, either order", () => {
  const v = base64(40);
  assert.equal(v.length, 40);
  assert.deepEqual(redact.scan(`aws_secret_access_key = ${v}`), ["secret-key"]);
  assert.deepEqual(redact.scan(`"SecretAccessKey": "${v}"`), ["secret-key"]);
  assert.deepEqual(redact.scan(`${v} is the secret`), ["secret-key"]);
  assert.deepEqual(redact.scan(`${v} in a sentence with no key word`), []);
  assert.deepEqual(redact.scan(`secret ${base64(39)}`), []); // 39 chars
  assert.deepEqual(redact.scan(`secret ${base64(41)}`), []); // 41 chars: not a 40-char token
  assert.deepEqual(redact.scan("the secret is kept in a vault"), []);
});

test("session-token: keyword + long token, and the well-known token prefixes", () => {
  const tok = base64(40).repeat(3);
  assert.deepEqual(redact.scan(`AWS_SESSION_TOKEN=${tok}`), ["session-token"]);
  assert.deepEqual(redact.scan(`"SessionToken": "${tok}"`), ["session-token"]);
  assert.deepEqual(redact.scan(`x-amz-security-token: ${tok}`), ["session-token"]);
  assert.deepEqual(redact.scan(["IQoJb3Jp", "Z2luX2Vj"].join("") + "abcdefghijklmnopqrstuvwxyz0123"), ["session-token"]);
  assert.deepEqual(redact.scan("session token expired, retry"), []);
  assert.deepEqual(redact.scan("SessionToken: short"), []);
});

test("physical-id: prefix + 8 or 17 lowercase hex, db- + 26 uppercase alphanumerics", () => {
  for (const prefix of ["vpc", "subnet", "sg", "vpce", "i", "eni"]) {
    assert.deepEqual(redact.scan(`${prefix}-${hex(8)}`), ["physical-id"], `${prefix}-8`);
    assert.deepEqual(redact.scan(`${prefix}-${hex(17)}`), ["physical-id"], `${prefix}-17`);
  }
  assert.deepEqual(redact.scan(`db-${upper26}`), ["physical-id"]);
  assert.deepEqual(redact.scan(`id: "${"vpc"}-${hex(17)}",`), ["physical-id"]);
});

test("physical-id false positives stay clean (db-cafe, i-love, wrong lengths, boundaries)", () => {
  assert.deepEqual(redact.scan("db-cafe"), []);
  assert.deepEqual(redact.scan("i-love"), []);
  assert.deepEqual(redact.scan("db-cafe-pool and i-love-it"), []);
  assert.deepEqual(redact.scan(`i-${hex(9)}`), []); // 9 hex: neither 8 nor 17
  assert.deepEqual(redact.scan(`vpc-${hex(16)}`), []);
  assert.deepEqual(redact.scan(`vpc-${hex(17)}x`), []); // followed by alphanumeric
  assert.deepEqual(redact.scan(`my-vpc-${hex(8)}`), []); // preceded by [A-Za-z0-9-]
  assert.deepEqual(redact.scan(`xi-${hex(8)}`), []);
  assert.deepEqual(redact.scan(`db-${upper26.toLowerCase()}`), []); // lowercase db- id
  assert.deepEqual(redact.scan(`db-${upper26}Z`), []); // 27
  assert.deepEqual(redact.scan(`i-${hex(8).toUpperCase()}`), []); // uppercase hex
});

test("email: local@domain.tld", () => {
  assert.deepEqual(redact.scan("write to someone@example.com today"), ["email"]);
  assert.deepEqual(redact.scan("first.last+tag@mail.example.org"), ["email"]);
  assert.deepEqual(redact.scan("npm install pkg@latest"), []);
  assert.deepEqual(redact.scan("@scope/package and x@1.2.3"), []);
});

test("scan returns sorted, unique classes; empty for clean text and for non-strings of no content", () => {
  const text = [
    "b@example.com",
    "a@example.com",
    ACCT,
    ACCT2,
    "vpc-" + hex(8),
    "i-" + hex(8),
  ].join(" ");
  assert.deepEqual(redact.scan(text), ["account-id", "email", "physical-id"]);
  assert.deepEqual(redact.scan("a perfectly clean line, 0.0450000000 per request"), []);
  assert.deepEqual(redact.scan(""), []);
  assert.throws(() => redact.scan(42), TypeError);
});

test("scan is repeatable (no regex lastIndex state leaks between calls)", () => {
  for (let i = 0; i < 4; i++) assert.deepEqual(redact.scan(`id ${ACCT}`), ["account-id"]);
});

test("scrub: account number becomes <redacted:account> (FR-11 scenario 1)", () => {
  assert.equal(redact.scrub(`owner ${ACCT}`), "owner <redacted:account>");
  assert.equal(redact.scrub(`${ACCT} and ${ACCT2}`), "<redacted:account> and <redacted:account>");
});

test("scrub: other classes use their class name; whole ARN goes, its account with it", () => {
  assert.equal(redact.scrub(`at ${arnOf("aws", "iam", "", ACCT, "user/x")} now`), "at <redacted:arn> now");
  assert.equal(redact.scrub("mail someone@example.com"), "mail <redacted:email>");
  assert.equal(redact.scrub("key " + "AKIA" + "ABCDEFGH01234567"), "key <redacted:access-key>");
  assert.equal(redact.scrub(`in vpc-${hex(8)} and db-${upper26}`), "in <redacted:physical-id> and <redacted:physical-id>");
  assert.equal(redact.scrub("db-cafe stays"), "db-cafe stays");
});

test("scrub output always passes scan; mixed fixture across every class", () => {
  const tok = base64(40).repeat(3);
  const mixed = [
    `acct ${ACCT}`,
    arnOf("aws", "iam", "", ACCT2, "role/r"),
    "AKIA" + "ABCDEFGH01234567",
    `aws_secret_access_key = ${base64(40)}`,
    `AWS_SESSION_TOKEN=${tok}`,
    `vpc-${hex(17)}`,
    `db-${upper26}`,
    "someone@example.com",
  ].join("\n");
  assert.deepEqual(redact.scan(mixed), [
    "access-key",
    "account-id",
    "arn",
    "email",
    "physical-id",
    "secret-key",
    "session-token",
  ]);
  assert.deepEqual(redact.scan(redact.scrub(mixed)), []);
});

test("scrub walks arrays and plain objects, leaves other values alone", () => {
  const out = redact.scrub({ a: [`id ${ACCT}`, 7, null, true], b: { c: "someone@example.com", d: "ok" } });
  assert.deepEqual(out, { a: ["id <redacted:account>", 7, null, true], b: { c: "<redacted:email>", d: "ok" } });
  assert.equal(redact.scrub(12), 12);
});

test("CLASSES lists the seven DD-26 classes", () => {
  assert.deepEqual([...redact.CLASSES].sort(), [
    "access-key",
    "account-id",
    "arn",
    "email",
    "physical-id",
    "secret-key",
    "session-token",
  ]);
});

// DD-26 (amended 2026-12-01): a comma never shields a 12-digit run; scan and scrub share one pattern.
const COMMA_FIXTURES = {
  "trailing comma": `${ACCT},`,
  "leading comma": `1,${ACCT}`,
  "JSON field": `{"AccountId": ${ACCT}, "Name": "x"}`,
  "compact JSON array": `[${ACCT},${ACCT2}]`,
  "comma-space list": `${ACCT}, ${ACCT2}`,
};

for (const [name, text] of Object.entries(COMMA_FIXTURES)) {
  test(`account-id: comma never shields a run (${name}): scan flags it`, () => {
    assert.deepEqual(redact.scan(text), ["account-id"]);
  });
  test(`account-id: comma never shields a run (${name}): scrub removes every run, scan(scrub(x)) is clean`, () => {
    const out = redact.scrub(text);
    assert.ok(out.includes("<redacted:account>"));
    assert.ok(!out.includes(ACCT) && !out.includes(ACCT2));
    assert.deepEqual(redact.scan(out), []);
  });
}

test("account-id: scrub of a compact JSON array keeps the JSON shape", () => {
  assert.equal(redact.scrub(`[${ACCT},${ACCT2}]`), "[<redacted:account>,<redacted:account>]");
});
