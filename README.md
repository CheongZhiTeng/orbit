# ORBIT V12 · Planetary Intelligence

<p align="center">
    <img src="https://skillicons.dev/icons?i=js,html,css,threejs">
    <a href="https://imgbb.com/"><img src="https://i.ibb.co/fdtnVphJ/Webgl-Streamline-Simple-Icons-2.png" alt="Webgl" height="64" width="64"></a>
</p>

**ORBIT** brings a wireframe Earth and modeled weather into one WebGL scene.

---

## ✨ Demo & Preview

The [production site](https://orbit.endfield.link/) runs the published version. Review V12 locally or compare the [desktop](docs/review/after1440.png) and [phone](docs/review/after390.png) captures from the GUI checkpoint.

---

## Shared console

Independent fan visualization. Use the Earth and Weather links above the globe. Search by place or decimal coordinates. The settings panel stores graphics and reduced-motion preferences locally. Toggle layers, drag or pinch, or focus the globe and use arrows and +/−. Escape dismisses drawers or exits clean view. On compact displays tap the location summary to inspect readings. See [data sources](DATA_SOURCES.md) and [progress](ORBIT_V12_PROGRESS.md).

- **Earth** opens on Johor, Malaysia. Search for a city or enter latitude and longitude separated by a comma.
- **Weather** adds wind direction and an illustrative waveform. Model conditions refresh every ten minutes while Earth or Weather is visible. The location clock uses local time. Model rain can differ from conditions on the street. On failure, the console marks the last successful result or shows that data is unavailable.
  The optional Decorative arcs layer animates the original schematic paths in Weather only. Reduced motion freezes the moving dots.

## Orbital Atlas

The yellow coastline segments use Natural Earth (public domain) via world-atlas 2. The local atlas contains only 1:110m coastline segments. The browser reads the packed local asset directly. Regenerate it only when changing the map, with Node and `world-atlas@2` and `topojson-client@3` available to `node tools/atlas.cjs`. The source license is included under assets/lib.

The globe and decorative orbits live in `globe.js`. Weather arcs live in `weather-arcs.js`. Screen effects live in `effects.js`. The shared animation loop and weather requests live in `script.js` and `weather.js`. `console.js` manages mode routing and layers. Reduced motion suppresses the startup sequence, automatic rotation, flashes and bursts. Three.js r128, OrbitControls and the Inter, Rajdhani and Share Tech Mono fonts are served locally with their licenses in `assets/lib`.

## ✅ Features

- Interactive 3D wireframe atlas with geographic coastlines
- Modeled weather data (temperature, wind, humidity, pressure, AQI)
- Animated particle systems for rain/snow
- Responsive controls (OrbitControls) and mobile-friendly fallback
- Pointer feedback, search transitions and optional simulated flow
- Looping background music

---

## 🧰 Tech Stack

- 🌐 **HTML5** — `index.html`
- 🎨 **CSS3** — `styles.css` (custom properties, responsive layout)
- 🟨 **JavaScript (ES6+)** — `script.js`
- 🌍 **three.js** — WebGL rendering, geometries, materials, particles
- ⚡ **Canvas 2D and requestAnimationFrame** — weather, telemetry and transitions
- ☁️ **Open-Meteo API** — weather forecast and current conditions
- 🗺️ **BigDataCloud (reverse geocoding)** — coordinates → nearest locality
- 🌫 **Open-Meteo Air-Quality API** — current US AQI values

---

## 🔧 Local Setup

1. Clone or download the repo.
2. Run `python3 -m http.server 8000` and visit `http://localhost:8000/`.

Notes:
- Some browsers block audio autoplay; click, tap, or press a key to start the music.

---

## Browser checks

With Python Playwright and Chromium installed, run `python3 tests/smoke.py` from this directory. The test uses its own local server and simulated provider responses. Check live API access separately. See [test evidence and limitations](ORBIT_V12_PROGRESS.md).

## Publishing

The repository root is a static site. No build, backend or API keys are required. After release authorization, review the feature diff and merge through the existing GitHub Pages publishing branch. Keep CNAME and .nojekyll intact. Verify the Pages workflow, the custom domain, and relative asset paths.

## 📡 Where Data Comes From

- Weather & telemetry: `https://api.open-meteo.com/`
- Reverse geocoding: `https://api.bigdatacloud.net/`
- Air Quality (AQI): `https://air-quality-api.open-meteo.com/`

---

## 🤝 Contributing

Feel free to open issues or PRs to improve visuals, accessibility, performance, or add new data sources.

---

## 📝 License

MIT License — see [LICENSE](https://github.com/greenbugx/ORBIT/blob/main/LICENSE).

---

<p align="center">Made with ❤️ and WebGL — enjoy exploring the atmosphere.</p>
