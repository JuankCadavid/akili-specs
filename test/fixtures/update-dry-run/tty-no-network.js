"use strict";

// @akili-spec bugfix/update-dry-run
//
// Loaded with --require into the CLI under test. https.get only appends the URL
// to STUB_NET_LOG and fails, so the registry is never reached; with STUB_TTY set
// stdout reads as a terminal, which turns the startup version check on.

const fs = require("fs");
const https = require("https");
const { EventEmitter } = require("events");

if (process.env.STUB_TTY) Object.defineProperty(process.stdout, "isTTY", { value: true, configurable: true });

https.get = (url) => {
  fs.appendFileSync(process.env.STUB_NET_LOG, String(url) + "\n");
  const req = new EventEmitter();
  req.destroy = () => {};
  process.nextTick(() => req.emit("error", new Error("stubbed")));
  return req;
};
