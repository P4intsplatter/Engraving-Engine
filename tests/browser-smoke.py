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
    assert '"templateVersion": 4' in page.locator("#recipe").input_value()
    before = page.locator("#preview canvas").evaluate("(c)=>c.toDataURL()")
    page.locator("#cameraElevation").press("End")
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).overrides.cameraElevation === 65")
    assert page.locator("#preview canvas").evaluate("(c)=>c.toDataURL()") != before
    page.locator("#view").select_option("wireframe")
    assert page.locator("#status").inner_text() == ""
    page.locator("#view").select_option("engraving")
    page.locator("#bulge").press("Home")
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).params.bulge === 0")
    # Exact reported barrel settings; both old and new stay selectable.
    page.locator("#version").select_option("3")
    assert '"templateVersion": 3' in page.locator("#recipe").input_value()
    page.locator("#version").select_option("4")
    assert '"templateVersion": 4' in page.locator("#recipe").input_value()
    page.locator("#barrel-proof").click()
    proof=json.loads(page.locator("#recipe").input_value())
    assert proof["templateVersion"]==4 and proof["overrides"]["lightElevation"]==30
    page.locator("#lightElevation").press("End")
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).overrides.lightElevation === 75")
    shading = page.evaluate("""async () => {
      const {EngravingEngine,defaultRecipe}=await import('/src/engine.js');
      const {camera}=await import('/src/core/geometry.js');
      const {projectedSolids}=await import('/src/templates/projected.js');
      const engine=new EngravingEngine(),rows=[],cam=camera(-105,25);
      for(const version of [3,4])for(const lightElevation of [15,30,57,75]){
        const r=defaultRecipe('barrel','copperplate',18472,version);
        r.params.bulge=.18;
        Object.assign(r.overrides,{cameraAzimuth:-105,cameraElevation:25,lightAngle:-110,lightElevation,density:1.85,weight:.95});
        const s=projectedSolids('barrel',r.params)[0],res=engine.render(r,{width:256,background:'transparent'});
        const data=res.canvas.getContext('2d').getImageData(0,0,256,256).data;
        let blank=0,minInk=25,transparent=0;
        // 35 interior 5x5 windows in the exposed upper wood strip, excluding hoops.
        for(let i=0;i<7;i++)for(let j=0;j<5;j++){
          const z=80*(.58+j*.0625),a=(-105+(i-3)*12)*Math.PI/180;
          const [x,y]=cam.project(s.point(z,a)).map(Math.round);
          let ink=0;
          for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
            const k=((y+dy)*256+x+dx)*4;
            if(data[k+3]<250)transparent++;
            if(data[k]<220&&data[k+3]>64)ink++;
          }
          minInk=Math.min(minInk,ink);if(ink===0)blank++;
        }
        if(version===4&&(blank||transparent))throw Error('V4 upper-wood coverage: '+lightElevation+' '+blank+' '+transparent);
        rows.push({version,lightElevation,blankWindows:blank,minInkPixels:minInk,transparentPixels:transparent,renderMs:res.renderMs});
      }
      return rows;
    }""")
    Path("benchmarks/barrel-shading-metrics.json").write_text(json.dumps(shading,indent=2))
    print("BARREL_SHADING",json.dumps(shading,separators=(",",":")))
    page.locator("#commodity").select_option("goods-pine_timber")
    assert '"templateVersion": 4' in page.locator("#recipe").input_value()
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
        for(const size of [40,80,128,256]){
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
    page.goto(os.getenv("ENGRAVING_URL", "http://127.0.0.1:8000/") + "catalog-review.html")
    page.locator(".review-card").first.wait_for()
    assert page.locator(".review-card").count() == 20
    assert page.locator(".review-card img").count() == 34
    page.wait_for_function("Array.from(document.querySelectorAll('.review-card img')).every(i => i.complete && i.naturalWidth === 128)")
    page.locator("#review-filter").select_option("deferred")
    assert page.locator(".review-card").count() == 6
    page.locator("#review-size").select_option("40")
    page.wait_for_function("Array.from(document.querySelectorAll('.review-card img')).every(i => i.complete && i.naturalWidth === 40)")
    page.locator("#review-filter").select_option("candidate")
    assert page.locator(".review-card").count() == 14
    page.locator(".review-card a").first.click()
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).template === 'goods-hard_tack'")
    assert '"templateVersion": 4' in page.locator("#recipe").input_value()
    assert not errors, errors
    browser.close()
    print("Browser smoke test passed")
