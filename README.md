# Cash Tracker

Track money coming in and going out, see your running balance, and explore it on a clean dashboard.

## Features

- Add, edit and delete income ("money in") and expense ("money out") entries with amount, date, category and note
- Current balance, plus money in / money out / net for the selected period
- Charts: money in vs out per month, balance over time, spending by category
- Date range presets (this month, 3 months, 12 months, this year, all time) and a currency picker
- Search and filter the entries table; deletes can be undone
- Light and dark mode, works on phones
- Data is stored in the browser's `localStorage` (nothing leaves your device)

## Getting started

```bash
npm install
npm run dev      # start the dev server
npm test         # run unit tests
npm run build    # production build in dist/
```

Built with React, Vite and Recharts.

## Project layout

- `src/lib/entries.js` – storage, totals, monthly series and category math (unit tested in `entries.test.js`)
- `src/lib/format.js` – currency and date formatting
- `src/components/` – the entry form, entries table and charts
- `src/App.jsx` – dashboard layout and state
