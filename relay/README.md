# Relay

A review-management tool for small businesses. Relay shows you your Google reviews,
gives you an AI summary of what customers are actually saying, and drafts personalised
replies to the unhappy ones so you can win them back.

**This is Phase 1.** It runs on ~50 realistic sample reviews bundled with the app, so
you can see the whole thing working before connecting a real Google account.

---

## Running it on your computer

You'll need [Node.js](https://nodejs.org) version 20 or newer. To check, open a
terminal and run `node --version`. If it prints something like `v22.1.0` you're set.
If it says "command not found", install Node from the link above first.

### 1. Install the dependencies

In a terminal, go into this folder and run:

```bash
cd relay
npm install
```

This downloads everything the app needs. It takes a minute and only has to be done once.

### 2. Add your API key

Relay uses Anthropic's Claude to write the summaries and draft replies, so it needs
an API key.

1. Get a key at **https://console.anthropic.com/settings/keys** (you'll need to add a
   small amount of credit to your account — these requests cost fractions of a cent each).
2. Make a copy of the example settings file:

   ```bash
   cp .env.example .env.local
   ```

3. Open `.env.local` in any text editor and replace the placeholder with your real key:

   ```
   ANTHROPIC_API_KEY=sk-ant-...your-actual-key...
   ```

`.env.local` is deliberately excluded from git, so your key will never be committed or
pushed anywhere. Never paste your key directly into a code file.

### 2b. Add your business details (optional, but worth it)

The same `.env.local` file has three optional settings underneath the key:

```
RELAY_BUSINESS_NAME=Flynn & Co
RELAY_OWNER_NAME=Connor
RELAY_CONTACT_METHOD=call or text me on 021 555 0123
```

Without these, a win-back draft ends with a vague "please get in touch". With them,
it ends with a real way to reach you and your name underneath — which is the
difference between a draft you have to edit and one you can post as-is.

Write `RELAY_CONTACT_METHOD` exactly as you'd want it to appear in a public reply.
The AI is explicitly told never to invent a phone number, email, or website, so
anything you leave blank simply won't show up in the draft.

These live in `.env.local` rather than a normal settings file so your phone number
doesn't get committed to a public repository.

### 3. Start the app

```bash
npm run dev
```

Then open **http://localhost:3000** in your browser.

To stop the app, press `Ctrl+C` in the terminal.

---

## What you should see

- A header reading **Relay**.
- A row of filter buttons: **All, 5★, 4★, 3★, 2★, 1★**. Clicking one narrows
  everything on the page to just those reviews.
- Four stat boxes: total reviews (50 on "All"), average rating (4.0), the percentage
  rated 4 stars or higher (74%), and how many negative 1–2 star reviews there are (9).
- A **Generate Summary** button. Click it and after a few seconds you'll get a
  four-sentence summary: one line of hard numbers, what customers like, the single most
  common complaint, and one suggested action for you.
- Below that, all 50 reviews, newest first.
- Every 1- and 2-star review has a **Draft Win-Back Response** button. Click it and
  Claude writes a reply that names that customer's specific complaint, apologises once,
  offers a way to put it right, and invites them to get in touch. You get **Copy** and
  **Regenerate** buttons underneath — copy it and paste it into your Google reviews page.

If something goes wrong (missing key, no internet, etc.) you'll see a plain-English
message on the page rather than a crash.

---

## Troubleshooting

**"No API key found."**
You either haven't created `.env.local`, or you created it after starting the app.
Create the file, then stop the server (`Ctrl+C`) and run `npm run dev` again — the app
only reads that file at startup.

**"Your API key was rejected."**
The key in `.env.local` is wrong or has been revoked. Check for stray spaces or quote
marks around it, and confirm it's active in the Anthropic Console.

**"Too many requests right now."**
You've hit a rate limit. Wait a few seconds and click the button again.

**Port 3000 is already in use.**
Something else is running there. Either close it, or run `npm run dev -- -p 3001` and
use http://localhost:3001 instead.

---

## How the code is laid out

```
relay/
├── app/
│   ├── page.tsx              The dashboard — everything you see on screen
│   ├── layout.tsx            Page shell (title, fonts, global styles)
│   └── api/
│       ├── reviews/route.ts  Serves filtered reviews + stats to the dashboard
│       ├── summary/route.ts  Builds the summary prompt and calls Claude
│       └── winback/route.ts  Drafts one reply to one negative review
├── components/               Small reusable pieces of the interface
├── data/
│   └── sample-reviews.json   The ~50 fake reviews
└── lib/
    ├── providers/
    │   ├── types.ts          The ReviewProvider interface (the contract)
    │   └── sample.ts         Phase 1 implementation, reads the JSON file
    ├── actions/sink.ts       Where "something happened" events get recorded
    ├── business.ts           Your business name / contact details, from .env.local
    ├── llm.ts                The only file that talks to the Anthropic API
    ├── stats.ts              All the arithmetic
    ├── filters.ts            Turns the star filter into provider filters
    └── date.ts               Date formatting
```

Two design decisions worth knowing, because they're what makes Phase 2 easy:

**Nothing reads the sample data directly.** Everything goes through the
`ReviewProvider` interface in `lib/providers/types.ts`. `lib/providers/sample.ts` is the
only file that has ever heard of `sample-reviews.json`. When the real Google connector
is built, it implements the same interface and one line changes.

**The AI never does arithmetic.** Every number you see — the average, the percentages,
the counts — is calculated in `lib/stats.ts` and handed to Claude as a finished figure
to write a sentence around. Language models are unreliable at maths, so we don't ask
them to do any.

**Your API key stays on the server.** `lib/llm.ts` is only ever imported by the files in
`app/api/`, which run on the server. The key is never sent to the browser.

---

## What's deliberately not here yet

No database, no login, no user accounts, no payments, no Google sign-in. Those are
later phases. Right now Relay is one page that runs on your machine against sample data.
