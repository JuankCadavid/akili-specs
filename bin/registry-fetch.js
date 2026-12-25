"use strict";
// @akili-spec changes/model-routing-remote-sync
// The registry fetch, run as a child process so the parent can always kill it:
// a stuck DNS lookup blocks a thread that even process.exit waits for (design
// DD-3). Reads one JSON line {url, userAgent, deadlineMs} from stdin, does one
// GET, prints one JSON line {"body"} or {"reason"}. A reason never holds text
// taken from a response.

const http = require("http");
const https = require("https");

const MAX_BYTES = 256 * 1024;
const MAX_REDIRECTS = 3;
const REDIRECT_STATUSES = [301, 302, 303, 307, 308];
const LOOPBACK_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

// HTTPS, or plain HTTP from a loopback first URL to a loopback target.
function urlAllowed(target, first) {
  let url, origin;
  try {
    url = new URL(target);
    origin = new URL(first);
  } catch {
    return false;
  }
  if (url.username || url.password) return false;
  if (url.protocol === "https:") return true;
  return url.protocol === "http:" && LOOPBACK_HOSTS.includes(url.hostname) && LOOPBACK_HOSTS.includes(origin.hostname);
}

// One hop. `done` keeps only its first call.
function get(url, first, userAgent, redirects, done) {
  let answered = false;
  const failed = (err) => {
    const code = err && err.code;
    done({ reason: typeof code === "string" && /^[A-Z0-9_]+$/.test(code) ? code : "request failed" });
  };
  const onResponse = (res) => {
    answered = true;
    const { statusCode, headers } = res;
    if (REDIRECT_STATUSES.includes(statusCode) && headers.location !== undefined) {
      res.destroy();
      if (redirects === MAX_REDIRECTS) return done({ reason: "too many redirects" });
      let next = null;
      try {
        next = new URL(headers.location, url);
      } catch {
        /* a Location that cannot be parsed is not allowed */
      }
      if (!urlAllowed(next, first)) return done({ reason: "URL not allowed" });
      return get(next, first, userAgent, redirects + 1, done);
    }
    if (statusCode !== 200) {
      done({ reason: `HTTP ${statusCode}` });
      return res.destroy();
    }
    res.on("error", failed); // a body cut short
    const chunks = [];
    let size = 0;
    res.on("data", (chunk) => {
      size += chunk.length;
      if (size <= MAX_BYTES) return chunks.push(chunk);
      done({ reason: "response too large" });
      res.destroy();
    });
    // Decoded once, so a character split across chunks survives.
    res.on("end", () => done({ body: Buffer.concat(chunks).toString("utf8") }));
  };
  try {
    const client = url.protocol === "https:" ? https : http;
    const headers = { Accept: "application/json", "User-Agent": userAgent };
    const req = client.get(url, { agent: false, headers }, onResponse);
    req.on("error", failed);
    req.on("close", () => answered || done({ reason: "request failed" })); // e.g. an unwanted 101
  } catch (err) {
    failed(err);
  }
}

function main() {
  const input = [];
  process.stdin.on("data", (chunk) => input.push(chunk));
  process.stdin.on("end", () => {
    const { url, userAgent, deadlineMs } = JSON.parse(Buffer.concat(input).toString("utf8"));
    // The parent kills at its deadline; this covers a parent that died.
    setTimeout(() => process.kill(process.pid, "SIGKILL"), deadlineMs + 1000);
    let sent = false;
    get(new URL(url), url, userAgent, 0, (result) => {
      if (sent) return;
      sent = true;
      process.stdout.write(`${JSON.stringify(result)}\n`, () => process.exit(0));
    });
  });
}

if (require.main === module) main();

module.exports = { MAX_BYTES, urlAllowed };
