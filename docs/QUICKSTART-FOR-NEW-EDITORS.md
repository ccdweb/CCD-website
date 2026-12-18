# Quick start for new editors (5 minutes)

**Goal:** change something on the website without a developer.

## One-time setup (ask your site admin)
1. Make a free GitHub account at github.com using your CCD email.
2. Tell your site admin your GitHub username. They add you (Settings → Collaborators → **Write**).
3. Go to **ccdgroup.org/admin** and click **Sign in with GitHub**.

## Every time
1. Open **/admin**.
2. Pick what to change on the left: **Pages**, **News & events**, **People**, **Partners**, **Photos**, **Settings**.
3. Click the item, edit the words or swap the photo.
4. Click **Save**. This makes a **draft**. The public site does not change yet.
5. Check the draft. Happy? Set status to **Ready**, then **Publish**. The site updates in about a minute.

**Settings** (phone, email, address, menus, buttons) and **Translations** publish immediately on Save. Double-check before saving.

## Rules of thumb
- Photos under 500 KB. Always fill in the image description.
- Write in English only. Translations catch up later.
- Never change the Donate or The 4th Brew shop links without asking the site admin.
- Made a mistake after publishing? Tell the site admin the time and page. Everything is recorded and can be undone.

## Who to ask
Site admin: ______________________  (fill in a CCD staff name, not a developer)

## Shortcuts

- **Edit this page:** scroll to the bottom of any page on the website and click "Staff: edit this page". It opens that page in the editor.
- **Events hide themselves:** when you add an event, pick its **Calendar date**. The date and weekday fill in on their own, and the event disappears the day after. To keep past events visible, or keep them a few extra days, go to Settings > Events.
- **Who gets the form emails:** Settings > Forms and email. Put one or more addresses (comma separated) for each form, or leave empty for the main contact email. You can also turn on an automatic thank-you email there. Emails only send once a developer has added the email service key (see HANDOFF.md).

## What "Save" does (every section, including Settings)

**Save** only makes a **draft**. The live site does not change. A box may ask "Send for Review?" - click **Later** (or Send for Review if a colleague should check it). To put a draft on the live site, open the **Workflow** tab (the third icon at the top left), find your draft and publish it. The site updates about a minute later. To throw a draft away, use the undo arrow on its card.

## See it before it goes live

- **Pages:** the right-hand side of the editor shows the real page, with the real header, photos and footer, and it changes as you type. Nothing is public until you publish.
- **Share a saved draft:** a draft is a branch named like `cms/pages/about`. Anyone can look at it, without signing in, at `https://ccdgroup.vercel.app/preview?slug=about&branch=cms/pages/about` (swap in the page name). Send that link to whoever needs to approve it.
- News, events, people and settings show a plain preview. Their changes show on the real pages once published.

## Review and publish drafts (for the person who approves)

Go to **ccdgroup.vercel.app/review** (also linked as "Staff: review drafts" at the bottom of every page). Sign in to the editor first if it asks.

Every waiting draft is a card showing:
- **What changed:** old text in red, new text in green, with plain names like "Top of the page > Headline".
- **How it will look:** the real page with the change applied (for pages).
- **Approve and publish** puts it on the live website in about a minute. **Discard this draft** throws it away. **Keep editing** goes back to the editor.

## Click the page to edit it

In the editor, the right-hand side is the real page. **Hover over any part and it gets a yellow outline. Click it and that block opens on the left, ready to edit (text, image, links).**

Some blocks show a shared list, for example the membership levels, the team, the events or the partners. When you click one of those you get two buttons: **Edit its heading and text here**, or a second button that jumps straight to the list itself (for example **Edit the membership levels and prices**).

The review page (`/review`) now shows a preview of every kind of change, including events, news, people, menus and settings, with the draft applied as if it were live.
