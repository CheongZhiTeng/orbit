# ORBIT data and rights

| Source | Coverage and meaning | Access and retention |
|---|---|---|
| [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) via [world-atlas 2](https://github.com/topojson/world-atlas) | Global generalized coastline, public domain, packed offline with tools/atlas.cjs | Static atlas, ISC distribution notice in assets/lib. No data epoch asserted. |
| [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api) using GeoNames | First city match. Johor limited to MY. Coordinates are approximate. | On search and foreground refresh. |
| [Open-Meteo weather](https://open-meteo.com/en/docs) and [air quality](https://open-meteo.com/en/docs/air-quality-api) | Global model estimates for the selected point. Local model time and precipitation interval amount. AQI is US scale, modeled using CAMS. Missing AQI shows dashes. | Fetch in parallel on search and every ten minutes while visible in Earth or Weather. Last successful result held in memory and marked stale after failure. No weather archive or location storage. |
| [BigDataCloud](https://www.bigdatacloud.com/) | Optional reverse lookup for manually entered coordinates | Falls back to a GPS point on failure. |

The settings panel credits the providers. See [Open-Meteo terms](https://open-meteo.com/en/terms) for attribution, quotas, noncommercial access and CC BY 4.0 data terms. Current web terms, CORS and operational coverage could not be independently revalidated here (proxy 403). Existing access only. Search input goes to the relevant provider. Refresh stops in the background. Solar glow, orbit tracks, flow and wind waveform are illustrative. Preferences use local storage. The intro flag uses session storage.

Three.js r128 and OrbitControls use the existing MIT notice. Inter Latin variable 5.3.2 via Fontsource (OFL), Lucide Static 0.468.0 (ISC and MIT), Rajdhani and Share Tech Mono licenses accompany local assets. Existing audio retained. Its upstream rights are undocumented. Verify before independent reuse. Independent fan visualization.

CelesTrak GP documentation and usage policy and PeeringDB AUP returned HTTP 403 here. No permission inferred for live access, redistribution, or proprietary cable maps.

## Satellite estimates

[IVANSTAN TLE API](https://github.com/ivanstan/tle-api) documents GET /api/tle/{id} and daily upstream CelesTrak updates. The client requests [ISS](https://tle.ivanstanojevic.me/api/tle/25544), Hubble (20580), Terra (25994) and Aqua (27424) individually on demand. No direct GP downloads or redistributed catalog. The local MIT [satellite.js 6.0.1](https://github.com/shashwatak/satellite-js) propagates elements at the browser clock with SGP4 once per second and interpolates markers. Altitude is estimated geodetic height. The optional Earth-fixed track spans one orbital period. The numerical test uses [Vallado verification case 00005](https://celestrak.org/publications/AIAA/2006-6753/).

Six-hour in-memory request interval. Check catalog number, checksum, orbit period and epoch. Flag elements older than 48 hours or cached after failure as stale. Reject elements over seven days old or more than one hour ahead. Maneuvers and clock errors can invalidate estimates. No live GPS or synthetic fallback.

## Network measurement coverage

[RIPE Atlas probes API](https://atlas.ripe.net/api/v2/probes/) with status=1, is_public=true, country_code and page_size=1. Only the aggregate count is retained. Requests are staggered and cached in memory for 15 minutes. Retrieval time is distinct from the unknown underlying observation time. Failed reads show unavailable or stale. No active measurements. Country markers use approximate centers for Malaysia, Japan, India, Australia, Türkiye, Germany, Kenya, the United States and Brazil. Optional links and flow are original illustrative graphics, disabled by default. No physical route, latency, bandwidth or traffic claims.

The environment proxy refused both API hosts (CONNECT 403). The TLE API repository documentation was reachable. Browser CORS, current provider terms, rate limits and live response compatibility still need confirmation before publishing. The application requests public data directly without credentials and bundles no downloaded provider records.
