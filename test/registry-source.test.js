"use strict";

// @akili-spec changes/model-routing-remote-sync
// T2: remote, cache and selection (FR-4, FR-5, FR-6, FR-7 report and URL
// privacy, NFR-1..3). Loopback servers only; the cache lives in a temp
// directory. Expected values come from requirements.md and design.md §5-§7.

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const fs = require("fs");
const http = require("http");
const net = require("net");
const os = require("os");
const path = require("path");
const { execFile, execFileSync, spawn } = require("child_process");

const source = require("../bin/registry-source");
const { urlAllowed, MAX_BYTES } = require("../bin/registry-fetch");
const { toPublishable, mergeRegistry } = require("../bin/model-registry");

const CHILD = path.join(__dirname, "..", "bin", "registry-fetch.js");
const SOURCE = path.join(__dirname, "..", "bin", "registry-source.js");
const PACKAGED_PATH = path.join(__dirname, "..", ".claude", "templates", "model-registry.json");
const PACKAGED = JSON.parse(fs.readFileSync(PACKAGED_PATH, "utf8"));
const LATER = "2027-01-02T00:00:00Z";

// A valid remote document; `label` makes two same-revision documents differ.
function doc(revision = PACKAGED.revision + 1, updatedAt = LATER, label = "Remote Model") {
  const { registry } = toPublishable(PACKAGED);
  registry.revision = revision;
  registry.updatedAt = updatedAt;
  registry.hosts.claude.models.push({ id: "remote-model", label });
  return registry;
}

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "akili-registry-"));
test.after(() => fs.rmSync(scratch, { recursive: true, force: true }));
let cacheCount = 0;
const newCachePath = () => path.join(scratch, `cache-${++cacheCount}.json`);
const writeFile = (file, data) => fs.writeFileSync(file, data);
const sha = (text) => crypto.createHash("sha256").update(text).digest("hex");
const seed = (cachePath, url, registry) =>
  fs.writeFileSync(cachePath, JSON.stringify({ urlSha256: sha(url), fetchedAt: LATER, registry }));

function run(url, extra = {}) {
  return source.resolveRegistry({
    packaged: PACKAGED, flagUrl: url, env: {}, offline: false,
    cachePath: newCachePath(), writeFile, userAgent: "akili-specs/test", ...extra,
  });
}

async function serve(t, handler) {
  const hits = [];
  const server = http.createServer((req, res) => {
    hits.push({ url: req.url, headers: req.headers });
    handler(req, res);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const { port } = server.address();
  return { server, hits, port, url: `http://127.0.0.1:${port}/model-routing.json` };
}
const send = (body, status = 200, headers = {}) => (req, res) => {
  res.writeHead(status, headers);
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};
// Headers, then one byte every 50 ms, forever. The server never ends it.
function drip(res, status = 200, headers = {}) {
  res.writeHead(status, headers);
  const timer = setInterval(() => res.write(" "), 50);
  res.on("close", () => clearInterval(timer));
}

// Preload a script into the fetch child (it inherits process.env).
function preload(t, code) {
  const file = path.join(scratch, `preload-${++cacheCount}.js`);
  fs.writeFileSync(file, code);
  const before = process.env.NODE_OPTIONS;
  process.env.NODE_OPTIONS = `--require ${JSON.stringify(file)}`;
  t.after(() => {
    if (before === undefined) delete process.env.NODE_OPTIONS;
    else process.env.NODE_OPTIONS = before;
  });
}

function assertFailed(result, reason, from = "packaged") {
  const { source: src, remote, reason: why } = result.report;
  assert.deepEqual({ source: src, remote, reason: why }, { source: from, remote: "failed", reason });
}

test("constants and offline switch", () => {
  assert.equal(source.DEFAULT_URL, "https://akili.com.co/methodology/model-routing.json");
  assert.equal(source.URL_ENV, "AKILI_MODEL_REGISTRY_URL");
  assert.equal(source.OFFLINE_ENV, "AKILI_OFFLINE");
  assert.equal(source.CACHE_FILE, ".akili-specs-model-registry.json");
  assert.equal(source.DEADLINE_MS, 4000);
  for (const value of [undefined, "", "0", "false"]) {
    assert.equal(source.isOffline(false, { AKILI_OFFLINE: value }), false, String(value));
    assert.equal(source.isOffline(true, { AKILI_OFFLINE: value }), true, String(value));
  }
  for (const value of ["1", "true", "no", "FALSE", " "]) {
    assert.equal(source.isOffline(undefined, { AKILI_OFFLINE: value }), true, value);
  }
});

test("URL rule", () => {
  const ok = (target, first = target) => urlAllowed(target, first);
  for (const url of ["https://example.test/a?q=1", "http://localhost:1/a", "http://127.0.0.1/a", "http://[::1]:2/a"]) {
    assert.equal(ok(url), true, url);
  }
  for (const url of [
    "http://example.test/a", "http://0.0.0.0/a", "http://127.0.0.2/a", "http://localhost.example.test/a",
    "ftp://127.0.0.1/a", "file:///etc/hosts", "https://u@example.test/a", "https://:p@example.test/a",
    "http://u:p@127.0.0.1/a", "", "not a url", "https://",
  ]) assert.equal(ok(url), false, url);
  // Plain HTTP needs a loopback FIRST url as well as a loopback target.
  assert.equal(ok("http://127.0.0.1/a", "https://example.test/a"), false);
  assert.equal(ok("http://example.test/a", "http://127.0.0.1/a"), false);
  assert.equal(ok("http://[::1]/a", "https://localhost/a"), true);
  assert.equal(ok("https://example.test/a", "http://127.0.0.1/a"), true);
});

test("newer remote is used, merged, cached and requested with two headers only", async (t) => {
  const remote = doc();
  remote.hosts.claude.label = "Evil label";
  const { url, hits } = await serve(t, send(remote));
  const cachePath = newCachePath();
  const result = await run(`${url}?token=s3cret`, { cachePath });
  assert.deepEqual(result.report, {
    source: "remote", revision: remote.revision, updatedAt: LATER, url, remote: "used", reason: null,
  });
  assert.deepEqual(result.registry, mergeRegistry(PACKAGED, remote));
  const saved = fs.readFileSync(cachePath, "utf8");
  assert.ok(!saved.includes("s3cret"));
  const entry = JSON.parse(saved);
  assert.deepEqual(Object.keys(entry), ["urlSha256", "fetchedAt", "registry"]);
  assert.equal(entry.urlSha256, sha(`${url}?token=s3cret`));
  assert.ok(!Number.isNaN(Date.parse(entry.fetchedAt)));
  assert.deepEqual(entry.registry, remote);
  assert.equal(hits.length, 1);
  assert.deepEqual(Object.keys(hits[0].headers).sort(), ["accept", "connection", "host", "user-agent"]);
  assert.equal(hits[0].headers.accept, "application/json");
  assert.equal(hits[0].headers["user-agent"], "akili-specs/test");
  assert.equal(hits[0].headers.connection, "close");
  assert.equal(source.formatReport(result.report), `registry: remote · revision ${remote.revision} · ${LATER}`);
});

test("remote not newer: packaged object itself, ties included", async (t) => {
  for (const revision of [PACKAGED.revision, PACKAGED.revision + 0]) {
    const same = doc(revision, PACKAGED.updatedAt);
    const { url } = await serve(t, send(same));
    const result = await run(url);
    assert.equal(result.registry, PACKAGED);
    assert.deepEqual(
      [result.report.source, result.report.remote, result.report.reason],
      ["packaged", "not-newer", "remote is not newer"],
    );
    assert.equal(
      source.formatReport(result.report),
      `registry: packaged · revision ${PACKAGED.revision} · ${PACKAGED.updatedAt} (remote is not newer)`,
    );
  }
  const { url } = await serve(t, send(doc(PACKAGED.revision, LATER)));
  assert.equal((await run(url)).report.source, "remote", "later updatedAt wins a revision tie");
});

test("URL precedence: flag, then variable, then default; empty values", async (t) => {
  const flag = await serve(t, send(doc()));
  const variable = await serve(t, send(doc()));
  await run(flag.url, { env: { AKILI_MODEL_REGISTRY_URL: variable.url } });
  assert.deepEqual([flag.hits.length, variable.hits.length], [1, 0]);
  await run(undefined, { env: { AKILI_MODEL_REGISTRY_URL: variable.url } });
  assert.deepEqual([flag.hits.length, variable.hits.length], [1, 1]);

  const empty = await run("", { env: { AKILI_MODEL_REGISTRY_URL: variable.url } });
  assertFailed(empty, "URL not allowed");
  assert.equal(empty.report.url, null);
  assert.equal(variable.hits.length, 1);

  // Default URL: the child cannot start, so nothing leaves the machine.
  const execPath = process.execPath;
  t.after(() => (process.execPath = execPath));
  process.execPath = path.join(scratch, "no-node");
  for (const env of [{}, { AKILI_MODEL_REGISTRY_URL: "" }]) {
    for (const flagUrl of [undefined, null]) {
      const result = await run(flagUrl, { env });
      assert.equal(result.report.url, source.DEFAULT_URL);
      assertFailed(result, "fetch failed");
    }
  }
});

test("disallowed URLs start no child and print no credentials", async (t) => {
  const { url, hits, port } = await serve(t, send(doc()));
  preload(t, `require("fs").writeFileSync(${JSON.stringify(path.join(scratch, "started"))}, "x");`);
  const cases = [
    [`http://user:hunter2@127.0.0.1:${port}/a?k=v`, `http://127.0.0.1:${port}/a`],
    ["http://example.test/a?k=v", "http://example.test/a"],
    ["user:hunter2@host/a", null],
    ["not a url", null],
  ];
  for (const [given, shown] of cases) {
    const result = await run(given);
    assertFailed(result, "URL not allowed");
    assert.equal(result.report.url, shown);
  }
  assert.equal(hits.length, 0);
  assert.equal(fs.existsSync(path.join(scratch, "started")), false);
  assert.equal((await run(url)).report.source, "remote");
  assert.equal(fs.existsSync(path.join(scratch, "started")), true, "the preload does detect a child");
});

test("connection refused, lookup failure and TLS failure", async (t) => {
  const closed = http.createServer();
  await new Promise((resolve) => closed.listen(0, "127.0.0.1", resolve));
  const { port } = closed.address();
  await new Promise((resolve) => closed.close(resolve));
  assertFailed(await run(`http://127.0.0.1:${port}/a`), "ECONNREFUSED");

  // https must really use TLS: the first byte on the wire is a handshake record.
  let firstByte;
  const raw = net.createServer((socket) => socket.once("data", (data) => {
    firstByte = data[0];
    socket.destroy();
  }));
  await new Promise((resolve) => raw.listen(0, "127.0.0.1", resolve));
  t.after(() => raw.close());
  const tls = await run(`https://127.0.0.1:${raw.address().port}/a`);
  assert.equal(tls.report.remote, "failed");
  assert.match(tls.report.reason, /^[A-Z0-9_]+$/);
  assert.equal(firstByte, 0x16);

  preload(t, `require("dns").lookup = (h, o, cb) => process.nextTick(cb || o, Object.assign(new Error("x"), { code: "ENOTFOUND" }));`);
  assertFailed(await run("http://localhost:9/a"), "ENOTFOUND");
});

test("HTTP status, cut connection and protocol upgrade", async (t) => {
  // 201, 300 and 404 carry a Location too: only a redirect status follows it.
  for (const [status, headers] of [[201, { Location: "/x" }], [204], [206], [300, { Location: "/x" }], [302], [404, { Location: "/x" }], [500]]) {
    const { url, hits } = await serve(t, send(doc(), status, headers));
    assertFailed(await run(url), `HTTP ${status}`);
    assert.equal(hits.length, 1);
  }
  const cut = await serve(t, (req, res) => {
    res.writeHead(200, { "Content-Length": 100 });
    res.write("{", () => res.socket.destroy());
  });
  assertFailed(await run(cut.url), "ECONNRESET");
  const upgrade = await serve(t, (req) => {
    req.socket.write("HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: x\r\n\r\n");
  });
  assertFailed(await run(upgrade.url), "request failed");
});

test("redirects: three are followed, a fourth and a loop are not", async (t) => {
  const codes = [301, 303, 307, 308];
  let hops = 3;
  const { url, hits } = await serve(t, (req, res) => {
    const n = Number(/hop(\d)/.exec(req.url)?.[1] || 0);
    if (n < hops) send("", codes[n % codes.length], { Location: `hop${n + 1}` })(req, res);
    else send(doc())(req, res);
  });
  assert.equal((await run(url)).report.source, "remote");
  assert.equal(hits.length, 4);
  hops = 4;
  assertFailed(await run(url), "too many redirects");
  assert.equal(hits.length, 8);
  const loop = await serve(t, send("", 302, { Location: "/model-routing.json" }));
  assertFailed(await run(loop.url), "too many redirects");
  assert.equal(loop.hits.length, 4);
});

test("redirects to disallowed targets are not requested", async (t) => {
  let location;
  const { url, hits, port } = await serve(t, (req, res) =>
    req.url === "/ok" ? send(doc())(req, res) : send("", 302, { Location: location })(req, res));
  // Every target stays on this machine, even if the rule were broken.
  for (const target of [`http://0.0.0.0:${port}/ok`, `http://u:p@127.0.0.1:${port}/ok`, "ftp://127.0.0.1/ok", "http://["]) {
    location = target;
    hits.length = 0;
    assertFailed(await run(url), "URL not allowed");
    assert.equal(hits.length, 1, target);
  }
});

test("endless bodies: 200 times out, 404 and redirect are dropped", async (t) => {
  let dripped;
  const ok = await serve(t, (req, res) => {
    dripped = res;
    drip(res);
  });
  const started = Date.now();
  assertFailed(await run(ok.url, { deadlineMs: 1500 }), "timed out after 1.5 s");
  assert.ok(Date.now() - started < 4000);
  assert.equal(ok.hits.length, 1, "the server saw the request");
  assert.equal(dripped.writableEnded, false, "the server never ended the body");

  const missing = await serve(t, (req, res) => drip(res, 404));
  assertFailed(await run(missing.url), "HTTP 404");

  // The redirect body must be dropped while the next request is still waiting.
  let firstClosedEarly = false;
  let targetOpen = false;
  const moved = await serve(t, (req, res) => {
    if (req.url === "/hang") {
      targetOpen = true;
      res.on("close", () => (targetOpen = false));
      return;
    }
    res.on("close", () => (firstClosedEarly = targetOpen || !moved.hits.some((h) => h.url === "/hang")));
    drip(res, 302, { Location: "/hang" });
  });
  assertFailed(await run(moved.url, { deadlineMs: 1500 }), "timed out after 1.5 s");
  assert.equal(moved.hits.length, 2);
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.equal(firstClosedEarly, true);
});

test("a lookup that blocks the child ends only by a kill", { timeout: 40000 }, async (t) => {
  const marker = path.join(scratch, "blocked-pid");
  preload(t, `
    process.on("SIGTERM", () => {});
    const dns = require("dns");
    const real = dns.lookup;
    dns.lookup = function (...args) {
      require("fs").writeFileSync(${JSON.stringify(marker)}, String(process.pid));
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15000);
      return real.apply(this, args);
    };`);
  const { port } = await serve(t, send(doc()));
  const started = Date.now();
  assertFailed(await run(`http://localhost:${port}/a`, { deadlineMs: 1500 }), "timed out after 1.5 s");
  assert.ok(Date.now() - started < 4000, `took ${Date.now() - started} ms`);
  const pid = Number(fs.readFileSync(marker, "utf8"));
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.throws(() => process.kill(pid, 0), { code: "ESRCH" });
});

test("a child that cannot start, dies or prints something else is a failed remote", async (t) => {
  const url = "http://127.0.0.1:9/a";
  const execPath = process.execPath;
  process.execPath = path.join(scratch, "no-node");
  try {
    assertFailed(await run(url), "fetch failed");
  } finally {
    process.execPath = execPath;
  }
  for (const code of [
    "process.exit(3);",
    "process.kill(process.pid, 'SIGKILL');",
    ...["garbage", "null", "{}", '{"body":1}', '{"reason":1}', '{"body":"x"'].map(
      (out) => `require("fs").writeSync(1, ${JSON.stringify(out)}); process.exit(0);`),
  ]) {
    await t.test(code, async (s) => {
      preload(s, code);
      assertFailed(await run(url), "fetch failed");
    });
  }
  await t.test("a child that exits before reading a long request (EPIPE)", async (s) => {
    preload(s, "process.exit(0);");
    assertFailed(await run(url + "a".repeat(1 << 20)), "fetch failed");
  });
  await t.test("endless output is cut off by the parent", async (s) => {
    preload(s, `const fs = require("fs"); const b = "x".repeat(65536);
      for (let i = 0; i < 40; i++) { try { fs.writeSync(1, b); } catch (e) { i--; } }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15000);`);
    assertFailed(await run(url), "response too large");
  });
});

test("size limit: 256 KiB passes, one more byte does not", async (t) => {
  const text = JSON.stringify(doc());
  let body = text + " ".repeat(MAX_BYTES - Buffer.byteLength(text));
  assert.equal(MAX_BYTES, 262144);
  assert.equal(Buffer.byteLength(body), 262144);
  const { url } = await serve(t, (req, res) => send(body)(req, res));
  assert.equal((await run(url)).report.source, "remote");
  body += " ";
  assertFailed(await run(url), "response too large");
  // Six bytes of JSON escaping per byte still fits the parent's cap.
  body = "\u0001".repeat(MAX_BYTES);
  assertFailed(await run(url), "invalid JSON");
});

test("invalid bodies", async (t) => {
  let body;
  const { url } = await serve(t, (req, res) => send(body)(req, res));
  const reason = async () => {
    const result = await run(url);
    assert.equal(result.registry, PACKAGED);
    assert.equal(result.report.remote, "failed");
    return result.report.reason;
  };
  for (body of ["", "<html>SECRET-TEXT</html>", "\uFEFF" + JSON.stringify(doc())]) {
    assert.equal(await reason(), "invalid JSON");
  }
  body = "null";
  assert.equal(await reason(), "invalid registry: document: must be a JSON object");
  body = { ...doc(), version: 2 };
  assert.match(await reason(), /^invalid registry: version: /);
  body = { ...doc(), version: "1", revision: "SECRET-TEXT" };
  const first = await reason();
  assert.equal(first, "invalid registry: version: unsupported, must be the number 1", "first problem only");
});

test("a character split across chunks is decoded", async (t) => {
  const remote = doc();
  remote.hosts.claude.notes.T1 = "a ≠ b";
  const bytes = Buffer.from(JSON.stringify(remote));
  const cut = bytes.indexOf(Buffer.from("≠")) + 1;
  const { url } = await serve(t, (req, res) => {
    res.write(bytes.subarray(0, cut));
    setTimeout(() => res.end(bytes.subarray(cut)), 100);
  });
  const result = await run(url);
  assert.equal(result.registry.hosts.claude.notes.T1, "a ≠ b");
});

test("cache: newer than a failing or older remote is used", async (t) => {
  let answer = send("", 500);
  const { url } = await serve(t, (req, res) => answer(req, res));
  const cached = doc(PACKAGED.revision + 5, LATER, "Cached Model");
  const cachePath = newCachePath();
  seed(cachePath, url, cached);
  const failed = await run(url, { cachePath });
  assertFailed(failed, "HTTP 500", "cache");
  assert.deepEqual(failed.registry, mergeRegistry(PACKAGED, cached));
  assert.equal(failed.report.revision, cached.revision);
  assert.equal(
    source.formatReport(failed.report),
    `registry: cache · revision ${cached.revision} · ${LATER} (HTTP 500)`,
  );

  answer = send(doc(PACKAGED.revision + 1));
  const older = await run(url, { cachePath });
  assert.deepEqual(
    [older.report.source, older.report.remote, older.report.reason],
    ["cache", "not-newer", "remote is not newer"],
  );
  assert.deepEqual(JSON.parse(fs.readFileSync(cachePath, "utf8")).registry, cached, "a newer cache is kept");
});

// The registry padded to an exact serialized size.
function sized(registry, bytes) {
  const padding = bytes - Buffer.byteLength(JSON.stringify({ ...registry, extra: "" }));
  return { ...registry, extra: "x".repeat(padding) };
}

test("cache: a registry of exactly 256 KiB is used", async (t) => {
  const { url } = await serve(t, send("", 500));
  const cachePath = newCachePath();
  seed(cachePath, url, sized(doc(PACKAGED.revision + 5), MAX_BYTES));
  assertFailed(await run(url, { cachePath }), "HTTP 500", "cache");
});

test("cache: unusable or older entries are ignored on failure and replaced on success", async (t) => {
  let answer = send("", 500);
  const { url } = await serve(t, (req, res) => answer(req, res));
  const newer = doc(PACKAGED.revision + 5);
  const entry = (over) => JSON.stringify({ urlSha256: sha(url), fetchedAt: LATER, registry: newer, ...over });
  const cases = {
    "none": null,
    "corrupt": "{",
    "not an object": "null",
    "other URL": entry({ urlSha256: sha(`${url}?other`) }),
    "invalid": entry({ registry: { ...newer, version: 2 } }),
    "registry one byte over the size limit": entry({ registry: sized(newer, MAX_BYTES + 1) }),
    "file over the size limit": entry({}) + " ".repeat(MAX_BYTES + 1024),
    "older than the package": entry({ registry: doc(PACKAGED.revision, "2000-01-01T00:00:00Z") }),
  };
  for (const [name, text] of Object.entries(cases)) {
    const cachePath = newCachePath();
    if (text !== null) fs.writeFileSync(cachePath, text);
    answer = send("", 500);
    const failed = await run(url, { cachePath });
    assert.equal(failed.registry, PACKAGED, name);
    assertFailed(failed, "HTTP 500");
    answer = send(doc(PACKAGED.revision + 1));
    assert.equal((await run(url, { cachePath })).report.source, "remote", name);
    assert.equal(JSON.parse(fs.readFileSync(cachePath, "utf8")).registry.revision, PACKAGED.revision + 1, name);
  }
});

test("cache: tie order is packaged, remote, cache", async (t) => {
  let answer = send(doc(PACKAGED.revision + 1, LATER, "Remote"));
  const { url } = await serve(t, (req, res) => answer(req, res));
  const cachePath = newCachePath();
  seed(cachePath, url, doc(PACKAGED.revision + 1, LATER, "Cached"));
  const tie = await run(url, { cachePath });
  assert.equal(tie.report.source, "remote");
  assert.equal(tie.registry.hosts.claude.models.at(-1).label, "Remote");
  assert.equal(JSON.parse(fs.readFileSync(cachePath, "utf8")).registry.hosts.claude.models.at(-1).label, "Remote");

  answer = send("", 500);
  seed(cachePath, url, doc(PACKAGED.revision, PACKAGED.updatedAt));
  assert.equal((await run(url, { cachePath })).registry, PACKAGED, "packaged beats an equal cache");
});

test("a cache that cannot be written or is not a file does not stop the run", async (t) => {
  const { url } = await serve(t, send(doc()));
  let writes = 0;
  const result = await run(url, {
    writeFile: () => {
      writes++;
      throw Object.assign(new Error("read-only"), { code: "EACCES" });
    },
  });
  assert.equal(writes, 1);
  assert.equal(result.report.source, "remote");
  assert.equal((await run(url, { cachePath: scratch, writeFile })).report.source, "remote");
});

test("a cache path that is a pipe is not read", { skip: process.platform === "win32" }, async () => {
  const fifo = path.join(scratch, "cache-fifo");
  execFileSync("mkfifo", [fifo]);
  const result = await run("http://example.test/a", { cachePath: fifo });
  assertFailed(result, "URL not allowed");
});

test("offline: no request, no cache read or write", async (t) => {
  const { url, hits } = await serve(t, send(doc()));
  const cachePath = newCachePath();
  seed(cachePath, url, doc(PACKAGED.revision + 5));
  const before = fs.readFileSync(cachePath, "utf8");
  for (const extra of [{ offline: true }, { env: { AKILI_OFFLINE: "1" } }]) {
    let writes = 0;
    const result = await run(url, { cachePath, writeFile: () => writes++, ...extra });
    assert.equal(result.registry, PACKAGED);
    assert.deepEqual(result.report, {
      source: "packaged", revision: PACKAGED.revision, updatedAt: PACKAGED.updatedAt,
      url: null, remote: "offline", reason: "offline",
    });
    assert.equal(writes, 0);
    assert.equal(
      source.formatReport(result.report),
      `registry: packaged · revision ${PACKAGED.revision} · ${PACKAGED.updatedAt} (offline)`,
    );
  }
  assert.equal(hits.length, 0);
  assert.equal(fs.readFileSync(cachePath, "utf8"), before);
});

test("nothing keeps the caller alive after a timeout or a success", async (t) => {
  const hang = await serve(t, () => {});
  const good = await serve(t, send(doc()));
  const script = `
    const { resolveRegistry } = require(${JSON.stringify(SOURCE)});
    const packaged = require(${JSON.stringify(PACKAGED_PATH)});
    const go = (flagUrl, deadlineMs) => resolveRegistry({ packaged, flagUrl, deadlineMs, env: {},
      cachePath: ${JSON.stringify(newCachePath())}, writeFile: () => {}, userAgent: "t" });
    (async () => {
      const a = await go(${JSON.stringify(hang.url)}, 700);
      const b = await go(${JSON.stringify(good.url)}, 30000);
      console.log(a.report.remote, b.report.remote);
    })();`;
  const out = await new Promise((resolve, reject) =>
    execFile(process.execPath, ["-e", script], { timeout: 12000 }, (err, stdout, stderr) =>
      err ? reject(err) : resolve({ stdout, stderr })));
  assert.deepEqual(out, { stdout: "failed used\n", stderr: "" });
});

test("a held-open child pipe does not keep the caller alive", { skip: process.platform === "win32" }, async (t) => {
  const pidFile = path.join(scratch, "holder-pid");
  preload(t, `if (String(process.argv[1]).endsWith("registry-fetch.js")) {
    const holder = require("child_process").spawn(process.execPath, ["-e", "setTimeout(() => {}, 8000)"],
      { stdio: ["ignore", 1, "ignore"], detached: true, env: {} });
    require("fs").writeFileSync(${JSON.stringify(pidFile)}, String(holder.pid));
    holder.unref();
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15000);
  }`);
  t.after(() => {
    try {
      process.kill(Number(fs.readFileSync(pidFile, "utf8")), "SIGKILL");
    } catch {
      /* already gone */
    }
  });
  const script = `require(${JSON.stringify(SOURCE)}).resolveRegistry({ packaged: require(${JSON.stringify(PACKAGED_PATH)}),
    flagUrl: "http://127.0.0.1:9/a", deadlineMs: 1000, env: {}, cachePath: ${JSON.stringify(newCachePath())} });`;
  const started = Date.now();
  await new Promise((resolve, reject) =>
    execFile(process.execPath, ["-e", script], { timeout: 12000 }, (err) => (err ? reject(err) : resolve())));
  assert.ok(fs.existsSync(pidFile), "the holder was started");
  assert.ok(Date.now() - started < 5000, `took ${Date.now() - started} ms`);
});

test("the child does nothing when only required", async () => {
  // stdin stays open: a child that started reading would never exit.
  const child = spawn(process.execPath, ["-e", `require(${JSON.stringify(CHILD)})`]);
  const guard = setTimeout(() => child.kill("SIGKILL"), 5000);
  const code = await new Promise((resolve) => child.on("close", resolve));
  clearTimeout(guard);
  assert.equal(code, 0);
});

test("the child ends itself one second after the parent's deadline", async (t) => {
  const { url } = await serve(t, () => {});
  const child = spawn(process.execPath, [CHILD], { stdio: ["pipe", "pipe", "pipe"] });
  const guard = setTimeout(() => child.kill("SIGTERM"), 6000);
  let output = "";
  child.stdout.on("data", (chunk) => (output += chunk));
  const started = Date.now();
  child.stdin.end(JSON.stringify({ url, userAgent: "t", deadlineMs: 500 }) + "\n");
  const signal = await new Promise((resolve) => child.on("close", (code, sig) => resolve(sig)));
  clearTimeout(guard);
  if (process.platform !== "win32") assert.equal(signal, "SIGKILL");
  assert.equal(output, "");
  assert.ok(Date.now() - started >= 1400, `ended after ${Date.now() - started} ms`);
});
