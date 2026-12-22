"""Optional real-browser smoke test. Requires Python Playwright and Chromium.
Start the static server on port 8000 (or set ENGRAVING_URL).
"""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    kwargs = {"headless": True}
    if os.getenv("CHROMIUM_EXECUTABLE"):
        kwargs["executable_path"] = os.environ["CHROMIUM_EXECUTABLE"]
    browser = p.chromium.launch(**kwargs)
    page = browser.new_page(viewport={"width":1280,"height":1000}, accept_downloads=True)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(os.getenv("ENGRAVING_URL", "http://127.0.0.1:8000/"))
    page.locator("#preview canvas").wait_for()
    for name in ["sphere","barrel","crate","sack"]:
        page.locator(f'[data-template="{name}"]').click()
        assert name in page.locator("#recipe").input_value()
    page.locator("#version").select_option("1")
    assert '"templateVersion": 1' in page.locator("#recipe").input_value()
    assert page.locator("#lightAngle").is_disabled()
    page.locator("#version").select_option("2")
    assert '"templateVersion": 2' in page.locator("#recipe").input_value()
    page.locator("#lightAngle").press("Home")
    page.locator("#lightAngle").press("ArrowRight")
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).overrides.lightAngle === -175")
    page.wait_for_timeout(250)
    page.locator("#study").select_option("study-iron")
    assert "study-iron" in page.locator("#recipe").input_value()
    page.locator('[data-template="barrel"]').click()
    page.locator("#resolution").select_option("64")
    assert page.locator("#preview canvas").get_attribute("width") == "64"
    page.locator("#resolution").select_option("256")
    page.locator("#style").select_option("newspaper")
    saved = page.locator("#recipe").input_value()
    page.locator("#recipe").fill("{bad")
    page.locator("#apply").click()
    assert "rejected" in page.locator("#status").inner_text().lower()
    page.locator("#recipe").fill(saved)
    page.locator("#apply").click()
    assert "loaded" in page.locator("#status").inner_text().lower()
    page.locator("#background").select_option("transparent")
    alpha = page.locator("#preview canvas").evaluate("(c)=>c.getContext('2d').getImageData(0,0,1,1).data[3]")
    assert alpha == 0
    for control,ext in [("#png",".png"),("#json",".json")]:
        with page.expect_download() as info:
            page.locator(control).click()
        assert info.value.suggested_filename.endswith(ext)
    page.screenshot(path="benchmarks/lab-desktop.png",full_page=True)
    page.set_viewport_size({"width":390,"height":844})
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    assert not errors, errors
    page.screenshot(path="benchmarks/lab-mobile.png",full_page=True)
    browser.close()
    print("Browser smoke test passed")
