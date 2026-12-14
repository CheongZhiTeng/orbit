# ORBIT V12 · M0 audit

Started from clean work at f12c8aa, matching origin/main. Work proceeds on feature/orbit-v12. No AGENTS.md, checked-in screenshots, package manifest, build step or custom workflow. GitHub Actions run 49225066173 confirmed Pages build and deployment on main. CNAME is orbit.endfield.link and .nojekyll enables static serving from the root. Keep relative assets, MIT notice (GreenBugX 2025), atlas and font credits intact. No publication authorized.

## Preserve

- index.html and styles.css host the English overlay. script.js runs audio, skippable session intro, animation, low-motion and visibility handling, adaptive quality, automatic Johor search and ten-minute foreground refresh. No GSAP runtime, accounts or geolocation. No hourly outlook, UV, sunrise or sunset UI.
- City lookup via Open-Meteo or coordinate input with optional BigDataCloud reverse lookup. Fetch current conditions and optional US AQI in parallel. Keep selected local time, model epoch and amount, rain uncertainty, request cancellation and last known data on errors.
- globe.js uses local Three r128, OrbitControls and packed Natural Earth data (tools/atlas.cjs). Keep geographic focus, rotation, pinch, zoom, simulated satellites, rings and flow. effects.js draws weather, tag line, pointer bursts, star effects and a decorative waveform on auxiliary 2D canvases. Single WebGL context. Assets occupy about 3.1 MiB.

## Baseline evidence

Ran python3 -m http.server 8162 --bind 127.0.0.1 and python3 tests/smoke.py. Passed six focus cases, 20 weather transitions, zero and missing precipitation, service errors, controls, audio and static fallback. Live geocoding CONNECT returned 403. Review screenshots use stubbed Johor weather. SwiftShader Chromium, one 1.5 s animation callback sample per size, CSS pixels at DPR 1. No page errors. See the [baseline captures](docs/review/) named before*.png.

| Size | FPS | Findings |
|---|---:|---|
|1440×900|29|Four dispersed readings require scanning the whole screen. System Online and a decorative waveform suggest more than a model fetch.|
|1280×720|35|Large temperature but tiny units. Camera fit depends on changing weather block height.|
|768×1024|46|Stacked header and large empty bands. Units separated from numbers.|
|390×844|61|Wide scan form displaces globe. Dense uppercase text, tiny secondary labels, no touch alternatives for orbit control.|

## Sequence

M1 adds a shared console, layer lifecycle, contextual data states, accessible controls and adaptive drawers. Verify on the same sizes, document results and commit before M2 satellite and M3 network. M4 covers final QA and optional enhancements. Retain one animation clock, no new runtime services or permissions.
