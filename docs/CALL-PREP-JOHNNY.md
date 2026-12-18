# Meeting prep: Johnny Martin, CCD website handover

## 1. Where things stand (say this first)
- The new site is built and running at **https://ccdgroup.vercel.app**. The public **ccdgroup.org is still the old Wix site.**
- Code lives in CCD's GitHub: `github.com/ccdweb/CCD-website`. Every change is tested automatically before it can go live, and a daily health check watches the site.
- Staff edit at **/admin**, review and publish at **/review**, email the team or subscribers at **/send**.
- Forms are set up to email **website@ccdgroup.org** (Resend). Newsletter signups are built to join the old Mailchimp list once the keys are added.
- Not done, because it needs CCD's own accounts: moving the domain, the Mailchimp connection, verifying the domain in Resend, adding staff logins.

## 2. How staff edit (demo this)
1. Sign in at /admin with GitHub (a free account; a site admin invites them to the CCD GitHub org).
2. Pick a section (Pages, News & events, People, Partners, Programs, 4th Brew, Photos, Wording, Settings).
3. In the page editor the right side is the real page. **Hover to highlight, click any part and that block opens to edit.** Shared lists (membership levels, team, events) get a button that jumps to the list.
4. **Save = draft.** Nothing is public yet.
5. The approver opens **/review**: old text red, new text green, a preview as if live, then **Approve and publish** (live in about a minute) or **Discard**.
6. Events take a calendar date and hide themselves afterwards (Settings > Events).
Mistake? Every change is in history and can be reverted.

## 3. Automations (what already runs)
| What | How staff control it |
|---|---|
| Form emails (contact, estimate, volunteer, newsletter) | Settings > Forms and email: pick who gets each |
| Thank-you reply to the sender | Same place, off by default |
| Send an update to the team or newsletter | /send (test first). Only publishers can use it |
| Newsletter into Mailchimp | Needs `MAILCHIMP_API_KEY` and `MAILCHIMP_LIST_ID` in hosting settings |
| Forms into Zapier / Make / Power Automate | Needs `FORM_WEBHOOK_URL` in hosting settings |
| Past events hide themselves | Settings > Events |
| Checks on every change, daily health check | Automatic; GitHub emails watchers if something breaks |
Details: `docs/AUTOMATIONS.md`.

## 4. Making the new site the main one (the domain)
Current facts (checked today): ccdgroup.org uses **Wix's nameservers**. Email is **Microsoft 365** (MX to outlook.com). The registrar on record is Tucows (Wix resells through them). DNSSEC was on when this plan was written; re-check before any nameserver change.

**The one thing to ask Johnny:** *Who sends the renewal invoice for ccdgroup.org?* And: *who has the Wix login?*

**Option A: fastest, keep Vercel, no transfer (about an hour).** Add ccdgroup.org in Vercel. In the Wix DNS panel change the `@` A records to Vercel's address and `www` CNAME to Vercel's. Leave every email record alone. No nameserver change, so email and DNSSEC are untouched. Catch: Vercel's free plan does not allow sites that ask for donations; Vercel Pro is about $20 a month (about $240 a year).

**Option B: free hosting on Cloudflare (planned in `docs/CLOUDFLARE-CUTOVER.md`).** Cloudflare needs control of the domain's nameservers, and Wix does not allow changing them. If the domain is registered at Wix it must be transferred out first (6 to 9 days, mostly mandatory waiting), DNSSEC turned off before any change, and the email records copied exactly to Cloudflare before the switch. Free forever, no billing to lapse. Bigger and riskier, and the Cloudflare branch was built before this week's work, so it must be merged and re-verified first.

**My recommendation:** if CCD is fine paying about $20 a month, choose A to be live fast and revisit Cloudflare later. If it must be free, choose B and start the registrar question this week.

**Whichever path, after the switch:**
- Update the GitHub editor sign-in app (Homepage and callback URL) to the new address, and the editor's `base_url`.
- 4th Brew shop: in Shopify make `shop.the4thbrew.com` the primary domain BEFORE changing anything else, or checkouts break (`docs/DEVELOPER-NOTES.md`).
- Search Console and the Google verification record stay in DNS.
- Do not cancel Wix until the domain's registration and auto-renew are confirmed at its real registrar. Cancelling the Wix site is not cancelling the domain, but a lapsed domain is hard to recover.
- Send a test email to info@ccdgroup.org from outside after any DNS change.

Step-by-step instructions for either path, with undo steps and a go/no-go checklist: `docs/GO-LIVE-GUIDE.md`.

## 5. Email setup still needed
- Resend: the account is website@ccdgroup.org, so form mail to that address works now. To send to anyone else (team, subscribers), verify ccdgroup.org in Resend (add the DNS records it shows, using a sending subdomain so the Microsoft 365 email records are not disturbed) and set `FORM_EMAIL_FROM`.
- Mailchimp keys (see section 3).

## 6. Decisions to get from Johnny
1. Site admin: one named staff person with a CCD email who owns GitHub, Vercel or Cloudflare, Resend, Mailchimp and the domain.
2. Who are the first editors, and who approves drafts?
3. Domain path: A or B, and the date.
4. Who has the Wix and registrar logins, and who gets the renewal invoice?
5. Is about $20 a month for hosting acceptable?

## 7. Likely questions
| Question | Answer |
|---|---|
| Can new staff do it? | Yes. A free GitHub account plus an invite. Plan 15 minutes to walk each person through it. |
| Can we review before it goes live? | Yes. /review shows what changed and how it will look. |
| What if you disappear? | Code is in CCD's GitHub org, standard Next.js, any React developer can maintain it, and the docs are in the repo. |
| What does it cost? | Domain renewal (CCD's existing cost). Hosting $0 on Cloudflare or about $20 a month on Vercel Pro. Email via Resend: free tier. |
| Is it secure? | Sign-in is through GitHub. Only people with write access can publish or send email. Keep two-step sign-in on for staff and remove people who leave. |
| Does it work in other languages? | Yes, 8 besides English. After English text is edited, a developer re-runs translations. |

## 8. Not verified yet
- Delivery of the test form emails (check website@ccdgroup.org).
- Mailchimp and the webhook (not connected).
- The Cloudflare branch with this week's changes.
