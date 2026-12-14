# ORBIT data and rights

| Source | Coverage and meaning | Access and retention |
|---|---|---|
| [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) via [world-atlas 2](https://github.com/topojson/world-atlas) | Global generalized coastline, public domain, packed offline with tools/atlas.cjs | Static atlas, ISC distribution notice in assets/lib. No data epoch asserted. |
| [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api) using GeoNames | First city match. Johor limited to MY. Coordinates are approximate. | On search and foreground refresh. |
| [Open-Meteo weather](https://open-meteo.com/en/docs) and [air quality](https://open-meteo.com/en/docs/air-quality-api) | Global model estimates for the selected point. Local model time and precipitation interval amount. AQI is US scale, modeled using CAMS. Missing AQI shows dashes. | Fetch in parallel on search and every ten minutes while visible in Earth or Weather. Last successful result held in memory and marked stale after failure. No weather archive or location storage. |
| [BigDataCloud](https://www.bigdatacloud.com/) | Optional reverse lookup for manually entered coordinates | Falls back to a GPS point on failure. |

The settings panel credits the providers. See [Open-Meteo terms](https://open-meteo.com/en/terms) for attribution, quotas, noncommercial access and CC BY 4.0 data terms. Current web terms, CORS and operational coverage could not be independently revalidated here (proxy 403). Existing access only. Search input goes to the relevant provider. Refresh stops in the background. Solar glow, orbit tracks, flow and wind waveform are illustrative. Preferences use local storage. The intro flag uses session storage.

Three.js r128 and OrbitControls use the existing MIT notice. Inter Latin variable 5.3.2 via Fontsource (OFL), Lucide Static 0.468.0 (ISC and MIT), Rajdhani and Share Tech Mono licenses accompany local assets. Existing audio retained. Its upstream rights are undocumented. Verify before independent reuse. Independent fan visualization.

## Weather arcs

The optional Decorative arcs layer reuses ORBIT's original nine illustrative anchors and fourteen paths. The moving points represent no measurements. The animation runs locally without external data requests.
