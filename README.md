# Cash Tracker

Track money coming in and going out, see your running balance, and explore it on a clean dashboard.

## Features

- Add, edit and delete income ("money in") and expense ("money out") entries with amount, date, category and note
- Current balance, plus money in / money out / net for the selected period
- Charts: money in vs out per month, balance over time, spending by category
- Date range presets (this month, 3 months, 12 months, this year, all time) and a currency picker
- Search and filter the entries table; deletes can be undone
- Light and dark mode, works on phones
- Sign in with email/password or Google; each user's entries are stored in Firebase Firestore (a NoSQL database) and only they can see them
- Without a Firebase config, the app runs in local mode: no login, data kept in the browser's `localStorage`

## Getting started

```bash
npm install
npm run dev      # start the dev server
npm test         # run unit tests
npm run build    # production build in dist/
```

Built with React, Vite, Recharts and Firebase (Auth + Firestore).

## Set up login and the database (Firebase)

1. Go to the [Firebase console](https://console.firebase.google.com/) and create a project (the free Spark plan is enough).
2. **Build → Authentication → Get started.** Under *Sign-in method*, enable **Email/Password** and **Google**.
3. **Build → Firestore Database → Create database** (production mode, pick a region near you).
4. **Project settings → General → Your apps → Add app → Web.** Copy the config values.
5. Copy `.env.example` to `.env.local` and paste the values in.
6. Deploy the security rules so users can only read their own data:
   ```bash
   npx firebase-tools login
   npx firebase-tools use --add      # choose your project
   npx firebase-tools deploy --only firestore:rules
   ```
7. `npm run dev` and create an account.

### Hosting

The app is published to GitHub Pages at https://manishratnashakya.github.io/cash-tracker/ by `.github/workflows/deploy.yml` on every push to `main`. One-time setup: in the repo go to **Settings → Pages** and set *Source* to **GitHub Actions**, and add `manishratnashakya.github.io` under Firebase *Authentication → Settings → Authorized domains*. The Firebase web config for the live site goes in `.env.production` (these values are public by design; access is protected by the Firestore rules).

To host on Firebase Hosting instead, run `npm run deploy`. When you deploy somewhere other than Firebase Hosting, add that domain under *Authentication → Settings → Authorized domains*.

### Data model

`users/{uid}/entries/{entryId}` with `type` (`income` | `expense`), `amount`, `date` (`YYYY-MM-DD`), `category`, `note`, `createdAt`, `updatedAt`. The rules in `firestore.rules` restrict every user to their own `users/{uid}` path and validate each field.

### Local testing with emulators

`npm run emulators` starts the Auth and Firestore emulators (needs Java). Then set `VITE_FIREBASE_EMULATOR=true` plus any placeholder `VITE_FIREBASE_API_KEY` and `VITE_FIREBASE_PROJECT_ID=demo-cash-tracker` in `.env.local`.

## Project layout

- `src/lib/firebase.js` – Firebase setup from `VITE_FIREBASE_*` env vars
- `src/lib/store.js` – Firestore and localStorage back ends behind one interface
- `src/components/AuthScreen.jsx` – sign in, sign up, Google, password reset
- `src/lib/entries.js` – local storage helpers, totals, monthly series and category math (unit tested in `entries.test.js`)
- `src/lib/format.js` – currency and date formatting
- `src/components/` – the entry form, entries table and charts
- `src/App.jsx` – picks cloud (login) or local mode
- `src/Dashboard.jsx` – dashboard layout and state
