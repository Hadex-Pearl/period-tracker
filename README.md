# Bloom – Period Tracker

A private, installable period tracker (PWA) for iPhone and Android.
All data stays on the device: no accounts, no server, no tracking.

## Features
- Log period days, flow, symptoms, mood and notes
- Calendar with logged, predicted, fertile and ovulation days
- Predictions learned from your recent cycles
- Reminders via your phone's calendar (.ics)
- Backup export/import (JSON)
- Optional PIN lock

## Develop
```bash
npm install
npm run dev      # local dev server
npm test         # unit tests for the cycle logic
npm run build    # production build in dist/
```

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`.

## Structure
- `src/core/` – plain TypeScript logic (dates, predictions, backup, reminders). No browser
  or React imports, so it can move unchanged into a React Native app later.
- `src/web/` – browser-only pieces: storage, PIN lock, file sharing.
- `src/ui/` – React screens.

Predictions are estimates and aren't suitable for birth control or medical decisions.

## License
Copyright (c) 2026 Hadex-Pearl. All rights reserved. The source is public to view only;
see [LICENSE](LICENSE). Contact Hadex-Pearl for permission to use it.
