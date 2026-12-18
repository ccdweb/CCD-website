// The newsletter list. CCD's original website collected subscribers in
// Mailchimp (through the MailMunch plug-in), so signups here go to that SAME
// Mailchimp audience and nobody has to be re-collected. If Mailchimp is not
// connected, a Resend audience is used instead. Server-side only.
//
//   MAILCHIMP_API_KEY   e.g. abc123-us21   (the part after the dash is the server)
//   MAILCHIMP_LIST_ID   the Audience ID    (Mailchimp > Audience > Settings)
//   RESEND_AUDIENCE_ID  fallback list      (Resend > Audiences)

import { createHash } from "node:crypto";

const mc = () => {
  const key = process.env.MAILCHIMP_API_KEY;
  const list = process.env.MAILCHIMP_LIST_ID;
  if (!key || !list || !key.includes("-")) return null;
  const base = process.env.MAILCHIMP_API_URL || `https://${key.split("-").pop()}.api.mailchimp.com/3.0`;
  return { base, list, auth: "Basic " + Buffer.from(`ccd:${key}`).toString("base64") };
};
const resend = () => {
  const key = process.env.RESEND_API_KEY;
  const id = process.env.RESEND_AUDIENCE_ID;
  return key && id ? { key, id, base: process.env.RESEND_API_URL || "https://api.resend.com" } : null;
};

export const newsletterConnected = () => Boolean(mc() || resend());

export async function addSubscriber(email: string): Promise<boolean> {
  const m = mc();
  if (m) {
    const hash = createHash("md5").update(email.toLowerCase()).digest("hex");
    const res = await fetch(`${m.base}/lists/${m.list}/members/${hash}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: m.auth },
      body: JSON.stringify({ email_address: email, status_if_new: "subscribed" }),
    });
    if (!res.ok) console.error("newsletter mailchimp_failed", res.status);
    return res.ok;
  }
  const r = resend();
  if (!r) return false;
  const res = await fetch(`${r.base}/audiences/${r.id}/contacts`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${r.key}` },
    body: JSON.stringify({ email, unsubscribed: false }),
  });
  if (!res.ok) console.error("newsletter resend_failed", res.status);
  return res.ok;
}

/** Everyone currently subscribed. Throws if the list cannot be read. */
export async function listSubscribers(): Promise<string[]> {
  const m = mc();
  if (m) {
    const emails: string[] = [];
    for (let offset = 0; offset < 50000; offset += 1000) {
      const res = await fetch(`${m.base}/lists/${m.list}/members?status=subscribed&count=1000&offset=${offset}&fields=members.email_address`, {
        headers: { Authorization: m.auth },
      });
      if (!res.ok) throw new Error("mailchimp_failed");
      const { members } = (await res.json()) as { members: { email_address: string }[] };
      emails.push(...members.map((x) => x.email_address));
      if (members.length < 1000) break;
    }
    return emails;
  }
  const r = resend();
  if (!r) throw new Error("no_list");
  const res = await fetch(`${r.base}/audiences/${r.id}/contacts`, { headers: { Authorization: `Bearer ${r.key}` } });
  if (!res.ok) throw new Error("resend_failed");
  const { data } = (await res.json()) as { data: { email: string; unsubscribed?: boolean }[] };
  return data.filter((c) => !c.unsubscribed).map((c) => c.email);
}
