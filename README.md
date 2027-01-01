# Rovela Real Estate

A property website for Nigeria with an enquiry form that replies in seconds.

Live site: https://rovela-real-estate.vercel.app

A visitor writes in their own words. An n8n workflow checks the message, takes out the name, email and phone number they entered, asks Google Gemini to read it, saves the lead and sends a reply back to the page. The visitor can answer in the same chat, up to ten times, and everything stays in one lead. If Gemini is busy, the visitor gets a standard reply and the lead is still saved.

## What's inside

| Folder | What it is |
|---|---|
| `site/` | The website, built with Next.js and React |
| `n8n/` | Runs n8n as a container on Vercel with a Postgres database |
| `workflows/` | The enquiry workflow, the Telegram chat and the error alert, ready to import into n8n |

## Run the website on your computer

You need Node.js 20.9 or newer.

```
cd site
npm install
npm run dev
```

Then open http://localhost:4321. Put these settings in `site/.env.local` first, or the form cannot send:

| Setting | Value |
|---|---|
| `N8N_URL` | The address of your n8n |
| `ROVELA_WEBSITE_SECRET` | The secret your n8n checks in the `x-rovela-key` header |
| `NEXT_PUBLIC_CONTACT_EMAIL` | The email shown to visitors (optional) |
| `NEXT_PUBLIC_TELEGRAM_BOT` | The name of your Telegram bot, without @ (optional) |

Keep `.env.local` out of the code. On Vercel, add the settings under the project's environment variables.

## Set up the workflow

1. Import `workflows/rovela-property-enquiry.json` into n8n.
2. Create a data table called `rovela_leads` with these text columns: name, email, phone, message, intent, property_type, location, bedrooms, budget, timeline, priority, summary, reply, handled_by.
3. Add a Google Gemini credential to the Gemini node, and a Header Auth credential named `x-rovela-key` to both webhooks.
4. Switch the workflow on.
5. For error alerts, also import `workflows/rovela-error-alert.json`, then choose it as the Error Workflow in the enquiry workflow's settings.
6. To get an email for each enquiry and send the customer a confirmation, run `node n8n/connect-email.js`. It needs a Gmail address and a Google app password.
7. To let customers chat on Telegram, import `workflows/rovela-telegram-chat.json`, add the Gemini and email credentials, create a bot with @BotFather in Telegram, then run `node n8n/connect-telegram.js`. Chats are saved in the same `rovela_leads` table.
8. To get a short summary of every customer message on your own Telegram, press Start in your bot, then put your Telegram number in the Chat ID of the `Telegram Alert` step in both workflows and switch the step on. Your number is in the email column of `rovela_leads`, after `telegram:`, once you have written to the bot.
9. For the WhatsApp chat, import `workflows/rovela-whatsapp-chat.json` and choose your Gemini, email and Telegram logins in it. Create a Meta app with the WhatsApp use case, then run `node n8n/connect-whatsapp.js`. It asks for the App ID, App secret and access token, stores them in n8n only, and switches the chat on. A number used this way cannot be used in the WhatsApp app at the same time.

The WhatsApp links open a normal chat with the agency's number, which is set in `site/lib/content.js`.

## Photos and fonts

Photos are from Unsplash, and the fonts are Federo and Ysabeau Office. See `site/CREDITS.md`.
