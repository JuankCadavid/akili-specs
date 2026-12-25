"use strict";
// @akili-spec changes/model-routing-remote-sync
// Chooses the registry a run uses: packaged, cached or remote (design §5-§7).
// resolveRegistry never rejects, prints nothing and leaves no handle open.

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { validateRegistry, compareRegistries, mergeRegistry } = require("./model-registry");
const { MAX_BYTES, urlAllowed } = require("./registry-fetch");

const DEFAULT_URL = "https://akili.com.co/methodology/model-routing.json";
const URL_ENV = "AKILI_MODEL_REGISTRY_URL";
const OFFLINE_ENV = "AKILI_OFFLINE";
const CACHE_FILE = ".akili-specs-model-registry.json";
const DEADLINE_MS = 4000;
const CHILD = path.join(__dirname, "registry-fetch.js");
const MAX_OUTPUT = 6 * MAX_BYTES + 1024; // JSON escaping grows a body up to six times
const MAX_CACHE_FILE = MAX_BYTES + 512; // the registry plus the cache envelope

const isOffline = (flag, env) => Boolean(flag) || !["", "0", "false"].includes(env[OFFLINE_ENV] || "");

// Runs the child; resolves to {body} or {reason}. SIGKILL: nothing else ends a
// child blocked in a DNS lookup.
function fetchRemote(url, userAgent, deadlineMs) {
  return new Promise((resolve) => {
    let child = null;
    let timer = null;
    const settle = (result) => {
      clearTimeout(timer);
      if (child) {
        child.kill("SIGKILL");
        child.stdin?.destroy();
        child.stdout?.destroy();
        child.unref();
      }
      resolve(result);
    };
    const failed = () => settle({ reason: "fetch failed" });
    try {
      child = spawn(process.execPath, [CHILD], { stdio: ["pipe", "pipe", "ignore"], windowsHide: true });
      child.on("error", failed);
      const chunks = [];
      let size = 0;
      child.stdout?.on("error", failed);
      child.stdout?.on("data", (chunk) => {
        size += chunk.length;
        if (size > MAX_OUTPUT) return settle({ reason: "response too large" });
        chunks.push(chunk);
      });
      child.on("close", () => {
        try {
          const { body, reason } = JSON.parse(Buffer.concat(chunks).toString("utf8"));
          if (typeof body === "string") return settle({ body });
          if (typeof reason === "string") return settle({ reason });
        } catch {
          /* not the one JSON line we expect */
        }
        failed();
      });
      timer = setTimeout(() => settle({ reason: `timed out after ${deadlineMs / 1000} s` }), deadlineMs);
      child.stdin?.on("error", () => {}); // EPIPE: the child's end is reported by "close"
      child.stdin?.end(`${JSON.stringify({ url, userAgent, deadlineMs })}\n`);
    } catch {
      failed();
    }
  });
}

// A remote body or a cached registry: {registry} when usable, else {reason}.
function parseRegistry(text) {
  let registry;
  try {
    registry = JSON.parse(text);
  } catch {
    return { reason: "invalid JSON" };
  }
  const [problem] = validateRegistry(registry);
  return problem ? { reason: `invalid registry: ${problem}` } : { registry };
}

// The cached registry for this URL, or null.
function readCache(cachePath, urlSha256) {
  try {
    const stat = fs.statSync(cachePath); // a pipe or device would block the read
    if (!stat.isFile() || stat.size > MAX_CACHE_FILE) return null;
    const entry = JSON.parse(fs.readFileSync(cachePath, "utf8"));
    if (entry.urlSha256 !== urlSha256) return null;
    const text = JSON.stringify(entry.registry);
    return Buffer.byteLength(text) > MAX_BYTES ? null : parseRegistry(text).registry || null;
  } catch {
    return null; // missing or damaged is the same as no cache
  }
}

// Origin and path only. Null for anything but http(s): elsewhere the "path"
// can hold a password.
function displayUrl(url) {
  try {
    const { protocol, origin, pathname } = new URL(url);
    return protocol === "https:" || protocol === "http:" ? origin + pathname : null;
  } catch {
    return null;
  }
}

// Ties keep the earlier candidate, so the order given is the tie order.
const newest = (candidates) =>
  candidates.reduce((best, next) => (compareRegistries(next.registry, best.registry) > 0 ? next : best));

async function resolveRegistry({ packaged, flagUrl, env, offline, cachePath, writeFile, userAgent, deadlineMs = DEADLINE_MS }) {
  const result = (winner, url, remote, reason) => {
    const registry = winner.source === "packaged" ? packaged : mergeRegistry(packaged, winner.registry);
    const { revision, updatedAt } = registry;
    return { registry, report: { source: winner.source, revision, updatedAt, url, remote, reason } };
  };
  const local = { source: "packaged", registry: packaged };
  if (isOffline(offline, env)) return result(local, null, "offline", "offline");

  // An empty flag is a disallowed URL; an empty variable counts as unset.
  const url = flagUrl ?? (env[URL_ENV] || DEFAULT_URL);
  const fetched = urlAllowed(url, url) ? await fetchRemote(url, userAgent, deadlineMs) : { reason: "URL not allowed" };
  const remote = fetched.reason ? fetched : parseRegistry(fetched.body);

  const urlSha256 = crypto.createHash("sha256").update(url).digest("hex");
  const cached = readCache(cachePath, urlSha256);
  const candidates = [local];
  if (remote.registry) candidates.push({ source: "remote", registry: remote.registry });
  if (cached) candidates.push({ source: "cache", registry: cached });
  const winner = newest(candidates);

  if (remote.registry && (!cached || compareRegistries(cached, remote.registry) <= 0)) {
    try {
      const entry = { urlSha256, fetchedAt: new Date().toISOString(), registry: remote.registry };
      await writeFile(cachePath, JSON.stringify(entry));
    } catch {
      /* a cache we cannot write only costs the next fallback */
    }
  }

  const shown = displayUrl(url);
  if (!remote.registry) return result(winner, shown, "failed", remote.reason);
  if (winner.source === "remote") return result(winner, shown, "used", null);
  return result(winner, shown, "not-newer", "remote is not newer");
}

function formatReport({ source, revision, updatedAt, remote, reason }) {
  const line = `registry: ${source} · revision ${revision} · ${updatedAt}`;
  return remote === "used" ? line : `${line} (${reason})`;
}

module.exports = { DEFAULT_URL, URL_ENV, OFFLINE_ENV, CACHE_FILE, DEADLINE_MS, isOffline, resolveRegistry, formatReport };
