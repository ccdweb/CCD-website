# Call prep: Johnny Martin, CCD website handover

## Honest status
- New site is built and works: https://ccdgroup.vercel.app. Public ccdgroup.org is still the old Wix site.
- Code is at github.com/ccdweb/CCD-website (CCD org, good).
- Editing tool at /admin: pages, news, events, people, partners, photos, menus, settings, 9 languages.
- This branch adds **drafts**: Save makes a draft, Publish makes it live. Also pins the editor version so a vendor update cannot break it overnight.
- New: **Wording** section in /admin edits every built-in heading, button and caption (156 phrases), not just page blocks. Pre-build check stops bad edits (duplicate/invalid page addresses, missing Home) with a plain-English message, and a GitHub check runs on every save.
- Not done, needs CCD accounts: forms email, domain move, extra editor logins.

## Likely questions
| Question | Answer |
|---|---|
| How do we change text/photos? | /admin, no code. See QUICKSTART-FOR-NEW-EDITORS.md. |
| Can new staff do it? | Yes. They need a free GitHub account and an invite (2 min). Weakest point for non-technical people; plan 15 minutes walking each person through it. |
| Can we draft changes first? | Yes, Save = draft, Publish = live. Settings and Translations go live on Save. |
| Moving it to our full website? | Two paths. (1) Point ccdgroup.org at the new site on Cloudflare (docs/CLOUDFLARE-CUTOVER.md; email DNS must be preserved). (2) Keep Wix and link out. Path 1 is the plan. |
| What does it cost? | Hosting free on Cloudflare. Email via Resend free tier (3,000/mo). Domain is CCD's existing cost. |
| What if the developer disappears? | Code is in a CCD GitHub org. Standard Next.js. Any React developer can maintain it. |
| Do forms work? | Not yet on the live preview. Needs one free Resend API key created with info@ccdgroup.org (5 min). |

## Decisions to get from Johnny on the call
1. Who is the CCD site admin (owns GitHub org, Cloudflare, Resend)? Must be a staff email, not a personal one.
2. Which 2-3 staff get editor access first?
3. Date to switch ccdgroup.org from Wix to the new site.
4. Is a lower-friction login worth moving to a paid hosted CMS later (e.g. Sanity or Tina; roughly $0-$50/mo; email/Google login, no GitHub)? Needs a content migration, so not before the cutover.

## Accounts CCD must own before handoff
GitHub org (done: ccdweb), Cloudflare, Resend, GitHub OAuth app for the editor login, Shopify (4th Brew), PayPal, Microsoft 365 (email DNS).
