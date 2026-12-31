# Rovela Real Estate

A property website for Nigeria with an enquiry form that replies in seconds.

Live site: https://rovela-real-estate.vercel.app

A visitor writes in their own words. An n8n workflow checks the message, takes out the name, email and phone number they entered, asks Google Gemini to read it, saves the lead and sends a reply back to the page. If Gemini is busy, the visitor gets a standard reply and the lead is still saved.

## What's inside

| Folder | What it is |
|---|---|
| `site/` | The website: plain HTML, CSS and JavaScript, plus two small server functions |
| `n8n/` | Runs n8n as a container on Vercel with a Postgres database |
| `workflows/` | The enquiry workflow, ready to import into n8n |

## Run the website on your computer

You need Node.js 20 or newer.

```
node site/dev-server.js
```

Then open http://localhost:4321. To send enquiries, set these two values first:

| Setting | Value |
|---|---|
| `N8N_URL` | The address of your n8n |
| `ROVELA_WEBSITE_SECRET` | The secret your n8n checks in the `x-rovela-key` header |

Keep both out of the code. On Vercel, add them under the project's environment variables.

## Set up the workflow

1. Import `workflows/rovela-property-enquiry.json` into n8n.
2. Create a data table called `rovela_leads` with these text columns: name, email, phone, message, intent, property_type, location, bedrooms, budget, timeline, priority, summary, reply, handled_by.
3. Add a Google Gemini credential to the Gemini node, and a Header Auth credential named `x-rovela-key` to the webhook.
4. Switch the workflow on.

## Photos and fonts

Photos are from Unsplash, and the fonts are Federo and Ysabeau Office. See `site/CREDITS.md`.
