"use strict";
// @akili-spec changes/model-routing-remote-sync
// `node -r` preload for the update-check test: a terminal on stdout, and an
// https.get that records the URL in $AKILI_TEST_HTTPS_LOG and never connects.
const fs = require("fs");
const { EventEmitter } = require("events");

process.stdout.isTTY = true;
require("https").get = (url) => {
  fs.appendFileSync(process.env.AKILI_TEST_HTTPS_LOG, `${url}\n`);
  const req = new EventEmitter();
  req.destroy = () => {};
  process.nextTick(() => req.emit("error", new Error("blocked")));
  return req;
};
