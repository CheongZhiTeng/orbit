# ORBIT V12 · Planetary Intelligence

<p align="center">
    <img src="https://skillicons.dev/icons?i=js,html,css,threejs">
    <a href="https://imgbb.com/"><img src="https://i.ibb.co/fdtnVphJ/Webgl-Streamline-Simple-Icons-2.png" alt="Webgl" height="64" width="64"></a>
</p>

**O R B I T | 3D Weather App** is a cyberpunk-inspired, interactive WebGL-based weather dashboard with real-time telemetry, atmospheric visualization, and an immersive UI.

---

## ✨ Demo & Preview

Open [O R B I T](https://orbit.endfield.link/) in a browser (recommended: Chrome / Edge).

---

## Shared console

Independent fan visualization. Use the four mode links above the globe. Search by place or decimal coordinates. The settings panel stores graphics and reduced-motion preferences locally. Toggle layers, drag or pinch, or focus the globe and use arrows and +/−. Escape dismisses drawers or exits clean view. On compact displays tap the location summary to inspect readings. See [data sources](DATA_SOURCES.md) and [progress](ORBIT_V12_PROGRESS.md).

Serve the repository root with the command below. Run the smoke suite using Python Playwright and Chromium. For an authorized release review the feature diff and merge through the existing Pages publishing branch. Verify the Pages workflow, CNAME and relative assets. No build or secrets are needed.

## Orbital Atlas

The yellow land particles use Natural Earth (public domain) via world-atlas 2. The 1:50m land polygons supply the dots and 1:110m polygons supply coastline segments. The browser reads the packed local asset directly. Regenerate it only when changing the map, with Node and `world-atlas@2` and `topojson-client@3` available to `node tools/atlas.cjs`. The source license is included under assets/lib.



The default search covers Johor, Malaysia. Enter a city or a latitude and longitude separated by a comma. Drag to rotate and scroll or pinch to zoom. Weather refreshes every 10 minutes while visible. The clock uses the selected location's time zone. Night lights, satellites and the wind waveform are decorative.

The globe and its orbits live in `globe.js`. Screen effects live in `effects.js`. The shared animation loop and weather requests live in `script.js` and `weather.js`. `console.js` manages mode routing and layers. Reduced motion suppresses the startup sequence, automatic rotation, flashes and bursts. Three.js r128, OrbitControls and the Rajdhani and Share Tech Mono fonts are served locally with their licenses in `assets/lib`.

## ✅ Features

- Interactive 3D particle atlas with geographic coastlines
- Real-time weather data (temperature, wind, humidity, pressure, AQI)
- Animated particle systems for rain/snow
- Responsive controls (OrbitControls) and mobile-friendly fallback
- Cursor particle trail and UI scanlines effect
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

With Python Playwright and Chromium installed, run `python3 tests/smoke.py` from this directory. The test uses its own local server and simulated weather responses. Check live API access separately.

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
