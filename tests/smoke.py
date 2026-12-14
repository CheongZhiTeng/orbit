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
        if mode == "offline":
            return route.abort()
        if url.hostname == "tle.ivanstanojevic.me":
            from datetime import datetime, timezone
            ident = url.path.split("/")[-1]
            day = datetime.now(timezone.utc).strftime("%y%j")
            def checked(line):
                assert len(line) == 68
                return line + str(sum(int(c) if c.isdigit() else int(c == "-") for c in line) % 10)
            data = dict(
                line1=checked(f"1 {ident}U 98067A   {day}.00000000  .00000000  00000-0  00000-0 0  999"),
                line2=checked(f"2 {ident}  51.6400 160.0000 0005000  12.0000  12.0000 15.4900000012345"),
            )
        elif url.hostname == "atlas.ripe.net":
            data = dict(count=42)
        elif url.hostname == "geocoding-api.open-meteo.com":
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
    p.click("#leftOpen")
    assert p.get_by_text("Land particles").count() == 0
    p.click('label:has-text("Coastlines")')
    p.keyboard.press("Escape")
    assert p.evaluate("!state.layers.has('coast')")
    p.evaluate("window.initial = globe")
    for mode in ("weather", "satellite", "network", "earth") * 2:
        p.click(f'a[href="#{mode}"]')
        p.wait_for_function("mode => state.mode === mode", arg=mode)
        p.keyboard.press("Escape")
        assert p.evaluate("globe === initial")
    p.set_viewport_size(dict(width=1280,height=800))
    p.click('a[href="#satellite"]')
    p.click("#catalog button:first-child")
    p.check("#showPath")
    p.wait_for_function("document.getElementById('altitude').textContent.includes('km')")
    assert p.is_disabled("#pause")
    p.emulate_media(reduced_motion="no-preference")
    p.click("#pause")
    assert p.inner_text("#pause") == "Resume tracking"
    p.fill("#satFilter", "terra")
    assert p.locator("#catalog button").count() == 1
    p.emulate_media(reduced_motion="reduce")
    p.click('a[href="#network"]')
    p.select_option("#region", "0")
    assert p.is_hidden("#links")
    p.wait_for_function("document.getElementById('reading').textContent.includes('Malaysia · 42')")
    assert p.inner_text("#status") == "AVAILABLE"
    p.click('a[href="#earth"]')
    p.wait_for_function("state.selected?.type==='location'")
    assert p.evaluate("globe === initial")
    p.click("#focus")
    p.wait_for_function("!tag.hidden && Math.abs(tag.getBoundingClientRect().left - 712) < 2", timeout=3000)
    p.evaluate("Promise.all([search('London'),search('Sydney')])")
    assert p.evaluate("lastQuery === 'Sydney'")
    p.click("#clean")
    assert p.is_hidden("nav")
    p.keyboard.press("Escape")
    assert p.is_visible("nav")
    mode = "fail"
    p.reload()
    p.wait_for_function("state.weather.status === 'unavailable'")
    assert p.evaluate("!!globe && !state.weather.place")
    mode = ""
    mode = "offline"
    p.goto(f"http://127.0.0.1:{server.server_port}/?offline#satellite")
    p.wait_for_function("document.body.dataset.status === 'unavailable' && document.querySelector('#other').textContent.includes('No recent')")
    p.click('a[href="#network"]')
    p.wait_for_function("document.querySelector('#reading')?.textContent.includes('Malaysia · Unavailable')")
    assert p.evaluate("!!globe")
    mode = ""
    p.click('a[href="#earth"]')
    p.add_init_script("""HTMLCanvasElement.prototype.getContext = new Proxy(
        HTMLCanvasElement.prototype.getContext, {apply(t,s,a) {
            return a[0].includes('webgl') ? null : t.apply(s,a);
        }})""")
    p.reload()
    p.wait_for_function("!globe && tempDisp.textContent==='29°' && boot.hidden")
    assert not errors, errors
    print("Passed: startup, five viewports, weather, four modes, search cancellation, provider failures, controls, audio and static fallback")


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which("chromium"), args=["--enable-unsafe-swiftshader"])
        try:
            exercise(browser.new_page())
        finally:
            browser.close()
            server.shutdown()
