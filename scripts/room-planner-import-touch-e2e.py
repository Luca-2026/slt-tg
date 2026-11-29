import asyncio,json,os,subprocess,tempfile,shutil
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path.cwd();OUT=Path('/tmp/browser/room-import');OUT.mkdir(parents=True,exist_ok=True);WORK=Path(tempfile.mkdtemp(prefix='slt-import-'))
PHP=os.environ.get('PHP_BINARY','php')
DWG=os.environ['SLT_TEST_DWGREAD']
async def main():
 config=WORK/'config.json';config.write_text(json.dumps({'SLT_PLANNER_STORAGE':str(WORK/'plans.json'),'SLT_PLANNER_LATEX':'0','SLT_PLANNER_DWGREAD':DWG}));config.chmod(0o600)
 env={k:v for k,v in os.environ.items() if not k.startswith('SLT_PLANNER_')};env['SLT_PLANNER_CONFIG']=str(config)
 server=subprocess.Popen([PHP,'-S','127.0.0.1:19496','-t','public'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 try:
  async with async_playwright() as p:
   browser=await p.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
   ctx=await browser.new_context(accept_downloads=True,viewport={'width':390,'height':844},has_touch=True)
   async def forward(route):
    headers=dict(route.request.headers);headers.pop('host',None);headers.pop('content-length',None)
    name=route.request.url.split('/')[-1];res=await route.fetch(url='http://127.0.0.1:19496/api/'+name,headers=headers,method='POST',post_data=route.request.post_data_buffer)
    await route.fulfill(response=res)
   await ctx.route('**/api/room-planner*.php',forward)
   page=await ctx.new_page();page.set_default_timeout(30000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   await page.goto('http://localhost:8080/konferenzraumplaner',wait_until='domcontentloaded');await page.get_by_role('button',name='Nur Essenzielle').click()
   for filename in ['vector-multi-room.pdf','scan-multi-room.pdf','multi-room-r2000.dwg']:
    await page.get_by_label('PDF oder binäre DWG auswählen',exact=True).set_input_files(str(ROOT/'tests/fixtures/room-import'/filename))
    await page.get_by_text(filename,exact=False).wait_for();options=page.get_by_label('Raumkontur auswählen').locator('option');await options.nth(1).wait_for(state='attached',timeout=30000)
    print(filename,'rooms',await options.all_text_contents(),flush=True)
    assert await options.count()==2
    assert ('dwg' if filename.endswith('.dwg') else 'raster' if filename.startswith('scan') else 'vector') in (await options.nth(0).text_content())
    await page.get_by_label('Raumkontur auswählen').select_option('0')
    svg=page.get_by_label('Erkannte Räume und korrigierbare Kontur')
    await svg.screenshot(path=str(OUT/(filename+'-contours.png')))
    assert await page.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1')
    print('alerts',await page.get_by_role('alert').all_text_contents(),flush=True)
    assert await page.get_by_role('button',name='DXF exportieren').is_disabled()
    if filename.endswith('.pdf'):
     assert await page.get_by_role('button',name='Kontur und Maßstab bestätigen').is_disabled()
     for x,y in [(10,10),(210,10)]:
      pos=await svg.evaluate('(el,p)=>{const q=el.createSVGPoint();q.x=p[0];q.y=p[1];const t=q.matrixTransform(el.getScreenCTM());return {x:t.x,y:t.y}}',[x,y]);await page.mouse.click(pos['x'],pos['y'])
     await page.get_by_label('Import-Referenzmaß in Metern').fill('4')
    await svg.scroll_into_view_if_needed()
    before_edit=await svg.locator('polygon').nth(0).get_attribute('points')
    handle=svg.locator('circle').first;box=await handle.bounding_box()
    await handle.scroll_into_view_if_needed();box=await handle.bounding_box();cdp=await ctx.new_cdp_session(page)
    x=box['x']+box['width']/2;y=box['y']+box['height']/2
    await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+8,'y':y+8}]});await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    assert await svg.locator('polygon').nth(0).get_attribute('points')!=before_edit
    # Restore numeric vertex while keeping the reference points.
    await page.get_by_text('Eckpunkte korrigieren',exact=True).click()
    first=before_edit.split()[0].split(',')
    await page.get_by_label('Eckpunkt 1 x',exact=True).fill(first[0]);await page.get_by_label('Eckpunkt 1 y',exact=True).fill(first[1])
    await page.get_by_text('Eckpunkte korrigieren',exact=True).click()
    await page.get_by_label('Import-Raumhöhe in Metern').fill('3.2')
    await page.get_by_role('button',name='Kontur und Maßstab bestätigen').click()
    await page.get_by_role('button',name='Kontur bestätigt').wait_for()
    polygon=page.locator('svg[aria-label^="Maßstäblicher 2D-Grundriss"] > polygon')
    pts=await polygon.get_attribute('points');assert len(pts.split())>=6
    await page.get_by_label('Interaktive 3D-Raumszene').screenshot(path=str(OUT/(filename+'-scene.png')))
    if filename=='vector-multi-room.pdf':
     await page.get_by_label('PDF-Seite').select_option('2');await page.wait_for_timeout(1000);assert await options.count()==1
   # Current selection is a real DWG L-room with metre units; contact remains required.
   for label,value in [('Firma *','Import Test GmbH'),('Ansprechpartner *','Lokaler Test'),('E-Mail *','test@example.invalid'),('Standort / Ort *','Testort')]:await page.get_by_label(label).fill(value)
   await page.get_by_role('button',name='Kontakt prüfen und eigene Planung anlegen').click();await page.get_by_role('heading',name='Import Test GmbH · Testort').wait_for()
   await page.get_by_role('button',name='Aktuellen Stand als Variante sichern').click()
   for button,name in [('Jetzt speichern + JSON','plan.json'),('DXF exportieren','plan.dxf'),('PDF mit PHP-Fallback','report.pdf'),('LaTeX-Vorlage','report.tex')]:
    async with page.expect_download() as pending:await page.get_by_role('button',name=button).click()
    await (await pending.value).save_as(OUT/name)
   exported=json.loads((OUT/'plan.json').read_text());assert exported['plan']['width']==8 and exported['plan']['length']==8 and len(exported['plan']['outline'])==6 and exported['plan']['height']==3.2
   assert exported['variants'][0]['plan']['outline']==exported['plan']['outline']
   assert (OUT/'plan.dxf').read_text().count('8\nRAUM\n')==6
   before=await polygon.get_attribute('points')
   for bad in ['broken.pdf','broken.dwg']:
    await page.get_by_label('PDF oder binäre DWG auswählen',exact=True).set_input_files(str(ROOT/'tests/fixtures/room-import'/bad));await page.get_by_role('alert').wait_for();assert await polygon.get_attribute('points')==before
   assert not errors,errors
   print('PASS: direct previews, vector/scan/DWG, rooms/page, metric L-outline, contact gate, persisted variants, 4 exports and corrupt input preservation',flush=True)
   await browser.close()
 finally:server.terminate();server.wait();shutil.rmtree(WORK,ignore_errors=True)
asyncio.run(main())
