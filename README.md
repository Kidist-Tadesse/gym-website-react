# PowerHouse Fitness – one web application (React + Node.js)

**Frontend:** React 18 + Vite (`src/`): the public website **and** the admin screens.
**Backend:** Node.js + Express + SQLite (`server/`): a JSON API and the database.

```
Browser (React)                              Node.js backend (server/)
 ├── /            website            ──►     POST /api/join            (website form)
 └── /admin/...   admin screens      ──►     /api/admin/...            (members, payments, ...)
                                              └── data/gym.db (SQLite, one file)
```

In production **one server** (`server/app.js`) serves everything: the built React app
(`dist/`), the API and the database.

## Requirements
- Node.js 22.13 or newer (https://nodejs.org – LTS)

## Run it on your computer
```bash
npm install          # first time only
npm run serve        # builds React, then starts the server
```
- Website: http://localhost:3000/
- Admin:   http://localhost:3000/admin   (login `admin` / `ChangeMe123` – change it in Settings)

On the first start it creates `server/config.js` (gym info, first password) and `server/data/gym.db`.

### While you are editing (live reload)
Two terminals:
```bash
npm run dev:server   # backend on :3000 (restarts when server code changes)
npm run dev          # React on http://localhost:5173  (website + /admin, updates on save)
```
`/api` calls from port 5173 are forwarded to the backend automatically.

| Command | What it does |
|---|---|
| `npm run serve` | build React + start the server (what you use for a demo / production) |
| `npm start` | start the server (uses the last build) |
| `npm run build` | build React into `dist/` |
| `npm run dev` / `npm run dev:server` | development (see above) |

## Project layout
```
src/
  main.jsx          decides: /admin -> admin app, otherwise -> website
  site.jsx          website entry        (components/, data.js, styles.css)
  admin/            admin app            (pages/, api.js, admin.css)
server/
  app.js            Express server (API + serves dist/)
  src/routes/       API: auth, members, payments, reminders, leads, settings, sms
  src/db.js         SQLite tables (created automatically)
  config.js         your settings (created on first start, not in Git)
```
The admin is a separate chunk, so website visitors never download it.

## Where to edit
| What | File |
|---|---|
| Website text: name, phone, WhatsApp, prices, schedule, trainers, FAQ, hours, gallery | `src/data.js` |
| Website colors and styles | `src/styles.css` (theme variables at the top) |
| Website sections | `src/components/*.jsx` |
| Admin screens | `src/admin/pages/*.jsx` |
| Page title / Google description | `index.html` |
| Photos | `public/img/` |
| Gym name, reminder days, SMS, first password | `server/config.js` |
| Sports, prices, rent items, payment methods, admin password | Admin → **Settings** |

## What the admin does
- **Requests:** everyone who filled in the website form. Call / WhatsApp, mark *Contacted*,
  or **Register member** (pre-fills name and phone).
- **Register:** name, phone, one or more sports. Sports with a rent item (e.g. Boxing → gloves)
  ask "Needs … rent?" and add it to the monthly fee.
- **Record payment:** 1/3/6/12 months, payment method (Cash, Telebirr, CBE Birr, M-Pesa, banks,
  Cheque) and a transaction number for non-cash payments.
- **Reminders:** members overdue, due today or due soon, with Call / WhatsApp buttons and
  "Mark as reminded". (SMS is off; set `smsEnabled: true` in `config.js` to add it later.)
- **Payments:** totals by method for any period.

## Deploy on cPanel ("Setup Node.js App")
1. `npm run build`, then upload the project to e.g. `/home/USER/gym` (outside `public_html`)
   **without** `node_modules`. Include `dist/`, `server/` and `package.json`.
   (Do not upload `server/data/` or `server/config.js` from your computer.)
2. cPanel → **Setup Node.js App** → Create application: Node.js 22 or newer,
   Application root `gym`, Application URL `yourdomain.com` (the domain root, not a sub-folder),
   Startup file `server/app.js`.
3. Click **Run NPM Install**, then **Start**.
4. Edit `server/config.js` (File Manager), set a new password in Settings, then **Restart**.
5. Back up `gym/server/data/gym.db` regularly (download it in File Manager).

Every time you change the website: edit → `npm run build` → upload the new `dist/` → Restart.

If the hosting has no "Setup Node.js App", the old PHP admin and mail form are in `legacy/`.
