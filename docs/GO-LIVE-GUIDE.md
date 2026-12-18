# Making the new website official (ccdgroup.org)

Plain-English, step by step. Two paths. Read "Before you start", then pick one.

Today (checked): `ccdgroup.org` still shows the old Wix site. Its nameservers are `ns4/ns5.wixdns.net`. Email runs on Microsoft 365 (MX `ccdgroup-org.mail.protection.outlook.com`). The new site is live at `https://ccdgroup.vercel.app` and passes 35/35 automated checks.

## Before you start (both paths)

**People and logins needed.** One person at CCD with authority (Johnny or whoever he names) plus Aryan. You need:

| Login | Why |
|---|---|
| Wix account that owns the domain | To change DNS records, or to transfer the domain away |
| Whoever receives the domain renewal invoice | Tells you where the domain is registered |
| Vercel (team `ccdgroup`) | Add the domain, or deploy |
| GitHub org `ccdweb` (owner) | Editor sign-in app settings |
| Microsoft 365 admin (optional) | Only to double-check email afterwards |

**Question 1, ask first: who sends the renewal invoice for ccdgroup.org?** If it is Wix, the domain is registered at Wix. If it is anyone else, it is registered there. The nameservers being Wix's does not tell you who the registrar is.

**Write down the old DNS records before touching anything.** Wix Dashboard, Domains, the domain, Manage DNS records. Screenshot every record (A, CNAME, MX, TXT). This is your undo button. The email records (MX, `autodiscover`, SPF and Microsoft verification TXT) must never be deleted or edited.

**Pick a quiet time.** Weekday morning, not Friday. Staff should not be mid-way through an edit.

**Freeze content.** Tell staff to publish or discard any drafts first (`/review`), so nothing is half-finished when the address changes.

**Pre-flight check (Aryan, 5 minutes):**
```
cd ccd-website
npm run verify:site -- https://ccdgroup.vercel.app     # must say 35/35
```
Also open the site on a phone and click through Home, Programs, Donate, Contact, Events, Shop.

---

## Path A: keep Vercel, point ccdgroup.org at it (about an hour, easy to undo)

Best if CCD accepts about $20 a month. **Cost note:** Vercel's free (Hobby) plan does not permit commercial use, and its rules name donation sites. The compliant option is Vercel Pro, about $20 a month per member. Upgrade in Vercel before or right after going live (Vercel, team `ccdgroup`, Settings, Billing). Use a CCD card or have CCD own the billing, so it cannot lapse with Aryan.

No nameserver change happens in Path A, so DNSSEC and email are untouched.

### A1. Add the domain in Vercel
1. Vercel, project `ccd-website`, Settings, Domains, Add.
2. Type `ccdgroup.org`, Add. Then add `www.ccdgroup.org` and choose to redirect it to `ccdgroup.org` (or the reverse; pick one main address and keep it).
3. Vercel shows the exact records it wants, normally an **A record** for the bare domain and a **CNAME** for `www`. Use the values on Vercel's screen, not any copied from a guide. They will say "Invalid configuration" until DNS changes. That is expected.

### A2. Change the website records at Wix (not the email ones)
Wix Dashboard, Domains, Manage DNS records.
1. Under A (Host): the `@` record(s) currently pointing at Wix (`185.230.63.107`, `.171`, `.186`). Edit or replace them with the A record Vercel gave you. Delete the extra Wix ones, so only Vercel's remains.
2. Under CNAME: `www` currently points to `cdn1.wixdns.net`. Change it to the CNAME value Vercel gave you.
3. Leave everything else exactly as it is: MX, `autodiscover`, all TXT records (SPF `v=spf1 include:spf.protection.outlook.com`, `MS=...`, Google verification).
4. Save. If Wix refuses to edit its own records, delete the old ones and add new ones. If the domain was connected to a Wix site, you may first need to disconnect the domain from that site (Wix, Domains, the three dots, Disconnect). Do not cancel the Wix plan or the domain.

### A3. Wait and confirm
Usually 5 to 60 minutes; up to a few hours.
```
nslookup ccdgroup.org 1.1.1.1          # should show Vercel's IP, not 185.230.63.x
```
Vercel's Domains page turns green ("Valid configuration") and issues the HTTPS certificate by itself. Then:
```
npm run verify:site -- https://ccdgroup.org
```
Expect everything to pass except the editor sign-in check, which is fixed in section "After the switch".

### A4. Test email (do not skip)
From a personal Gmail, email `info@ccdgroup.org` (or any real CCD address). Confirm it arrives. Also send one out from CCD to Gmail. If email broke, put the saved MX/TXT records back at once (that is why you screenshotted them).

### A5. Undo (if anything goes wrong)
At Wix put the three A records and the `www` CNAME back as in your screenshot. The old site returns within the hour. Nothing else changed.

---

## Path B: free forever on Cloudflare (1 to 2 weeks if the domain is at Wix)

Choose this if CCD wants zero hosting cost and no card that can lapse. It is bigger, because Cloudflare needs control of the domain's nameservers and **Wix does not allow changing its nameservers.** Full technical runbook: `docs/CLOUDFLARE-CUTOVER.md`. Summary:

1. **Decide where the domain lives.** If the renewal invoice comes from someone other than Wix, change nameservers there (skip to step 5). If it comes from Wix, the registration must be moved to another registrar (Porkbun, Namecheap, Dynadot, Hover; about $12 to $15, which buys an extra year).
2. **Create a CCD-owned Cloudflare account** (free) with a CCD email address and two-step sign-in. Invite Aryan as Administrator.
3. **Turn DNSSEC off at the registrar and wait.** ccdgroup.org had DNSSEC on when this was planned. Changing nameservers with DNSSEC still on makes the whole domain (website and email) vanish. Check until the registry shows no DS record (a registrar panel or `https://dnsviz.net`). Do not move on until it is off.
4. **Transfer the domain away from Wix** (if at Wix): Wix, Domains, Advanced, Transfer away; unlock and get the authorization code; start the transfer at the new registrar and approve the confirmation emails quickly. Takes up to 5 to 7 days, mostly a mandatory wait.
5. **Build the Cloudflare zone before switching.** In Cloudflare, Add a site `ccdgroup.org`. Copy these records exactly: MX `@` to `ccdgroup-org.mail.protection.outlook.com` priority 0; TXT SPF `v=spf1 include:spf.protection.outlook.com ~all`; TXT `MS=ms42159291`; CNAME `autodiscover` to `autodiscover.outlook.com` as **DNS only (grey cloud)**; the Google site verification TXT. Compare with your Wix screenshot line by line.
6. **Switch nameservers** at the registrar to the two Cloudflare gives you. Then email-test as in A4.
7. **Deploy the site to Cloudflare** (branch `cloudflare-cutover`, which needs this week's changes merged and re-verified first; ask Aryan), attach `ccdgroup.org` and `www`, delete the old Wix A/CNAME records, turn on automatic deploys.
8. **Then do "After the switch" below** (sign-in app, secrets).

**Undo:** until step 6, nothing public changes. After step 6, set nameservers back to Wix's (`ns4/ns5.wixdns.net`) at the registrar.

---

## After the switch (both paths)

1. **Editor sign-in (needed or /admin will not log in).** GitHub, Settings, Developer settings, OAuth Apps, the CCD editor app. Set Homepage URL `https://ccdgroup.org` and Authorization callback URL `https://ccdgroup.org/api/auth/callback`. One OAuth app serves one hostname. (Alternative: keep a second app for `ccdgroup.vercel.app` while testing.)
2. **Editor address.** In `public/admin/config.yml` change `base_url` from `https://ccdgroup.vercel.app` to `https://ccdgroup.org`, commit to main (Aryan). Staff now use `https://ccdgroup.org/admin`.
3. **Email sending.** Verify `ccdgroup.org` in Resend (Domains, Add Domain). Use a sending subdomain such as `send.ccdgroup.org` so the Microsoft 365 email records are not disturbed. Add the DNS records Resend shows, then set `FORM_EMAIL_FROM` (for example `CCD Website <website@send.ccdgroup.org>`) in the hosting settings. Until then forms and `/send` only deliver to `website@ccdgroup.org`.
4. **Newsletter.** Add `MAILCHIMP_API_KEY` and `MAILCHIMP_LIST_ID` in the hosting settings (Mailchimp, Account, Extras, API keys; list ID is under Audience, Settings). CCD types these in themselves.
5. **4th Brew shop (important).** In Shopify, Settings, Domains, add `shop.the4thbrew.com` and make it the primary domain, **before** changing any shop links, or checkouts break. Details in `docs/DEVELOPER-NOTES.md`.
6. **Search engines.** Google Search Console (the verification TXT stays in DNS): use URL Inspection on the home page and request indexing. (The site has no sitemap.xml yet; ask Aryan to add one if wanted.) Old Wix addresses may need redirects; check a few important old links.
7. **Social and print.** Links already pointing at ccdgroup.org keep working. Update bios or flyers that used `ccdgroup.vercel.app`.
8. **Final checks.**
```
npm run verify:site -- https://ccdgroup.org
```
   Then in a private window: sign in at `/admin`, make a draft, preview it, publish it from `/review`, and see it on the site a minute later. Submit the contact form and check `website@ccdgroup.org` receives it.
9. **Only now stand down Wix.** Cancel the Wix **site** plan only after you confirm the domain's registration and auto-renew are active at the registrar that really holds it. Cancelling the Wix site is not cancelling the domain, but if the domain is registered at Wix, cancelling the whole Wix account can let it expire, and an expired domain is very hard to get back. When unsure, keep the Wix domain subscription and cancel nothing.
10. **Hand over.** Put the site admin's CCD email on GitHub org owners, Vercel or Cloudflare, Resend and Mailchimp. Enable two-step sign-in on each. Store the recovery codes where CCD keeps credentials.

## Go / no-go checklist (tick before pressing the button)

- [ ] 35/35 on `verify:site` against ccdgroup.vercel.app
- [ ] No open drafts left at `/review`
- [ ] Screenshot of every Wix DNS record saved
- [ ] Johnny confirmed who holds the Wix and registrar logins
- [ ] Hosting plan decided and paid (Vercel Pro) or Cloudflare account created
- [ ] Time chosen when someone can test email right after
- [ ] Someone knows how to roll back (A5 or Path B undo)

## If something breaks

| Symptom | Fix |
|---|---|
| ccdgroup.org still shows Wix | DNS not changed or not propagated yet. Re-check A2, wait, `nslookup ccdgroup.org 1.1.1.1` |
| Browser warning "not secure" | Certificate still issuing; wait 10 minutes; Vercel Domains page shows status |
| Email stopped | MX or TXT records got edited. Restore from your screenshot, immediately |
| /admin sign-in fails | OAuth callback URL not updated (After the switch, 1) |
| Forms say "email us" | `RESEND_API_KEY` missing or the sender domain is not verified |
| Anything else | Roll back (A5), tell Aryan, retry later. Rolling back is cheap |
