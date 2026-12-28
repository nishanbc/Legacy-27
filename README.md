# LEGACY 27 — Version 1 Foundation

A mobile-first, offline-ready cricket training tracker. This is the first working foundation, not the complete advanced product.

## Included now
- Responsive mobile dashboard
- New training session creation
- Quick individual delivery logging
- Delivery type, outcome, tags and optional detailed fields
- Session history and basic totals
- IndexedDB local storage
- JSON full backup and restore
- CSV delivery export
- PWA manifest and service-worker app-shell caching
- Ground / Analysis display toggle

## Run locally
For the service worker and installability, serve the folder over HTTPS or localhost. Opening `index.html` directly still lets you test much of the app, but PWA offline installation will not work from a `file://` URL.

## Publish with GitHub Pages
1. Create a repository named `legacy27` (or another name).
2. Upload all files in this folder to the repository root.
3. In repository Settings → Pages, deploy from the `main` branch and root folder.
4. Open the published HTTPS URL in Chrome on Android.
5. Use Chrome's menu → Add to Home screen / Install app.
6. Create a test session, add a few deliveries, then export a JSON backup.

## Data and privacy
Records are stored in IndexedDB in the browser on this device. They are not uploaded to GitHub. Clearing site data or uninstalling may erase local records, so export backups regularly. There is no account, cloud sync, or multi-device sharing in this version.

## Important limitations
- Overs displayed in the dashboard are a simple count conversion from all recorded deliveries, not legal match overs. Wides/no-balls and session type are not yet accounted for in over calculations.
- Current quick tracker uses manual input. It does not automatically detect ball landing, spin, speed, trajectory, shot or fielding.
- The detailed coordinate fields, pitch maps, target cone mode, batter/shot tracking, field snapshots, media library, replay, charts, voice and AI coach are planned next modules. The data structure already includes versioning and space for their later fields, but they are not implemented in this release.
- Voice transcription offline is browser-dependent; future versions should save audio locally and transcribe only when supported/online.
- Never put an AI API key in this public frontend repository. Direct AI calls need a secure backend.

## Next build stages
1. Pitch map + intended target vs actual bounce point + solo cone practice.
2. Bowling analytics and variation comparisons.
3. Field placement, batter profile, shot tracking and over replay.
4. Media/voice notes, visualisations and session reports.
5. AI coach prompt builder and optional secure online analysis.
6. Cloud accounts, sync and coach/multi-player features.


## Version 2 — Pitch Intelligence
- Added Pitch Lab entry point inside Delivery Tracker; dashboard layout is unchanged.
- Practice context: Solo target, Bowled to batter, Match simulation.
- Manually mark intended target and actual bounce on a top-down pitch map.
- Coordinates are normalized and labelled manual-tap; intended target persists per session, actual point clears after each saved ball.
- Per-delivery target/actual points and approximate landing error are stored. Hit rate uses an app-defined 8% map-diagonal tolerance, not an official standard.


## Version 3 — Ground Mode + Analysis Mode
- **Ground Mode** is the default live-practice workspace. It keeps the delivery tracker focused and hides optional detailed fields and the Pitch Intelligence shortcut.
- **Analysis Mode** reveals detailed delivery fields and the Pitch Intelligence module for post-practice review.
- Use the switch in the top bar to change workspaces. Your choice is remembered on this device.
- Both modes share the same local sessions and delivery records. Switching modes never separates or deletes data.
- Existing dashboard, session history, backup/restore and Version 2 records are preserved.
- The service-worker cache has been bumped to v3.

### Update safety
Before replacing app files, open the current app and export a JSON backup from **Backup & data**. Keep that backup somewhere outside the app. The app's IndexedDB database version has not changed in Version 3.


## Version 4 — Session Intelligence
New in this release:
- Session Intelligence screen in Analysis Mode.
- Session and practice-context filters.
- Recorded performance snapshot and bowling variation comparisons.
- Line/length distributions and manually entered landing-point map.
- Over replay grouped by six legal balls, with wides/no-balls displayed as non-legal entries.
- Downloadable plain-text session report.

Data safety and accuracy:
- The IndexedDB database name and version remain unchanged (`legacy27-db`, version 1).
- No existing records are rewritten or migrated.
- Statistics are calculated from recorded fields only. Missing values are not guessed.
- Wide/no-ball treatment is a review approximation, not a complete official scorecard.
- Landing points are manually entered and are not automatic measurements.
- Export a JSON backup before updating as a precaution.


## Version 5 update
This release includes the Version 4.1 pitch-coordinate persistence fix and adds Field & Shot Studio:
- Place, move, label and remove fielders on a top-down ground map.
- Record batter shot type, direction, involved fielder and an approximate endpoint.
- Save an immutable field snapshot with each delivery.
- Review recorded shot endpoints in Session Intelligence.
- JSON backup/export now includes per-session field setup preferences and pitch settings. CSV includes the new delivery fields.

Update procedure:
1. Export a JSON backup from the existing app.
2. Extract this ZIP.
3. Replace the existing repository-root files with the files in this ZIP.
4. Commit the changes and wait for GitHub Pages to deploy.
5. Reopen the installed PWA while keeping browser site data intact.

No IndexedDB database version change is required. Existing records are preserved.
