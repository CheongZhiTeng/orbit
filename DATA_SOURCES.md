# ORBIT data and rights

| Source | Coverage and meaning | Access and retention |
|---|---|---|
| [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) via [world-atlas 2](https://github.com/topojson/world-atlas) | Global generalized land polygons and coastline, public domain, packed offline with tools/atlas.cjs | Static atlas, ISC distribution notice in assets/lib. No data epoch asserted. |
| [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api) using GeoNames | First city match. Johor limited to MY. Coordinates are approximate. | On search and foreground refresh. |
| [Open-Meteo weather](https://open-meteo.com/en/docs) and [air quality](https://open-meteo.com/en/docs/air-quality-api) | Global model estimates for the selected point. Local model time and precipitation interval amount. AQI is US scale, modeled using CAMS. Missing AQI shows dashes. | Fetch in parallel on search and every ten minutes while visible in Earth or Weather. Last successful result held in memory and marked stale after failure. No weather archive or location storage. |
| [BigDataCloud](https://www.bigdatacloud.com/) | Optional reverse lookup for manually entered coordinates | Falls back to a GPS point on failure. |

The settings panel credits the providers. See [Open-Meteo terms](https://open-meteo.com/en/terms) for attribution, quotas, noncommercial access and CC BY 4.0 data terms. Current web terms, CORS and operational coverage could not be independently revalidated here (proxy 403). Existing access only. Search input goes to the relevant provider. Refresh stops in the background. Solar glow, orbit tracks, city light effects, flow and wind waveform are illustrative. Preferences use local storage. The intro flag uses session storage.

Three.js r128 and OrbitControls use the existing MIT notice. Inter Latin variable 5.3.2 via Fontsource (OFL), Lucide Static 0.468.0 (ISC and MIT), Rajdhani and Share Tech Mono licenses accompany local assets. Existing audio retained. Its upstream rights are undocumented. Verify before independent reuse. Independent fan visualization.

CelesTrak GP documentation and usage policy and PeeringDB AUP returned HTTP 403 here. No permission inferred for live access, redistribution, or proprietary cable maps.

## Satellite simulation

The four orbital examples are original synthetic mean elements authored here, fixed to 2026-01-01 00:00 UTC with invented phase and orientation. They illustrate orbit classes only. The clock cycles over one sample day and pauses in the background. Propagate locally each simulated second and interpolate in globe space. No external GP catalog or live tracking. Estimated altitude uses WGS84 geodetic conversion. The optional line samples one period in Earth-fixed coordinates.

[satellite.js 6.0.1](https://github.com/shashwatak/satellite-js) is served locally with its MIT license. The numerical test uses [Vallado et al. SGP4 verification case 00005](https://celestrak.org/publications/AIAA/2006-6753/). Future live data requires [GP format](https://celestrak.org/NORAD/documentation/gp-data-formats.php) and [usage policy](https://celestrak.org/usage-policy.php) verification.

## Network schematic

ORBIT original educational example, December 2026. Nine regional anchors and illustrative pairings are authored for this project. White dots represent regional examples, arcs are hypothetical connections and moving dots are simulated flow. The view has no facility data, latency readings, physical cable geometry or measured traffic. No redistribution rights assumed for [PeeringDB](https://www.peeringdb.com/aup) or [TeleGeography](https://www2.telegeography.com/submarine-cable-faqs-frequently-asked-questions). No active probes. Static local module, loaded on first entry.
