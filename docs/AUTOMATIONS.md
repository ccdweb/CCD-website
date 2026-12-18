# Automations - what runs by itself

Everything here is already running. Nobody has to remember to do anything.

| What | How it works | Who changes it |
|---|---|---|
| Form emails | Every form (contact, estimate, volunteer, newsletter) emails the people you choose | **Settings > Forms and email** in the editor |
| Thank-you email | Optional automatic reply to the person who wrote in | Same place |
| Send forms to other tools | Each form is also sent to Zapier, Make or Microsoft Power Automate, so staff can add it to a spreadsheet, post in Teams, create a task | Paste one address into `FORM_WEBHOOK_URL` (a developer does this once, see below) |
| Past events hide | Events disappear the day after their calendar date | **Settings > Events** |
| Checks on every change | Pages, links and forms are tested before anything goes live | Automatic (GitHub "check" workflow) |
| Daily health check | Every day at noon UTC, GitHub loads the main pages, the editor and the form endpoint. If something is down, GitHub emails everyone watching the repository | Run it now: GitHub > Actions > Site health > Run workflow |

## Connect forms to a spreadsheet or Teams (about 5 minutes)

1. In Zapier, Make or Power Automate, create a flow that starts with "Webhook" (it gives you an address).
2. Put that address in the hosting settings as `FORM_WEBHOOK_URL`. It is kept out of the editor on purpose: this repository is public and the address works like a password.
3. Submit a test form on the website. Each submission arrives as JSON like `{"form":"contact","first":"Dana","email":"...","message":"..."}`. Use the `form` value to send different forms to different places.

## Testing

`npm run test:automations` starts the real built site against pretend email and webhook services, then checks that: every recipient gets an email, one bad address does not block the rest, replies go to the sender, the webhook receives the submission, bots are ignored and unknown forms are rejected. It runs automatically in `npm run check`.

