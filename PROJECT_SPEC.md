# LEGACY 27 — Master Product Specification

This document is the project memory for the product. Do not remove planned features just because they are not in the current release. Implement in stages while preserving the full architecture.

## Product identity and principles
- Working name: LEGACY 27.
- Personal offline-first cricket training and performance system, initially for Nishan and possibly 1–2 friends.
- Android-first installable PWA, hosted initially on GitHub Pages.
- Premium dark interface, subtle green accent, clear typography.
- Two experiences: Ground Mode (fast, large controls, low distraction) and Analysis Mode (deep records, maps, charts, reports).
- Fast delivery entry target: 2–5 seconds for a familiar ball, ideally one or two taps.
- Avoid continuous camera/GPS processing, constant network requests and unnecessary animation to conserve battery.
- Never present sample data as the user's actual performance.
- Clearly distinguish measured, manually entered, estimated and AI-inferred data.

## Architecture
- Frontend: HTML, CSS and JavaScript.
- Installable PWA: manifest and service worker.
- Local persistence: IndexedDB.
- GitHub Pages is static hosting only, not a private database.
- Export/import JSON and CSV are required for user ownership and backup.
- Clearing browser site data or uninstalling may remove local data; backups are essential.
- Later cloud accounts, sync, multi-user access and coach access require a secure backend.
- Never put private AI API keys in the public frontend repository.
- AI is optional and separate from core offline record keeping.

## Data model direction
Use stable IDs and schema versions. Plan stores/entities for:
- sessions
- deliveries
- fieldSnapshots
- media
- voiceNotes
- players
- goals
- warmups
- trainingActivities
- batterProfiles
- practicePlans
- backups / import metadata as appropriate

A delivery should be able to store:
- sessionId, player/bowler identity, timestamp, sequence, over and ball number
- delivery type: leg-break, googly, top-spinner, slider, flipper, other
- practice context: solo target, bowled to batter, match simulation
- intended line and intended target separately from actual landing
- actual pitch point `{x,y}` using normalized 0–1 coordinates
- length zone, turn direction and estimated turn amount
- trajectory/flight description
- result, runs, wicket and extras
- batter response, shot type, shot direction and approximate shot endpoint
- fieldSnapshotId and fielder involved
- tags, notes, record source and confidence/confirmation status
- provenance for every coordinate/metric: manually entered, measured or estimated

## Sessions and training
- Session types: nets, match, solo bowling, batter practice, fielding, fitness, recovery/rest.
- Surface: cement, turf, matting, other.
- Date/time, focus, warm-up activities and duration.
- Training blocks: bowling, batting, fielding, fitness, recovery.
- Readiness/fatigue, technique journal (run-up, gather, release, follow-through), notes.
- Pause/resume, autosave, edit/delete, session summaries.
- Attach videos, photos and audio notes to sessions or deliveries.
- Calendar with practice/rest days; tap a day to open sessions; weekly/monthly/yearly summaries.
- Goals, upcoming plans and development timeline.

## Bowling delivery tracker
- Quick and detailed modes.
- Remember prior selections, undo/edit, batch entry, session pause/resume, over/ball counting.
- Results: dot, 1/2/3/4/6, wicket, wide, no-ball; support byes and leg-byes as match tracking expands.
- Tags: good length, full, short, too wide, good flight, too flat, too slow, turned sharply, beat bat, etc.
- Detailed fields: intended line, actual line/length, actual pitch coordinates, turn direction/amount, flight, batter response, shot, runs, wicket, fielder, field placement, notes.
- Track accuracy, target hit rate, line/length distribution, variation use, wides/no-balls, runs, wickets, dot balls, boundaries and consistency.
- Keep solo target-practice statistics separate from batter/net/match outcomes.

## Solo target / cone mode
- User sets an intended target/cone or pitch zone.
- Record variation, actual landing point, hit/miss, turn and observation.
- Compare intended vs actual landing; calculate target success rate and landing error.
- Accuracy by variation, most consistent target zone and trends across sessions.
- Cone must be placed safely outside the ball's landing/playing path.
- Manual tap location is user-entered, not automatically detected.

## Pitch maps and bowling visualisation
- Interactive top-down pitch; tap to record actual bounce point.
- Plot deliveries by variation; intended target vs actual landing; heatmaps and line/length distribution.
- Side-on pitch view for length and recorded/estimated flight description.
- 2D trajectory illustration and optional 3D pitch scene.
- 3D trajectory is only an illustration unless actual calibrated measurements exist. A manually tapped bounce point cannot establish exact speed, spin or full flight path.
- Advanced video/hardware tracking is a future possibility, not a current promise.

## Field placement, batter and shot tracking
- Interactive top-down ground map; tap to place fielders; suggest role from coordinate, allow correction, drag/move/remove.
- Store normalized coordinates and label.
- Snapshot field setting for each delivery so later field changes do not rewrite history.
- Batter profile: right/left-handed, manually entered style/skill notes.
- Shot type (cover drive, back-foot punch, defence, pull, sweep, etc.), direction/region, runs, boundary/six/wicket, fielder and catch chance/miss if relevant.
- Draw approximate shot direction/path; distinguish approximate direction from an actual measured endpoint.
- Track ball path to batter separately from post-shot ground path.
- Match/net mode can support 1–3 rotating bowlers, with bowler identity stored.
- Orient/flip ground map based on batter handedness.
- Over replay: six-ball sequence with landing points, variations, shots, field setting, outcomes and selectable delivery details.

## Analytics and reports
- Landing map, side-on flight view, 2D/illustrative 3D trajectory, shot map, heatmaps, scatter plots and line/length zones.
- Session/over replay.
- Weekly/monthly trends for accuracy, delivery distribution, target hits, runs/wickets, boundaries, consistency and line/length.
- Compare leg-break, googly and other variations.
- Professional session reports and development timeline.
- Use SVG for interactive 2D maps; Chart.js for charts; Three.js only when mobile performance allows.
- No false precision or invented metrics.

## Video, audio and voice
- Video library and video-linked session/delivery records.
- Local audio capture offline using MediaRecorder where supported.
- Browser offline speech recognition is inconsistent on Android and across languages. Do not promise reliable offline transcription.
- Better fallback: save audio locally and transcribe later when online; user confirms/corrects cricket-specific terms before records are committed.
- Avoid automatic misclassification of terms such as googly, leg-break, mid-on and mid-off.

## AI coach
- Analyse selected session and weekly/monthly history.
- Compare variation accuracy and trends, identify weaknesses, propose drills/plans, generate session report.
- Prompt suggestions: what improved this week, compare leg-break/googly, identify three weaknesses, what to practise next.
- AI must use actual records and separate measured metrics, user observations and AI interpretation.
- Offline prompt builder creates a detailed copyable prompt from metadata, deliveries, outcomes, tags, target hit rate, notes and comparisons.
- Direct AI API requires internet and a secure backend.

## Future platform
- Secure accounts, backend, player data separation, cloud backup/sync, coach access, multiple players and commercial features.
- Initial local app remains useful without accounts or internet.
- Public app link does not mean records are shared; local data remains on each device until secure sync exists.

## Delivery roadmap
1. Foundation: PWA shell, IndexedDB, dashboard, sessions, quick/detailed delivery capture, history, JSON/CSV backup.
2. Bowling intelligence: pitch map, target practice, intended-vs-actual, line/length, variation comparison, analytics and reports.
3. Match intelligence: batter profiles, shot tracking, field placement snapshots, match outcomes and over replay.
4. Visualisation: side-on view, 2D trajectory, illustrative 3D, video-linked records.
5. Voice and AI: audio capture, supported transcription, offline prompt builder, optional secure online coach.
6. Professional platform: secure accounts, cloud sync, multi-player and coach features.

## Version 3 — Ground Mode and Analysis Mode
Implemented:
- Real persistent workspace selection: Ground Mode or Analysis Mode.
- The selected workspace is remembered on the device across app restarts.
- Ground Mode hides optional detailed delivery fields and the Pitch Intelligence entry point, keeping the live recording path simpler.
- Analysis Mode reveals optional detailed delivery fields and the Pitch Intelligence entry point.
- A visible workspace summary and switch control make the active mode clear.
- Both modes use the same IndexedDB sessions and deliveries. Switching modes does not create, copy, delete or migrate records.
- Existing dashboard cards, session history, backup/export and Version 2 Pitch Intelligence data remain in place.
- Service-worker cache is versioned to v3 to refresh the installed app shell.

Version 3 boundaries:
- This release creates the actual workspace separation; it does not claim that advanced analytics, charts, AI coaching, field maps or video analysis are already implemented.
- Ground Mode reduces optional UI but does not run camera tracking, GPS, continuous background processing or automatic measurements.
- Analysis Mode exposes the current Pitch Intelligence module and detailed entry fields. More analysis modules remain on the roadmap.

## Current release status (Version 1 Foundation)
Implemented:
- Dashboard
- New session creation
- Quick delivery tracker
- Basic outcomes/tags and optional detailed text/select fields
- Session history and basic counts
- IndexedDB storage
- JSON backup/restore and CSV export
- PWA manifest and service worker
- Ground/Analysis workspace selector (implemented in Version 3)

Version 2 implemented:
- Pitch Intelligence screen accessible from Delivery Tracker without changing dashboard layout
- Practice context: Solo target, Bowled to batter, Match simulation
- Manual intended-target and actual-bounce point selection
- Normalized coordinates with manual-tap provenance
- Per-delivery target/actual storage, approximate landing error and basic session hit rate

Not yet implemented:
- Calendar and goals
- Warm-up/activity/recovery modules
- Accurate legal-over accounting and extras logic
- Pitch map and cone-target mode
- Coordinates and trajectory views
- Field placement, batter profiles, shot maps and over replay
- Media/video/audio library and voice transcription
- Advanced charts/reports and AI coach
- Accounts, cloud sync and coach access

## Version 3 implementation note
- The workspace preference is a small UI setting stored in localStorage under `legacy27-workspace-mode`; it is separate from cricket records.
- Existing IndexedDB database name and version are unchanged (`legacy27-db`, version 1). No schema migration is needed for this UI-only release.
- The mode switch changes visibility and explanatory labels only. It never changes the underlying session or delivery data.
- Back up records before deploying any app update as a standard precaution.

## Engineering quality rules
- Build/test one coherent stage at a time.
- Preserve old user data when changing database schema; use IndexedDB migrations.
- Keep backup compatibility and version the export format.
- Validate imports; do not silently overwrite or corrupt records.
- Provide undo or confirmation for destructive actions.
- Test offline after first successful load.
- Test Android touch targets and low-power performance.
- Explain what is implemented versus planned.


## Version 4 — Session Intelligence
Implemented:
- Analysis Mode dashboard shortcut to Session Intelligence.
- Session selector and practice-context filter (all, solo target, bowled to batter, match simulation, unspecified/older records).
- Session snapshot: saved deliveries, legal-ball count, recorded runs, wickets, explicit dot outcomes, boundaries and wide/no-ball entries.
- Bowling variation comparison: entry count, recorded runs, wickets, dots, boundaries and paired target-hit percentage where both intended and actual coordinates exist.
- Line and length distributions using only non-empty manually recorded fields.
- Landing distribution using manually entered actual bounce coordinates.
- Over-by-over replay grouped by six legal deliveries; wide and no-ball entries are shown without consuming a legal-ball slot.
- Downloadable plain-text session report with session metadata, selected context, summary, variation breakdown and data-quality note.
- No IndexedDB schema change. Existing sessions and deliveries are read as-is; new features derive their views from existing records.
- Service-worker cache is bumped to v4.

Version 4 calculation boundaries:
- Runs are summed from the existing `runs` field; the app does not infer batter runs or extras that were never entered.
- Wides and no-balls are excluded from legal-ball counts and replay legal-ball slots. The current data model does not fully capture all cricket scoring rules, so this is a training review grouping, not an official scorecard.
- Target hit rate is shown only for deliveries that contain both intendedTarget and actualPitch. The current 8% normalized-distance tolerance remains an app-defined approximation.
- Variation comparisons are descriptive and must be read with sample size and practice context in mind.
- Landing points remain manually entered, not measured by camera or sensors.
- Missing values are omitted rather than treated as zero or guessed.
- The report is a local text export; no data is uploaded.

## Version 4 testing checklist
- Open Analysis Mode and select Session Intelligence.
- Confirm old sessions appear in the session selector.
- Switch context filters and confirm the record count changes appropriately.
- Confirm variation counts match the saved delivery list.
- Confirm length and line charts omit unrecorded values.
- Confirm only saved actualPitch points appear in the landing map.
- Confirm wide/no-ball entries appear in replay but do not consume legal-ball slots.
- Download a report and verify the session name/date and counts.
- Switch back to Ground Mode; existing fast tracker remains available.
- Test offline after the v4 service worker has installed.


## Version 4.1 — Pitch point persistence bug fix
- Fixed pending actual-bounce point being cleared when navigating from Pitch Intelligence back to Delivery Tracker.
- `pendingActualPitch` is now stored per active session with the existing pitch settings in localStorage.
- The pending point is restored when the tracker or Pitch Intelligence screen reloads.
- After a delivery is successfully written to IndexedDB, the pending point is cleared and persisted as cleared so it cannot be accidentally reused.
- Existing saved deliveries and the IndexedDB database version are unchanged.
- Existing backup files remain importable.

## Version 5 — Field Placement and Batter Shot Tracking
Implemented in the V5 release:
- Field & Shot Studio screen, accessible from Delivery Tracker in Analysis Mode.
- Top-down ground map with manual fielder placement.
- Tap a fielder marker to select it; tap another ground location to move it.
- Remove selected fielder or clear the current field setup.
- Position-based suggested roles, with manual role correction.
- Batter handedness field stored with the current session setup.
- Batter shot type and direction fields.
- Optional fielder involved field.
- Manual approximate shot endpoint placement on the ground map.
- Each saved delivery stores an inline, immutable `fieldSnapshot` array and a separate `shot` object.
- Session Intelligence includes a shot endpoint distribution map.
- Field setup preferences are stored per session in localStorage and included in V5 JSON backup/export and import.
- CSV export includes field snapshot and shot data columns.
- No IndexedDB schema migration: the existing `legacy27-db` version 1 database and existing sessions/deliveries are preserved.

Version 5 data boundaries:
- Fielder coordinates and shot endpoints are manually placed by the user.
- Role suggestions are approximate convenience labels, not official field-position validation.
- Shot endpoints are approximate and are not measured tracking.
- Field snapshots are copied into each delivery at save time. Later edits to the current field setup do not change older delivery snapshots.
- Batter handedness is stored as session setup metadata and on each new delivery.
- The current field setup is device-local; JSON export/import carries it between backups. Delivery snapshots remain embedded in delivery records.
- V5 does not yet implement draggable fielder markers, full batter profiles, catch probability, automatic shot recognition, camera tracking, or calibrated trajectory measurement. These remain future work.

## Version 4.1 / 5 compatibility and release notes
- Existing sessions and deliveries remain compatible because new delivery fields are optional and stored inline.
- Missing `fieldSnapshot`, `shot`, `batterHand`, or newer coordinate fields in older records are treated as absent, not as zero values.
- Existing Ground Mode and Analysis Mode behavior remains in place.
- The service-worker cache is bumped to `legacy27-shell-v5` so the updated app shell can be fetched after deployment.
- Back up records before replacing the app files. Do not clear site data or uninstall the installed PWA during an update.
