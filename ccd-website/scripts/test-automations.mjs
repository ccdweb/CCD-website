// End-to-end check of the form automations against the REAL built site.
// Starts fake "Resend" and "webhook" servers, starts `next start`, posts forms,
// and checks who got what. Run after a build:  npm run test:automations
import http from "node:http";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";

const got = []; // everything the fake services received
const fake = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const json = body ? JSON.parse(body) : {};
    got.push({ path: req.url, json });
    if (req.url === "/emails" && json.to?.[0] === "bad@fail.test") { res.statusCode = 500; return res.end("no"); }
    res.end("{}");
  });
});
await new Promise((r) => fake.listen(4777, r));

const env = {
  ...process.env,
  PORT: "3999",
  RESEND_API_KEY: "test",
  RESEND_API_URL: "http://localhost:4777",
  FORM_EMAIL_TO: "a@ccd.test, bad@fail.test, b@ccd.test",
  FORM_WEBHOOK_URL: "http://localhost:4777/hook",
};
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3999"], { env, stdio: "ignore" });
const post = (type, payload) =>
  fetch("http://localhost:3999/api/submit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, payload }) });

try {
  for (let i = 0; i < 60; i++) { try { await fetch("http://localhost:3999/"); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }

  // 1. contact form: every good recipient emailed, one bad address does not block, webhook fired
  let r = await post("contact", { first: "Dana", last: "Reed", email: "dana@example.org", topic: "Tool Bank", message: "Hello" });
  assert.equal((await r.json()).ok, true, "contact accepted even though one recipient failed");
  const mails = got.filter((g) => g.path === "/emails");
  const to = mails.map((m) => m.json.to[0]).sort();
  assert.deepEqual(to, ["a@ccd.test", "b@ccd.test", "bad@fail.test"], "one email per recipient");
  assert(mails.every((m) => m.json.reply_to === "dana@example.org"), "reply goes to the sender");
  const hook = got.find((g) => g.path === "/hook");
  assert(hook && hook.json.form === "contact" && hook.json.first === "Dana", "webhook got the submission");

  // 2. bots are ignored, nothing is sent
  got.length = 0;
  r = await post("contact", { first: "x", email: "x@x.org", message: "m", website: "http://spam" });
  assert.equal((await r.json()).stored, false);
  assert.equal(got.length, 0, "honeypot sends nothing");

  // 3. unknown form type is rejected
  r = await post("hack", {});
  assert.equal(r.status, 400);

  console.log("automations ok");
} finally {
  server.kill();
  fake.close();
}
