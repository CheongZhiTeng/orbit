# ORBIT V12 progress

- [x] M0 audited f12c8aa, ran the baseline smoke suite and reviewed four screenshots. See ORBIT_V12_AUDIT.md.
- [x] M1 responsive GUI and shared scene
- [x] M2 civilian satellite system
- [x] M3 educational network
- [x] M4 core polish and QA. Optional layers remain in the backlog.

## M1 stable checkpoint

Commit `aa6f497` on feature/orbit-v12 from M0 commit `204c4a5`. Local only. The existing Pages branch, CNAME and hosting configuration are untouched. At this checkpoint Satellite and Network have explicit unavailable states.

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

## M2 simulation · fc9a9eb

M1 checkpoint aa6f497. Added lazy satellite.mjs and MIT satellite.js with synthetic civilian fixtures. overlay.js handles reusable depth-tested geometry and pointer selection. Integrated through console.js, globe.js, script.js, index.html and styles.css. The panel includes search, category, focus, pause, estimated altitude, clear and one optional path. node tests/orbits.mjs passed reference and coordinate round-trip checks. Chromium selected ISS, enabled the path, paused, filtered Terra, then returned to Earth without page errors. Source restrictions documented in DATA_SOURCES.md. M3 follows using original regional diagrams.

## M3 schematic · 85fa78d

Added network.mjs, regional selectors, independent node and link visibility and a simulated flow toggle. console.js manages activation and disposal. globe.js lowers land intensity for overlays. Verified Southeast Asia selection, highlighted pairings and SCHEMATIC label with Chromium, reviewed the screenshot and tuned contrast. Source data and latency remain unavailable. Cross-mode QA follows.

## M4 core review

The first stable GUI checkpoint remains `aa6f497`. The feature branch now also includes the two on-demand demonstrations. Production is unchanged.

- Separated camera orientation from the saved location marker in globe.js and console.js. Returning from a satellite or region selection now keeps the search marker in the correct place. Reset drawer scroll on mode change. Improved focus labels, reduced motion, satellite pause feedback and mobile text fields in index.html, console.js, satellite.mjs and styles.css. Validated model timestamps and clarified stale dates in script.js.
- Extended tests/smoke.py. Ran `python3 tests/smoke.py` successfully with Chromium, including initial Johor, six city targets, coordinates, twenty day/night transitions, Ulu Tiram rain uncertainty, failed responses, AQI fallback, a blocked initial forecast, last-search-wins, audio, no WebGL, layer toggles, all modes, reduced motion, pin restoration and clean view. `node tests/orbits.mjs`, `node --check` on all first-party JS and MJS files and `git diff --check f12c8aa` passed. No package build or lint task exists.
- Additional Playwright checks on a local static server used Chromium touch emulation at 390×844 with rotation to 844×390. Exercised drag, pinch, layer drawer, satellite selection, path toggle, region inspector, landscape search and external API failure. Blocking the satellite module separately produced the expected unavailable state and console warning. Earth remained usable. No uncaught page errors.
- With reduced motion, cycled Satellite → Network → Earth six times. After garbage collection at cycles 1, 3 and 6, Chromium reported 1,708 DOM nodes and 65 JS listeners in each sample. JS heap was 4.30, 4.28 and 4.33 MB. This short check does not cover long-running GPU memory use. SwiftShader logged ReadPixels performance warnings. Local assets occupy about 3.3 MiB. Resource timing confirmed no MJS requests on Earth, then the satellite module and its 99 KB dependency on Satellite, then network.mjs on Network.
- Inspected [satellite](docs/review/satellite.png), [network](docs/review/network.png), [phone satellite](docs/review/mobileSatellite.png), [phone network](docs/review/mobileNetwork.png) and [unavailable weather](docs/review/offline.png) screenshots. Review assets are outside the runtime load path.

## Remaining verification and backlog

1. Verify live geocoding, weather and AQI in a permitted network environment. The geocoder and provider documentation returned HTTP 403 here. Screenshots with weather use controlled responses. Model data cannot establish street-level rainfall.
2. Check physical iOS and Android devices, Safari, real GPU performance and extended sessions. Review upstream audio rights before reuse.
3. Verify data terms, attribution, cache policy and CORS before considering a satellite feed or regional statistics. Simulated orbits and schematic links are the only included sources for those modes. Latency is omitted.
4. Defer optional daylight and aurora until the core design and device performance have been reviewed. No push, DNS change or deployment was made.

## Post-release update · provider integrations

Supersedes the M2/M3 demonstration sources. Satellite now uses current TLE API records and local UTC propagation. Network displays connected public RIPE Atlas probe counts with optional illustrative links off by default. feeds.mjs handles request coalescing, cache and failure backoff. See DATA_SOURCES.md for limits. Tests use intercepted responses. Direct HTTPS checks of both providers failed at proxy CONNECT (403). Verify live responses and CORS before release.

Removed 35,000 land samples, their shader and switch from all modes. Retained coastlines and the coordinate grid. Inspected Chromium [desktop](docs/review/coast1440.png) and [mobile](docs/review/coast390.png) captures with fixture weather. python3 tests/smoke.py passed including unavailable feeds, selection and static fallback. node tests/orbits.mjs passed including propagation, malformed inputs and stale cache checks.

## Current revision · Earth and Weather

Retired both extra modes, their providers, tracking library and satellite meshes. Earlier milestones above are historical. Weather owns the optional Decorative arcs effect from the first network diagram. The layer disposes its geometry on exit. The two modes now share ongoing camera focus. Verified with python3 tests/smoke.py including old hashes, toggles and no calls to retired providers. Inspected [desktop](docs/review/arcs1440.png) and [mobile](docs/review/arcs390.png) Weather screenshots with fixture data.
