"use strict";
// @akili-spec changes/model-routing-remote-sync
// An HTTPS server on 127.0.0.1 with a throwaway self-signed certificate for
// `remote.test`. The key is made at test time in the caller's scratch dir.
const fs = require("fs");
const https = require("https");
const path = require("path");
const { spawnSync } = require("child_process");

// -> { key, cert, certPath }, or { skip } when openssl cannot make one.
function makeCertificate(dir) {
  const file = (name) => path.join(dir, name);
  fs.writeFileSync(file("cert.cnf"), [
    "[req]", "prompt = no", "distinguished_name = dn", "x509_extensions = ext",
    "[dn]", "CN = remote.test",
    "[ext]", "subjectAltName = DNS:remote.test", "basicConstraints = critical,CA:TRUE", "",
  ].join("\n"));
  const r = spawnSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-sha256", "-days", "2",
    "-config", file("cert.cnf"), "-keyout", file("key.pem"), "-out", file("cert.pem")], { encoding: "utf8", timeout: 20000 });
  if (r.error) return { skip: `openssl cannot run (${r.error.code})` };
  if (r.status !== 0) return { skip: `openssl made no certificate (exit ${r.status})` };
  return { key: fs.readFileSync(file("key.pem")), cert: fs.readFileSync(file("cert.pem")), certPath: file("cert.pem") };
}

const createServer = ({ key, cert }, handler) => https.createServer({ key, cert }, handler);

module.exports = { makeCertificate, createServer };
