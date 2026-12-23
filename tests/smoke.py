"""Run with python tests/smoke.py from the repository root. No external API calls."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from shutil import which
from threading import Thread
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def exercise(p):
    errors = []
    p.on("pageerror", lambda error: errors.append(str(error)))
    code, night, mode = 0, False, ""
    precipitation = 2

    cities = {
        "Johor": (1.49, 103.74), "Tokyo": (35.68, 139.69),
        "London": (51.51, -0.13), "New York": (40.71, -74.0),
        "Sydney": (-33.87, 151.21), "Cape Town": (-33.92, 18.42),
    }

    def weather(route):
        url = urlsplit(route.request.url)
        if url.hostname in ("tle.ivanstanojevic.me", "atlas.ripe.net"):
            errors.append("Unexpected external feed")
            return route.abort()
        if url.hostname == "geocoding-api.open-meteo.com":
            name = parse_qs(url.query)["name"][0]
            lat, lon = cities.get(name, cities["Johor"])
            result = dict(name=name, latitude=lat, longitude=lon)
            data = dict(results=[] if mode == "missing" else [result])
        elif url.hostname == "air-quality-api.open-meteo.com":
            if mode == "aqi":
                return route.abort()
            data = dict(current=dict(us_aqi=44))
        elif url.hostname == "api.open-meteo.com":
            if mode == "fail":
                return route.abort()
            current = dict(
                temperature_2m=29, weather_code=code, wind_speed_10m=15,
                wind_direction_10m=160, relative_humidity_2m=78,
                surface_pressure=1008, precipitation=precipitation, is_day=int(not night),
                time="2026-12-14T13:45",
            )
            data = dict(current=current, timezone="Asia/Kuala_Lumpur")
        else:
            return route.abort()
        route.fulfill(json=data)

    p.route("https://**/*", weather)
    p.goto(f"http://127.0.0.1:{server.server_port}")
    p.wait_for_function("boot.hidden && tempDisp.textContent === '29°'")
    assert p.evaluate("!!globe && !bgMusic.muted && bgMusic.loop && lastQuery==='Johor'")
    p.wait_for_selector("#tag", state="visible")
    for width, height in [(320,568),(390,844),(768,1024),(1440,900),(1920,1080)]:
        p.set_viewport_size(dict(width=width, height=height))
        p.evaluate("document.fonts.ready")
        assert p.locator("#layers, #leftOpen, #layerList, [aria-controls=layers]").count() == 0
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    p.set_viewport_size(dict(width=768, height=920))
    p.emulate_media(reduced_motion="reduce")
    p.wait_for_function("state.reduced")
    for name, (lat, lon) in cities.items():
        p.evaluate("name => search(name)", name)
        p.wait_for_function("name => !tag.hidden && tag.textContent === name", arg=name)
        p.evaluate("() => new Promise(resolve => requestAnimationFrame(resolve))")
        assert f"{abs(lat):.2f}°" in p.inner_text("#coords")
        assert f"{abs(lon):.2f}°" in p.inner_text("#coords")
        assert abs(p.locator("#tag").bounding_box()["x"] - (768 / 2 + 34)) < 2
    p.emulate_media(reduced_motion="no-preference")
    cases = [(0,"sun"), (2,"partly"), (3,"cloud"), (45,"fog"), (51,"rain"),
             (71,"snow"), (82,"rain"), (85,"snow"), (95,"storm"), (99,"storm")]
    for night in (False, True):
        for code, kind in cases:
            city = f"City {night} {code}"
            p.evaluate("city => search(city)", city)
            p.evaluate("() => new Promise(resolve => requestAnimationFrame(resolve))")
            assert p.evaluate("[state.kind,state.night,lastQuery,!!globe]") == [kind,night,city,True]
            assert p.evaluate("state.color==='#ffeb00'")
    p.evaluate("""() => {
        window.ripples = 0;
        const ctx = document.getElementById('fx').getContext('2d');
        const ellipse = ctx.ellipse.bind(ctx);
        ctx.ellipse = (...args) => { window.ripples++; ellipse(...args); };
    }""")
    code = 61
    for precipitation, condition, report in [
        (0, "RAIN UNCONFIRMED", "0 mm"),
        (None, "RAIN UNCONFIRMED", "-- mm"),
        (0.2, "MODEL RAIN", "0.2 mm"),
    ]:
        p.evaluate("async () => { await search('Ulu Tiram'); window.ripples = 0; }")
        p.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        assert p.inner_text("#condDisp") == condition
        assert p.locator("#sync").text_content() == f"13:45 · {report}"
        assert p.evaluate("window.ripples > 0") == bool(precipitation)
    p.wait_for_function("roll === null")
    for mode, status in [("missing","NOT FOUND"), ("fail","STALE"), ("aqi","AVAILABLE")]:
        p.evaluate("search('Johor')")
        p.wait_for_function("roll === null")
        assert p.inner_text("#status") == status
        assert p.inner_text("#tempDisp") == "29°"
    assert p.inner_text("#aqiDisp") == "--"
    mode = ""
    p.emulate_media(reduced_motion="reduce")
    p.click("#openSearch")
    p.fill("#cityInput", "-12.4, -47.3")
    p.press("#cityInput", "Enter")
    p.wait_for_function("coords.innerText.includes('12.40° S') && state.reduced")
    p.mouse.move(360,470)
    p.mouse.down()
    p.mouse.move(490,480,steps=6)
    p.mouse.up()
    p.mouse.wheel(0,40)
    p.wait_for_function("!bgMusic.paused && !!globe")
    assert p.evaluate("state.layers.has('coast')")
    p.evaluate("window.initial = globe")
    assert p.is_hidden("#inspector")
    p.click("#peek")
    assert p.is_visible("#wave")
    assert p.inner_text("#direction") == "Wind from 160°"
    p.keyboard.press("Escape")
    p.set_viewport_size(dict(width=1280,height=800))
    assert p.locator('nav, a[href="#earth"], a[href="#weather"]').count() == 0
    p.wait_for_function("state.layers.has('arcs') && !inspector.hidden")
    p.wait_for_function("wave.getContext('2d').getImageData(0,0,300,74).data.some(Boolean)")
    p.get_by_role("button", name="Close inspector").click()
    assert p.is_hidden("#inspector")
    p.click("#rightOpen")
    assert p.is_visible("#inspector")
    p.wait_for_function("state.selected?.type==='location'")
    assert p.evaluate("globe === initial")
    p.click("#focus")
    p.wait_for_function("!tag.hidden && Math.abs(tag.getBoundingClientRect().left - 712) < 2", timeout=3000)
    p.evaluate("Promise.all([search('London'),search('Sydney')])")
    assert p.evaluate("lastQuery === 'Sydney'")
    p.click("#clean")
    assert p.is_hidden("header")
    p.keyboard.press("Escape")
    assert p.is_visible("header")
    mode = "fail"
    p.evaluate("localStorage.setItem('orbit-display', JSON.stringify({coast:false}))")
    p.reload()
    p.wait_for_function("state.weather.status === 'unavailable'")
    assert p.evaluate("!!globe && !state.weather.place && !state.layers.has('coast')")
    mode = ""
    for old in ("earth", "weather", "network", "satellite"):
        p.goto(f"http://127.0.0.1:{server.server_port}/?legacy#{old}")
        p.wait_for_function("!!globe && state.layers.has('arcs') && boot.hidden")
        assert p.is_visible("#wave")
    p.add_init_script("""HTMLCanvasElement.prototype.getContext = new Proxy(
        HTMLCanvasElement.prototype.getContext, {apply(t,s,a) {
            return a[0].includes('webgl') ? null : t.apply(s,a);
        }})""")
    p.reload()
    p.wait_for_function("!globe && tempDisp.textContent==='29°' && boot.hidden")
    assert not errors, errors
    print("Passed: startup, five viewports, weather, unified homepage and legacy links, decorative arcs, search cancellation, provider failures, controls, audio and static fallback")


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which("chromium"), args=["--enable-unsafe-swiftshader"])
        try:
            exercise(browser.new_page())
        finally:
            browser.close()
            server.shutdown()
