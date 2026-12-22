"""Optional real-browser smoke test. Requires Python Playwright and Chromium.
Start the static server on port 8000 (or set ENGRAVING_URL).
"""
import os
import json
from pathlib import Path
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
    assert '"templateVersion": 3' in page.locator("#recipe").input_value()
    before = page.locator("#preview canvas").evaluate("(c)=>c.toDataURL()")
    page.locator("#cameraElevation").press("End")
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).overrides.cameraElevation === 65")
    assert page.locator("#preview canvas").evaluate("(c)=>c.toDataURL()") != before
    page.locator("#view").select_option("wireframe")
    assert page.locator("#status").inner_text() == ""
    page.locator("#view").select_option("engraving")
    page.locator("#bulge").press("Home")
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).params.bulge === 0")
    page.locator("#commodity").select_option("goods-pine_timber")
    assert '"templateVersion": 3' in page.locator("#recipe").input_value()
    assert page.locator("#bulge").is_disabled()
    page.locator("#view").select_option("wireframe")
    page.locator("#view").select_option("engraving")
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
    page.locator("#commodity").select_option("goods-cornmeal")
    assert "goods-cornmeal" in page.locator("#recipe").input_value()
    assert page.locator("#version").is_disabled()
    page.screenshot(path="benchmarks/lab-desktop.png",full_page=True)
    page.set_viewport_size({"width":390,"height":844})
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    assert not errors, errors
    page.screenshot(path="benchmarks/lab-mobile.png",full_page=True)
    # Run actual Canvas raster checks and timing for every production good, no diagnostic renderer.
    metrics = page.evaluate("""async () => {
      const {EngravingEngine,commodityCatalog}=await import('/src/engine.js');
      const {recipeForCommodity,GoodsArt}=await import('/src/integration/goods-art.js');
      const engine=new EngravingEngine(),art=new GoodsArt(),rows=[];
      for(const item of commodityCatalog){
        const r=recipeForCommodity(item.id),times=[];
        for(const size of [40,80,128]){
          const a=engine.render(r,{width:size,background:'transparent'});
          const pixels=a.canvas.getContext('2d').getImageData(0,0,size,size).data;
          let ink=0,opaque=0;
          for(let p=0;p<pixels.length;p+=4){if(pixels[p+3]>0){opaque++;if(pixels[p]<170&&pixels[p+3]>64)ink++;}}
          if(ink<5||opaque>=size*size||pixels[3]!==0)throw Error('Raster check failed: '+item.id+' '+size);
          const b=engine.render(r,{width:size,background:'transparent'});
          if(a.canvas.toDataURL()!==b.canvas.toDataURL())throw Error('Nonrepeatable raster: '+item.id);
          times.push({size,renderMs:a.renderMs,inkPixels:ink});
        }
        const cold=art.get(item.id),warm=art.get(item.id);
        if(cold.cacheHit||!warm.cacheHit||cold.url!==warm.url)throw Error('Cache failure: '+item.id);
        rows.push({id:item.id,times,coldMs:cold.lookupMs,cachedMs:warm.lookupMs});
      }
      return {browser:navigator.userAgent,rows,cacheBytes:art.bytes};
    }""")
    Path("benchmarks/browser-metrics.json").write_text(json.dumps(metrics,indent=2))
    print("BROWSER_METRICS", json.dumps(metrics, separators=(",",":")))
    page.set_viewport_size({"width":1280,"height":1000})
    page.goto(os.getenv("ENGRAVING_URL", "http://127.0.0.1:8000/") + "integration-demo.html")
    page.locator(".good img").first.wait_for()
    assert page.locator(".good img").count() == 20
    page.wait_for_function("Array.from(document.querySelectorAll('.good img')).every(i => i.complete && i.naturalWidth === 80)")
    page.locator("#repaint").click()
    assert page.locator(".good img").count() == 20
    page.screenshot(path="benchmarks/lab-commodity-demo.png",full_page=True)
    assert not errors, errors
    browser.close()
    print("Browser smoke test passed")
