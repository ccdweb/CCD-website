// "Send an update": staff email the team, newsletter subscribers, or a test
// address, from /send. Only people with WRITE access to the GitHub repository
// (the same people who can publish the website) can use it - the caller's
// GitHub sign-in token is checked here, never trusted from the browser.
//
// Sends one email per person (nobody sees anyone else's address) through
// Resend's batch endpoint, 100 at a time.

import { NextResponse } from "next/server";
import { parseEmails, teamEmails, siteConfig } from "@/lib/siteConfig";
import { listSubscribers, newsletterConnected } from "@/lib/newsletter";

const REPO = "ccdweb/CCD-website";
const RESEND = () => process.env.RESEND_API_URL || "https://api.resend.com";

async function canPublish(token: string): Promise<boolean> {
  const base = process.env.GITHUB_API_URL || "https://api.github.com";
  const res = await fetch(`${base}/repos/${REPO}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
  });
  if (!res.ok) return false;
  const repo = (await res.json()) as { permissions?: { push?: boolean } };
  return repo.permissions?.push === true;
}

export async function POST(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  if (!token || !(await canPublish(token))) {
    return NextResponse.json({ ok: false, error: "not_allowed" }, { status: 403 });
  }
  const key = process.env.RESEND_API_KEY;
  if (!key) return NextResponse.json({ ok: false, error: "email_not_set_up" }, { status: 503 });

  let body: { audience?: string; subject?: string; message?: string; testTo?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 }); }
  const subject = String(body.subject ?? "").trim().slice(0, 200);
  const message = String(body.message ?? "").trim().slice(0, 20000);
  if (!subject || !message) return NextResponse.json({ ok: false, error: "missing_text" }, { status: 400 });

  let to: string[];
  try {
    if (body.audience === "test") to = parseEmails(body.testTo).slice(0, 1);
    else if (body.audience === "team") to = teamEmails;
    else if (body.audience === "subscribers") {
      if (!newsletterConnected()) return NextResponse.json({ ok: false, error: "no_subscriber_list" }, { status: 503 });
      to = await listSubscribers();
    } else return NextResponse.json({ ok: false, error: "bad_audience" }, { status: 400 });
  } catch {
    return NextResponse.json({ ok: false, error: "list_failed" }, { status: 502 });
  }
  if (!to.length) return NextResponse.json({ ok: false, error: "nobody_to_send_to" }, { status: 400 });

  const from = process.env.FORM_EMAIL_FROM || "CCD website <onboarding@resend.dev>";
  const footer = body.audience === "subscribers"
    ? `\n\n--\n${siteConfig.org.legalName}, ${siteConfig.contact.addressLine1}, ${siteConfig.contact.addressLine2}\nTo stop getting these emails, reply with UNSUBSCRIBE.`
    : "";
  let sent = 0;
  for (let i = 0; i < to.length; i += 100) {
    const chunk = to.slice(i, i + 100);
    const res = await fetch(`${RESEND()}/emails/batch`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify(chunk.map((address) => ({
        from, to: [address], subject, text: message + footer, reply_to: siteConfig.contact.email,
      }))),
    });
    if (!res.ok) { console.error("send_update failed", res.status, await res.text()); break; }
    sent += chunk.length;
  }
  return NextResponse.json({ ok: sent === to.length, sent, total: to.length }, { status: sent ? 200 : 502 });
}
