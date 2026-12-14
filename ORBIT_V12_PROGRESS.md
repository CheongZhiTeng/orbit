# ORBIT V12 progress

- [x] M0 audited f12c8aa, ran the baseline smoke suite and reviewed four screenshots. See ORBIT_V12_AUDIT.md.
- [x] M1 responsive GUI and shared scene
- [x] M2 civilian satellite system
- [x] M3 educational network
- [ ] M4 polish and QA

## M1 stable checkpoint

Feature branch feature/orbit-v12 from M0 commit 204c4a5. Local only. The existing Pages branch, CNAME and hosting configuration are untouched. At this checkpoint Satellite and Network have explicit unavailable states.

- Reworked index.html and styles.css around the same globe, weather markup and audio. Added console.js for mode hashes, drawers, layer registration and saved preferences. weather.js contains lookup and timed fetch functions. script.js owns shared state, status and the animation loop. globe.js adjusts camera fit, layer visibility, rim glow and keyboard controls. effects.js gates secondary effects. Added Inter, Lucide sprite and notices, tests/smoke.py coverage, README and DATA_SOURCES.md.
- Ran python3 tests/smoke.py successfully. Baseline checks plus layer switching, compact search, clean view, Escape and shared globe identity. Checked 12 portrait and landscape sizes from 320 to 1440 px, 16 mode changes, quality and layer persistence, settings, panels and no horizontal overflow via Playwright. No uncaught errors. Tested simulated weather only. No native handset or GPU measurements.
- [Before desktop](docs/review/before1440.png) · [After desktop](docs/review/after1440.png) · [Before mobile](docs/review/before390.png) · [After mobile](docs/review/after390.png) · [Inspector](docs/review/checkInspector.png). See docs/review for both other sizes and landscape. Inspected images and adjusted orbit clearance, switches, drawers, touch targets and narrow controls. All captures use test fixtures. Measured callbacks with requestAnimationFrame for 1.5 s after startup per viewport.

| CSS pixels | Before | M1 |
|---|---:|---:|
|1440×900|29|30|
|1280×720|35|35|
|768×1024|46|52|
|390×844|61|61|

Software WebGL figures vary with host load. Desktop 60 FPS remains unverified. git diff --check passed. Next milestone requires an authorized source or labeled educational demonstration.

## M2 simulation

M1 checkpoint aa6f497. Added lazy satellite.mjs and MIT satellite.js with synthetic civilian fixtures. overlay.js handles reusable depth-tested geometry and pointer selection. Integrated through console.js, globe.js, script.js, index.html and styles.css. The panel includes search, category, focus, pause, estimated altitude, clear and one optional path. node tests/orbits.mjs passed reference and coordinate round-trip checks. Chromium selected ISS, enabled the path, paused, filtered Terra, then returned to Earth without page errors. Source restrictions documented in DATA_SOURCES.md. M3 follows using original regional diagrams.

## M3 schematic

Added network.mjs, regional selectors, independent node and link visibility and a simulated flow toggle. console.js manages activation and disposal. globe.js lowers land intensity for overlays. Verified Southeast Asia selection, highlighted pairings and SCHEMATIC label with Chromium, reviewed the screenshot and tuned contrast. Source data and latency remain unavailable. Cross-mode QA follows.
