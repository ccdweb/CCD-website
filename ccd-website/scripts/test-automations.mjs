// End-to-end check of the form automations against the REAL built site.
// Starts fake "Resend" and "webhook" servers, starts `next start`, posts forms,
// and checks who got what. Run after a build:  npm run test:automations
import http from "node:http";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Recipients come from content/settings.json (editable in the CMS); the test follows whatever is set.
const settings = JSON.parse(readFileSync("content/settings.json", "utf8"));
const contactTo = (settings.forms?.recipients?.contact || settings.contact.email).split(/[,;\s]+/).filter(Boolean);
const failFirst = contactTo[0]; // this address always fails, to prove it cannot block anything else

const got = []; // everything the fake services received
const fake = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const json = body ? JSON.parse(body) : {};
    got.push({ path: req.url, json, method: req.method });
    if (req.url.startsWith("/repos/")) { // fake GitHub: only "writer" may publish
      res.setHeader("content-type", "application/json");
      return res.end(JSON.stringify({ permissions: { push: req.headers.authorization === "Bearer writer" } }));
    }
    if (req.method === "GET" && req.url.startsWith("/lists/")) { // fake Mailchimp list
      res.setHeader("content-type", "application/json");
      return res.end(JSON.stringify({ members: [{ email_address: "s1@sub.test" }, { email_address: "s2@sub.test" }] }));
    }
    if (req.url === "/emails" && json.to?.[0] === failFirst) { res.statusCode = 500; return res.end("no"); }
    res.end("{}");
  });
});
await new Promise((r) => fake.listen(4777, r));

const env = {
  ...process.env,
  PORT: "3999",
  RESEND_API_KEY: "test",
  RESEND_API_URL: "http://localhost:4777",
  FORM_WEBHOOK_URL: "http://localhost:4777/hook",
  GITHUB_API_URL: "http://localhost:4777",
  MAILCHIMP_API_KEY: "key-us9",
  MAILCHIMP_LIST_ID: "L1",
  MAILCHIMP_API_URL: "http://localhost:4777",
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
  assert.deepEqual(to, [...contactTo].sort(), "one email per recipient");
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

  // 4. newsletter signup lands in the Mailchimp list the old site used
  got.length = 0;
  r = await post("newsletter", { email: "New@Reader.org" });
  assert.equal((await r.json()).ok, true);
  const put = got.find((g) => g.method === "PUT" && g.path.startsWith("/lists/L1/members/"));
  assert(put && put.json.email_address === "New@Reader.org" && put.json.status_if_new === "subscribed", "added to Mailchimp");

  // 5. "Send an update": only people who can publish may use it
  const send = (token, body) => fetch("http://localhost:3999/api/send-update", { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }, body: JSON.stringify(body) });
  assert.equal((await send(null, { audience: "test", subject: "s", message: "m", testTo: "me@x.org" })).status, 403, "no token");
  assert.equal((await send("reader", { audience: "test", subject: "s", message: "m", testTo: "me@x.org" })).status, 403, "read-only account");
  got.length = 0;
  r = await send("writer", { audience: "subscribers", subject: "Hello", message: "News" });
  const j = await r.json();
  assert(j.ok && j.sent === 2, "sent to both subscribers");
  const batch = got.find((g) => g.path === "/emails/batch").json;
  assert.deepEqual(batch.map((e) => e.to[0]), ["s1@sub.test", "s2@sub.test"], "one private email each");
  assert(batch[0].text.includes("UNSUBSCRIBE"), "unsubscribe line");
  const team = (settings.forms?.teamEmails || "").split(/[,;\s]+/).filter(Boolean);
  const tr = await send("writer", { audience: "team", subject: "s", message: "m" });
  if (team.length) assert.equal((await tr.json()).sent, team.length, "team update goes to the team list");
  else assert.equal(tr.status, 400, "empty team list says so");
  assert.equal((await send("writer", { audience: "test", subject: "", message: "m", testTo: "me@x.org" })).status, 400, "needs a subject");

  console.log("automations ok");
} finally {
  server.kill();
  fake.close();
}
