"""Optional real-browser smoke test. Requires Python Playwright and Chromium.
Start the static server on port 8000 (or set ENGRAVING_URL).
"""
import os
import json
import hashlib
import struct
import zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = os.getenv("ENGRAVING_URL", "http://127.0.0.1:8000/").rstrip("/") + "/"
with sync_playwright() as p:
    kwargs = {"headless": True}
    if os.getenv("CHROMIUM_EXECUTABLE"):
        kwargs["executable_path"] = os.environ["CHROMIUM_EXECUTABLE"]
    browser = p.chromium.launch(**kwargs)
    page = browser.new_page(viewport={"width":1280,"height":1000}, accept_downloads=True)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    # Primary production landing, including Pages project-relative paths.
    studio = browser.new_page(viewport={"width":1280,"height":1000}, accept_downloads=True)
    studio.on("pageerror", lambda exc: errors.append(str(exc)))
    studio.goto(BASE)
    studio.wait_for_url(BASE + "engraving-studio.html")
    studio.wait_for_function("document.querySelector('#asset').options.length === 42")
    studio.wait_for_function("document.querySelector('#sourcePreview').naturalWidth > 0")
    assert studio.locator('#asset').input_value() == 'canned_peaches'
    studio.get_by_role("link", name="Procedural lab", exact=True).click()
    studio.wait_for_url(BASE + "procedural-lab.html")
    studio.locator("#preview canvas").wait_for()
    studio.get_by_role("link", name="Engraving Studio", exact=True).click()
    studio.wait_for_url(BASE + "engraving-studio.html")
    studio.wait_for_function("document.querySelector('#asset').options.length === 42")
    studio.get_by_role("link", name="Reference Studio", exact=True).click()
    studio.wait_for_url(BASE + "reference-studio.html")
    studio.locator("#result canvas").wait_for()
    studio.get_by_role("link", name="Engraving Studio", exact=True).click()
    studio.wait_for_url(BASE + "engraving-studio.html")
    studio.wait_for_function("document.querySelector('#asset').options.length === 42")
    for title,path in [("Procedural gallery","catalog-review.html"),("Inventory preview","integration-demo.html")]:
        studio.get_by_role("link", name=title, exact=True).click()
        studio.wait_for_url(BASE + path)
        studio.get_by_role("link", name="Engraving Studio", exact=True).click()
        studio.wait_for_url(BASE + "engraving-studio.html")
        studio.wait_for_function("document.querySelector('#asset').options.length === 42")
    benchmark = studio.evaluate("""async () => {
        const r = await fetch('benchmarks/g0/benchmark-01.png');
        if (!r.ok) throw Error('Benchmark unavailable');
        const b = await createImageBitmap(await r.blob());
        const size = [b.width,b.height]; b.close(); return size;
    }""")
    assert min(benchmark) > 0
    refs = studio.evaluate("async () => (await import('./src/production/catalog.js')).referencePaths")
    for asset,path in refs.items():
        studio.locator("#asset").select_option(asset)
        studio.wait_for_function("""name => document.querySelector('#sourceName').textContent === name &&
            document.querySelector('#copySource').disabled === false &&
            document.querySelector('#sourcePreview').naturalWidth > 0""", arg=path.split('/')[-1])
    studio.locator("#asset").select_option("trail_mules")
    assert studio.locator("#copySource").is_disabled()
    assert "Paste or upload" in studio.locator("#status").inner_text()
    # Synthetic raster fixture only: exercise paste of source and manual candidate,
    # no AI provider call or actual artwork approval/publication.
    paste_fixture = """async target => {
        const c=document.createElement('canvas'); c.width=c.height=64;
        const ctx=c.getContext('2d'); ctx.fillStyle='white';ctx.fillRect(0,0,64,64);
        ctx.fillStyle='black';ctx.fillRect(16,16,32,32);
        ctx.fillStyle='white';ctx.fillRect(20,20,8,8);ctx.fillRect(36,36,8,8);
        const b=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
        const dt=new DataTransfer();dt.items.add(new File([b],'fixture.png',{type:'image/png'}));
        document.querySelector(target).dispatchEvent(new ClipboardEvent('paste',{
            clipboardData:dt,bubbles:true,cancelable:true}));
    }"""
    studio.evaluate(paste_fixture, "#sourceZone")
    studio.wait_for_function("!document.querySelector('#copySource').disabled")
    studio.locator("#request").click()
    assert "Trail Mules" in studio.locator("#prompt").inner_text()
    studio.evaluate(paste_fixture, "#candidateZone")
    studio.locator("#saveAsset").wait_for()
    studio.wait_for_function("!document.querySelector('#saveAsset').disabled")
    studio.locator("#wandToggle").click()
    assert studio.locator("#wandCanvas").is_visible()
    assert not studio.locator("#raw").is_visible()
    def wand_click(x,y):
        rect=studio.locator("#wandCanvas").bounding_box()
        studio.locator("#wandCanvas").click(position={"x":(x+.5)*rect["width"]/64,"y":(y+.5)*rect["height"]/64})
    def wand_alpha(x,y):
        return studio.locator("#wandCanvas").evaluate("(c,p)=>c.getContext('2d').getImageData(p[0],p[1],1,1).data[3]", [x,y])
    assert wand_alpha(24,24) == 255 and wand_alpha(40,40) == 255
    wand_click(24,24)
    assert wand_alpha(24,24) == 0 and wand_alpha(40,40) == 255
    assert "64 source pixels" in studio.locator("#wandSummary").inner_text()
    wand_click(31,31)
    assert wand_alpha(31,31) == 255
    studio.locator("#wandUndo").click()
    assert wand_alpha(24,24) == 255 and studio.locator("#wandUndo").is_disabled()
    wand_click(24,24)
    wand_click(40,40)
    assert wand_alpha(24,24) == 0 and wand_alpha(40,40) == 0
    studio.locator("#wandClear").click()
    assert wand_alpha(24,24) == 255 and wand_alpha(40,40) == 255
    wand_click(24,24)
    studio.locator("#debris").uncheck()
    assert wand_alpha(24,24) == 0 and wand_alpha(40,40) == 255
    studio.locator("#debris").check()
    studio.locator("#wandToggle").click()
    assert studio.locator("#raw").is_visible()
    assert studio.locator("#output").evaluate("(c)=>c.getContext('2d').getImageData(24,24,1,1).data[3]") == 0
    assert studio.locator("#output").evaluate("(c)=>c.getContext('2d').getImageData(57,57,1,1).data[3]") == 255
    studio.locator("#saveAsset").click()
    studio.wait_for_function("document.querySelector('#batchCount').textContent === '(1)'")
    studio.locator("#asset").select_option("draft_oxen")
    studio.wait_for_function("document.querySelector('#sourceName').textContent === 'draft_oxen.png'")
    assert studio.locator("#wandUndo").is_disabled()
    studio.locator("#fidelity").select_option("direct")
    studio.locator("#request").click()
    studio.wait_for_function("!document.querySelector('#saveAsset').disabled")
    studio.locator("#saveAsset").click()
    studio.wait_for_function("document.querySelector('#batchCount').textContent === '(2)'")
    with studio.expect_download() as info:
        studio.locator("#export").click()
    with zipfile.ZipFile(info.value.path()) as archive:
        index=json.loads(archive.read("manifest.json"))
        assert [asset["assetId"] for asset in index["assets"]] == ["trail_mules","draft_oxen"]
        assert archive.testzip() is None
        for asset in index["assets"]:
            manifest=json.loads(archive.read(asset["manifest"]))
            assert manifest["review"]["approved"]
            if asset["assetId"] == "trail_mules":
                wand=manifest["processing"]["wand"]
                assert wand["connectivity"] == 4 and len(wand["selections"]) == 1
                selection=wand["selections"][0]
                assert 20 <= selection["x"] < 28 and 20 <= selection["y"] < 28
                assert selection["threshold"] == 244 and selection["removedPixels"] == 64
            else:
                assert "wand" not in manifest["processing"]
            master=archive.read(manifest["master"]["path"])
            derivative=archive.read(manifest["derivative"]["path"])
            assert hashlib.sha256(master).hexdigest() == manifest["master"]["sha256"]
            assert hashlib.sha256(derivative).hexdigest() == manifest["derivative"]["sha256"]
            assert derivative[:8] == b"\x89PNG\r\n\x1a\n"
            assert struct.unpack(">IIBB", derivative[16:26]) == (80,80,8,6)
        assert manifest["request"]["source"]["path"] == "references/draft_oxen.png"
        assert hashlib.sha256(Path("references/draft_oxen.png").read_bytes()).hexdigest() == manifest["master"]["sha256"]
    studio.on("dialog", lambda dialog: dialog.accept())
    studio.locator("#clearBatch").click()
    studio.wait_for_function("document.querySelector('#batchCount').textContent === '(0)'")
    studio.set_viewport_size({"width":390,"height":844})
    assert studio.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), studio.evaluate("""() =>
        [...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1)
        .map(e=>[e.tagName,e.id,e.className,e.getBoundingClientRect().right]).slice(0,15)""")
    studio.close()
    assert not errors, errors
    print("Production Studio navigation, references, paste and batch smoke passed")
    # Old gallery/bookmark URL still selects the expected procedural recipe.
    page.goto(BASE + "index.html?commodity=hard_tack")
    page.wait_for_url(BASE + "procedural-lab.html?commodity=hard_tack")
    page.locator("#preview canvas").wait_for()
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).template === 'goods-hard_tack'")
    page.goto(BASE + "procedural-lab.html")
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
      const {EngravingEngine,defaultRecipe}=await import('./src/engine.js');
      const {camera}=await import('./src/core/geometry.js');
      const {projectedSolids}=await import('./src/templates/projected.js');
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
      const {EngravingEngine,commodityCatalog}=await import('./src/engine.js');
      const {recipeForCommodity,GoodsArt}=await import('./src/integration/goods-art.js');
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
    page.goto(BASE + "integration-demo.html")
    page.locator(".good img").first.wait_for()
    assert page.locator(".good img").count() == 20
    page.wait_for_function("Array.from(document.querySelectorAll('.good img')).every(i => i.complete && i.naturalWidth === 80)")
    page.locator("#repaint").click()
    assert page.locator(".good img").count() == 20
    page.screenshot(path="benchmarks/lab-commodity-demo.png",full_page=True)
    assert not errors, errors
    page.goto(BASE + "catalog-review.html")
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
    page.on("dialog", lambda dialog: dialog.accept())
    # Reference authoring: no source image is required to reproduce exported art.
    page.goto(BASE + "reference-studio.html")
    page.locator("#result canvas").wait_for()
    recipe = lambda: json.loads(page.locator("#recipe").input_value())
    assert len(recipe()["components"]) == 0
    assert recipe()["schemaVersion"] == 2
    tools_fixture=page.evaluate("""async()=>({... (await import('./src/reference/presets.js')).toolsReference(),commodityId:'picks_shovels',title:'Tools test'})""")
    page.route("**/data/picks_shovels.json", lambda route: route.fulfill(json=tools_fixture))
    page.locator("#commodity-id").select_option("picks_shovels")
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).commodityId === 'picks_shovels'")
    assert len(recipe()["components"]) == 7
    page.locator("#select-all").click()
    assert page.locator("#selected-count").inner_text() == "7 selected"
    assert page.locator("#component-name").is_disabled()
    assert page.locator("#material").input_value() == ""
    page.locator("#material").select_option("stone")
    page.locator("#surface").select_option("convex")
    assert all(c["material"] == "stone" and c["surface"] == "convex" for c in recipe()["components"])
    assert page.locator("#selected-count").inner_text() == "7 selected"
    page.locator("#undo").click()
    assert len({c["surface"] for c in recipe()["components"]}) > 1
    page.locator("#clear-selection").click()
    assert page.locator("#selected-count").inner_text() == "0 selected"
    page.locator("[data-select-component]").nth(0).check()
    page.locator("[data-select-component]").nth(2).check()
    assert page.locator("#selected-count").inner_text() == "2 selected"
    page.locator("#material").select_option("cloth")
    assert [i for i,c in enumerate(recipe()["components"]) if c["material"] == "cloth"] == [0,2]
    for control,ext in [("#export-png",".png"),("#export-recipe",".json")]:
        with page.expect_download() as info:
            page.locator(control).click()
        assert info.value.suggested_filename.endswith(ext)
    page.route("**/data/salt_pork.json", lambda route: route.fulfill(status=404))
    page.route("**/data/salt-pork.json", lambda route: route.fulfill(status=404))
    page.locator("#commodity-id").select_option("salt_pork")
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).commodityId === 'salt_pork'")
    assert not recipe()["components"]
    page.locator("#view").select_option("wireframe")
    page.locator("#view").select_option("engraving")
    svg = b'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect x="15" y="15" width="70" height="70" fill="none" stroke="black" stroke-width="3"/></svg>'
    page.locator("#reference-file").set_input_files({"name":"outline.svg","mimeType":"image/svg+xml","buffer":svg})
    page.wait_for_function("!document.querySelector('#trace-silhouette').disabled")
    page.locator("#trace-silhouette").click()
    assert len(recipe()["components"]) == 1
    assert len(recipe()["components"][0]["points"]) >= 4
    page.locator("#trace-action").select_option("replace")
    page.locator("#trace-regions").click()
    assert len(recipe()["components"]) == 1
    page.locator("#material").select_option("wood")
    page.locator("#surface").select_option("concave")
    assert recipe()["components"][0]["material"] == "wood"
    assert recipe()["components"][0]["surface"] == "concave"
    original_components=recipe()["components"]
    page.locator("details.advanced").first.locator("summary").click()
    page.locator("#trace-contour").click()
    assert recipe()["components"] == original_components and len(recipe()["contours"]) == 1
    saved=recipe()
    assert saved["commodityId"] == "salt_pork" and saved["title"] == "Salt Pork"
    with page.expect_download() as info:
        page.locator("#export-recipe").click()
    assert info.value.suggested_filename == "salt_pork.json"
    page.reload()
    page.locator("#result canvas").wait_for()
    page.locator("#commodity-id").select_option("salt_pork")
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).commodityId === 'salt_pork'")
    assert recipe() == saved
    assert "Saved locally" in page.locator("#commodity-source").inner_text()
    # A published candidate auto-loads if there is no browser draft.
    remote = dict(saved, commodityId="gold_dust", title="Published placer gold test")
    page.route("**/data/gold_dust.json", lambda route: route.fulfill(json=remote))
    page.locator("#commodity-id").select_option("gold_dust")
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).commodityId === 'gold_dust'")
    assert recipe() == remote
    assert "Repository" in page.locator("#commodity-source").inner_text()
    assert page.locator("#trace-contour").is_disabled()
    # Missing path produces an explicitly labelled blank construction.
    page.route("**/data/coffee_beans.json", lambda route: route.fulfill(status=404))
    page.locator("#commodity-id").select_option("coffee_beans")
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).commodityId === 'coffee_beans'")
    assert not recipe()["components"] and "New path" in page.locator("#commodity-source").inner_text()
    # Local saved recipe takes priority over the repository path.
    page.unroute("**/data/salt_pork.json")
    page.route("**/data/salt_pork.json", lambda route: route.fulfill(json=dict(saved, title="Published pork")))
    page.locator("#commodity-id").select_option("salt_pork")
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).title === 'Salt Pork'")
    assert recipe() == saved
    page.locator("#recipe-details summary").click()
    page.locator("#load-repository").click()
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).title === 'Published pork'")
    page.locator("#commodity-id").select_option("coffee_beans")
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).commodityId === 'coffee_beans'")
    page.locator("#commodity-id").select_option("salt_pork")
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).title === 'Salt Pork'")
    assert recipe() == saved
    page.locator("details.advanced").first.locator("summary").click()
    page.locator("#clear-contour").click()
    assert "contours" not in recipe()
    page.locator("#undo").click()
    assert recipe() == saved
    page.locator("#draw-hole").click()
    assert "0 vertices" in page.locator("#editor-help").inner_text()
    editor = page.locator("#editor")
    for x,y in [(100,100),(140,100),(140,140),(100,140)]:
        b=editor.bounding_box()
        editor.click(position={"x":x*b["width"]/256,"y":y*b["height"]/256})
    page.locator("#finish").click()
    assert len(recipe()["components"][0]["holes"]) == 1
    page.locator("#undo").click()
    assert len(recipe()["components"][0]["holes"]) == 0
    page.locator("#new-construction").click()
    assert len(recipe()["components"]) == 0
    page.locator("#draw-component").click()
    for x,y in [(60,60),(180,60),(180,180),(60,180)]:
        b=editor.bounding_box()
        editor.click(position={"x":x*b["width"]/256,"y":y*b["height"]/256})
    page.locator("#finish").click()
    assert len(recipe()["components"]) == 1
    previous=recipe()
    # Drag an entire selected object, then undo in one step.
    def drag_editor(x1,y1,x2,y2):
        editor.scroll_into_view_if_needed()
        b=editor.bounding_box()
        page.mouse.move(b["x"]+x1*b["width"]/256,b["y"]+y1*b["height"]/256)
        page.mouse.down()
        page.mouse.move(b["x"]+x2*b["width"]/256,b["y"]+y2*b["height"]/256,steps=8)
        page.mouse.up()
    page.locator("#move-object").click()
    drag_editor(120,120,140,150)
    moved=recipe()
    for old,new in zip(previous["components"][0]["points"],moved["components"][0]["points"]):
        assert abs(new[0]-old[0]-20)<1 and abs(new[1]-old[1]-30)<1
    page.locator("#undo").click()
    assert recipe()==previous
    # Zoom around the selection, pan, and drag a vertex at the magnified scale.
    page.locator("#edit-points").click()
    page.locator("#zoom-editor").click()
    assert page.locator("#zoom-editor").get_attribute("aria-pressed")=="true"
    assert recipe()==previous
    page.locator("#pan-editor").click()
    drag_editor(128,128,208,208)
    assert recipe()==previous
    page.locator("#edit-points").click()
    # Zoom center ~120, origin ~68.8, panned origin ~36.8; vertex (60,60) => (58,58).
    drag_editor(58,58,83,78)
    edited=recipe()
    assert edited!=previous
    assert abs(edited["components"][0]["points"][0][0]-70)<2
    assert abs(edited["components"][0]["points"][0][1]-68)<2
    page.locator("#undo").click()
    assert recipe()==previous
    page.locator("#zoom-editor").click()
    page.locator("#recipe").fill('{"schemaVersion":2,"source":"unwanted"}')
    page.locator("#apply-recipe").click()
    assert page.locator("#status").evaluate("(el)=>el.classList.contains('error')")
    page.locator("#recipe").fill(json.dumps(previous))
    page.locator("#apply-recipe").click()
    assert recipe() == previous
    # Shaded vector reference: a pale center label with dark side edges and gradient body.
    page.route("**/data/canned_peaches.json", lambda route: route.fulfill(status=404))
    page.locator("#commodity-id").select_option("canned_peaches")
    page.wait_for_function("JSON.parse(document.querySelector('#recipe').value).commodityId === 'canned_peaches'")
    shaded_svg=b'<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><defs><linearGradient id="g"><stop offset="0" stop-color="#e7d2a8"/><stop offset="1" stop-color="#534238"/></linearGradient></defs><rect x="30" y="10" width="60" height="100" rx="5" fill="url(#g)" stroke="#ad9c85"/><rect x="31" y="30" width="58" height="60" fill="#fffdf9"/><circle cx="60" cy="60" r="18" fill="url(#g)"/></svg>'
    page.locator("#reference-file").set_input_files({"name":"shaded.svg","mimeType":"image/svg+xml","buffer":shaded_svg})
    page.wait_for_function("!document.querySelector('#trace-shaded').disabled")
    page.locator("#trace-action").select_option("add")
    page.locator("#trace-shaded").click()
    shaded=recipe()
    assert len(shaded["components"]) == 1
    assert len(set(shaded["components"][0]["toneField"]["values"])) > 5
    assert shaded["components"][0]["toneField"]["size"] == 40
    # New trace from independent line art layers on the existing stipple.
    page.locator("#reference-file").set_input_files({"name":"outline.svg","mimeType":"image/svg+xml","buffer":svg})
    page.wait_for_function("document.querySelector('#status').textContent.includes('Reference loaded')")
    page.locator("#trace-regions").click()
    layered=recipe()
    assert len(layered["components"])==2
    assert layered["components"][0]==shaded["components"][0]
    assert layered["components"][1]["inkOnly"] is True
    page.locator("#trace-silhouette").click()
    layered2=recipe()
    assert len(layered2["components"])==3
    assert layered2["components"][:2]==layered["components"]
    assert layered2["components"][2]["inkOnly"] is True
    assert len(set(c["id"] for c in layered2["components"]))==3
    page.locator("#undo").click()
    assert recipe()==layered
    page.locator("#layer-type").select_option("filled")
    assert "inkOnly" not in recipe()["components"][1]
    page.locator("#undo").click()
    assert recipe()==layered
    page.locator("#undo").click()
    assert recipe()==shaded
    with page.expect_download() as info:
        page.locator("#export-recipe").click()
    assert info.value.suggested_filename == "canned_peaches.json"
    page.locator("#new-construction").click()
    assert not recipe()["components"]
    page.locator("#undo").click()
    assert recipe() == shaded
    page.locator("#remove-tone").click()
    assert "toneField" not in recipe()["components"][0]
    page.locator("#undo").click()
    assert recipe() == shaded
    page.screenshot(path="benchmarks/lab-reference-studio.png",full_page=True)
    ref_metrics=page.evaluate("""async () => {
      const {EngravingEngine}=await import('./src/engine.js');
      const {toolsReference,goldReference}=await import('./src/reference/presets.js');
      const engine=new EngravingEngine(),rows=[];
      for(const recipe of [toolsReference(),goldReference()])for(const width of [40,80,128,256]){
        const a=engine.render(recipe,{width,background:'transparent'});
        const b=engine.render(JSON.parse(JSON.stringify(recipe)),{width,background:'transparent'});
        const d=a.canvas.getContext('2d').getImageData(0,0,width,width).data;
        let ink=0;for(let i=0;i<d.length;i+=4)if(d[i]<170&&d[i+3]>64)ink++;
        if(ink<5||d[3]!==0||a.canvas.toDataURL()!==b.canvas.toDataURL())throw Error('Reference raster failed: '+width);
        rows.push({components:recipe.components.length,width,ink,renderMs:a.renderMs,recipeBytes:a.recipeBytes});
      }
      return rows;
    }""")
    print("REFERENCE_METRICS",json.dumps(ref_metrics,separators=(",",":")))
    page.set_viewport_size({"width":390,"height":844})
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    assert not errors, errors
    browser.close()
    print("Browser smoke test passed")
