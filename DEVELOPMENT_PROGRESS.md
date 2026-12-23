# Unified homepage
- Reviewed the shared WebGL scene, weather refresh, layer preferences and responsive drawers.
- Plan: remove mode routing and navigation, retain the compact summary and all weather layers, test, publish and verify.
- No database or migrations.

## Implementation and verification
- Removed the navigation, mode state and routing. All fragments now open the same homepage. Kept saved layer choices, the original arc renderer and the weather refresh interval.
- Desktop shows weather immediately. Compact screens open details from the summary. Skip waveform drawing when the inspector is closed.
- Passed node --check for root scripts, git diff --check and python tests/smoke.py (Chromium, intercepted provider responses). Covered five sizes, location search, weather, waveform, arc toggles, legacy fragments, errors and static fallback.
- Deployment target confirmed as GitHub Pages from main at /. Direct domain checks blocked by the cloud proxy (403). Verify deployment through GitHub.
- Published b908c92 to main. GitHub Pages run 49433395153 succeeded and Pages reported the matching revision as built. The proxy also denied Open-Meteo (403), so live weather and the custom domain remain unverified from this environment.

## Remove Layers
- Preserve scene effects and saved visibility settings. Remove the panel and launcher across breakpoints.
- Passed node --check, git diff --check and Chromium smoke tests (five sizes, intercepted weather responses, inspector controls, saved preferences and static fallback). Pending publication to GitHub Pages. No database changes.
