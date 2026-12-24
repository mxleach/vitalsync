# VitalSync

A pain and medicine tracker for people with chronic conditions. Log how bad it is, what it is and what you took, then see it by day. Built with MongoDB, Express, React and Node.

## What it does

- Log pain on a dial or bar that runs from green to red, or in shades of the label's own color
- Medicine reminders, as-needed doses, and check-ins on how you felt after
- Check-ins on a schedule for each thing you're tracking
- Notifications for reminders, and for people you share with, who pick exactly what they hear about
- Special events with your own labels, like a flare-up or surgery, starred on the calendar
- A shaded calendar, with Hindsight for filling in past days or months from memory
- Sharing, so family or friends can look in or help log, with their own login
- Accounts that sync across devices and keep working offline
- An iPhone Home Screen widget

## How it's organized

```
client/   React app (Vite)
  src/lib/         plain functions: dates, schedules, shading, the reducer, syncing
  src/hooks/       shared state, accounts, gauge behavior, theme
  src/components/  the screens and their parts
server/   Express API (Mongoose)
  src/models/      one collection per kind of record
  src/routes/      accounts, saved entries, sharing, widget summary
widget/   the Scriptable widget
```

Changes show right away and save in the background. `client/src/lib/sync.js` compares what's on screen with what the server last confirmed and sends only the difference, so entries logged offline go up later. If two devices edit the same entry, the last save wins.

| Route                                                     | What it does                                                         |
| --------------------------------------------------------- | -------------------------------------------------------------------- |
| `POST /api/auth/signup`, `/login`, `/logout`, `/password` | Accounts and sessions                                                |
| `POST /api/auth/confirm`, `/confirm/resend`               | Confirm an email address                                             |
| `GET`, `PATCH`, `DELETE /api/auth/me`                     | Who's logged in, change the name, delete the account and its entries |
| `GET /api/tracker`                                        | Everything the person has saved                                      |
| `PATCH /api/tracker`                                      | Save what changed                                                    |
| `GET`, `POST /api/shares`                                 | List who can see whose log, make an invite                           |
| `POST /api/shares/invite`, `/accept`                      | Look up an invite, use it                                            |
| `PATCH`, `DELETE /api/shares/:id`                         | Change what's shown, stop sharing                                    |
| `PATCH /api/shares/:id/log`                               | Add or change entries, with edit access                              |
| `GET /api/shares/:id/log`                                 | Read a log someone shared                                            |
| `PUT /api/shares/:id/rules`                               | Choose what to be notified about                                     |
| `POST /api/shares/:id/tell`, `/back`                      | Notify someone directly, share your own log back                     |
| `/api/notifications`                                      | Devices, reminder choices, test                                      |
| `POST`, `DELETE /api/widget/token`                        | Make or revoke the widget key                                        |
| `GET /api/widget/summary`                                 | Read-only summary for the widget                                     |

Someone with edit access can add and change entries but only delete their own. The server writes their name on each change, so it can't be faked.

Each label is rated on its own and the worst one sets the day's number. A rating starts as the average, then moves toward the worst log the worse that log was: not at all at 4, all the way from 9 up. Settings can switch it to just the worst level. Nearby days and medicines never change it.

Invite links work once and expire after 7 days. Only their hash is stored. Notes stay private unless the owner turns them on, and the server leaves out anything that isn't shared.

Passwords are hashed with bcrypt. Sessions are signed, HTTP-only cookies. The widget key is stored as a hash and can only read the summary.

## Run it

You need Node 22 or newer and a MongoDB database, either local or a free Atlas one.

```bash
npm install
cp .env.example .env   # then fill it in
npm run dev            # http://localhost:5173
```

`npm test` runs both test suites. The server tests need MongoDB on `127.0.0.1:27017`, or set `TEST_MONGODB_URI`. They erase the database they use, so never point them at a real one.

## Deploy it for free

1. **MongoDB Atlas.** Create a free cluster at mongodb.com/atlas. Add a database user, then under Network Access allow `0.0.0.0/0`, because Render's free servers don't have a fixed address. Use a long generated password for that user. Copy the connection string from Connect > Drivers and put `vitalsync` after the slash: `...mongodb.net/vitalsync?...`
2. **GitHub.** Push this folder to a new repo. `.env` is ignored, so your secrets stay out.
3. **Render.** At render.com choose New > Blueprint and pick the repo. It reads `render.yaml` and asks for `MONGODB_URI` and `RESEND_API_KEY`. Every push to `main` deploys again.

Render's free server sleeps after 15 minutes without visitors and takes about a minute to wake. Atlas pauses a free database after 30 days with no connections. Atlas doesn't include regular automatic backups on that plan.

## Notifications

They work without any keys to set up. The server makes its own on first use and keeps them in the database.

- **On an iPhone**, add the site to the Home Screen and open it from there. Then go to Settings > Notifications.
- **Reminders need the server awake.** Render's free server sleeps after 15 minutes, and a sleeping server can't send an 8 AM reminder. At cron-job.org, make a free job that opens `https://your-app.onrender.com/api/health` every 10 minutes. One service running all month fits in Render's 750 free hours, but two don't.
- Alerts that come from someone logging something work either way, because logging wakes the server.

People you share with get nothing until they choose it. Their rules live in `server/src/lib/shareAlerts.js` (things that just happened) and `server/src/lib/reminders.js` (things that go by the clock). Neither ever mentions something the owner isn't sharing.

## Confirmation emails

New accounts get an email with a link to confirm the address. People can use the app before confirming. On your computer the email prints in the terminal. The live site only sends them, or asks people to confirm, when both of these are set:

- `RESEND_API_KEY`: a key from resend.com
- `EMAIL_FROM`: an address on a domain you verified there, like `VitalSync <hello@yourdomain.com>`

## Put it on an iPhone

**App icon:** open the site in Safari, tap Share, then Add to Home Screen.

**Widget:**

1. Install Scriptable from the App Store. It's free.
2. In VitalSync, go to Settings > iPhone widget. Copy the script into a new Scriptable script. Your site's address is already filled in.
3. Make a key in the same place.
4. Run the script once and paste the key.
5. Long-press the Home Screen, add a Scriptable widget, then edit it and choose your script.

iOS decides how often widgets refresh, so it can lag a little behind the app.

## The pain scale

A standard 0 to 10 self-rating. 1 to 4 is mild, 5 and 6 moderate, 7 and up severe. There are two sets of captions, one about what you can still do and one about what medicine does. Both can be rewritten. The wording is our own and hasn't been clinically validated.

The first set borrows its approach from the Defense and Veterans Pain Rating Scale (DVPRS), which is free to use only unaltered. The second borrows from the Mankoski Pain Scale. Don't label either set with those names.

- Hjermstad MJ, Fayers PM, Haugen DF, et al. Studies comparing numerical rating scales, verbal rating scales, and visual analogue scales for assessment of pain intensity in adults: a systematic literature review. J Pain Symptom Manage. 2011;41(6):1073-1093. <https://pubmed.ncbi.nlm.nih.gov/21621130/>
- Polomano RC, Galloway KT, Kent ML, et al. Psychometric testing of the Defense and Veterans Pain Rating Scale (DVPRS): a new pain scale for military population. Pain Med. 2016;17(8):1505-1519. <https://pubmed.ncbi.nlm.nih.gov/27272528/>
- Buckenmaier CC, Galloway KT, Polomano RC, et al. Preliminary validation of the Defense and Veterans Pain Rating Scale (DVPRS) in a military population. Pain Med. 2013;14(1):110-123. <https://doi.org/10.1111/j.1526-4637.2012.01516.x>

## Not built yet

- Password reset by email
- Logging in plain language, and spotting patterns
- Reports for a doctor
