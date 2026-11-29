import asyncio,json,subprocess,tempfile,os,shutil
from pathlib import Path
from playwright.async_api import async_playwright
OUT=Path('/tmp/browser/free-planner');OUT.mkdir(parents=True,exist_ok=True)
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  context=await browser.new_context(viewport={'width':927,'height':841},accept_downloads=True)
  work=Path(tempfile.mkdtemp(prefix='slt-free-hosting-'));config=work/'config.json';config.write_text(json.dumps({'SLT_PLANNER_STORAGE':str(work/'plans.json'),'SLT_PLANNER_LATEX':'0'}));config.chmod(0o600)
  env=dict(os.environ);env['SLT_PLANNER_CONFIG']=str(config)
  server=subprocess.Popen([os.environ.get('PHP_BINARY','php'),'-S','127.0.0.1:19582','-t','public'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
  async def forward(route):
   headers=dict(route.request.headers);headers.pop('host',None);headers.pop('content-length',None)
   res=await route.fetch(url='http://127.0.0.1:19582/api/room-planner.php',headers=headers,method='POST',post_data=route.request.post_data_buffer);await route.fulfill(response=res)
  await context.route('**/api/room-planner.php',forward)
  page=await context.new_page();errors=[];api=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('request',lambda r:api.append(r.post_data or '') if '/api/room-planner.php' in r.url else None)
  await page.goto('http://localhost:8080/konferenzraumplaner',wait_until='domcontentloaded')
  accept=page.get_by_role('button',name='Nur Essenzielle',exact=True)
  await page.get_by_role('button',name='Nur Essenzielle',exact=True).wait_for();await accept.click()
  assert await page.get_by_label('Breite in Metern').is_enabled()
  assert await page.get_by_label('Firma *',exact=True).count()==0
  await page.emulate_media(media='print');assert await page.locator('.planner-report-wrap').count()==0;await page.emulate_media(media='screen')
  await page.get_by_label('Breite in Metern').fill('8.5')
  await page.get_by_label('Höhe in Metern',exact=True).fill('2.4')
  scene=page.get_by_label('Interaktive 3D-Raumszene');await page.locator('[data-scene-ready=true]').wait_for(timeout=30000)
  await scene.screenshot(path=str(OUT/'walls-2_4.png'))
  await page.get_by_label('Höhe in Metern',exact=True).fill('5')
  await page.wait_for_timeout(400);await scene.screenshot(path=str(OUT/'walls-5.png'))
  assert (OUT/'walls-2_4.png').read_bytes()!=(OUT/'walls-5.png').read_bytes()
  table=page.locator('[data-object=table]');before=float(await table.get_attribute('data-x'));await table.focus();await page.keyboard.press('ArrowRight');assert float(await table.get_attribute('data-x'))>before
  await page.get_by_role('button',name='Aktuellen Stand als Variante sichern').click()
  await page.get_by_role('button',name='Vorauswahl übernehmen').click()
  assert not (work/'plans.json').exists(), 'planning must not create customer records'
  await page.get_by_role('button',name='JSON exportieren',exact=True).click()
  modal=page.get_by_role('dialog');await modal.wait_for()
  await modal.get_by_role('button',name='Kontaktdaten bestätigen und exportieren').click()
  assert await modal.get_by_label('Firma *',exact=True).get_attribute('aria-invalid')=='true'
  assert not any('"action":"save"' in r for r in api)
  for label,value in [('Firma *','Test GmbH'),('Ansprechpartner *','Test Person'),('E-Mail *','test@example.invalid'),('Standort / Ort *','Testort')]:await modal.get_by_label(label,exact=True).fill(value)
  await modal.screenshot(path=str(OUT/'export-contact.png'))
  async with page.expect_download() as download:await modal.get_by_role('button',name='Kontaktdaten bestätigen und exportieren').click()
  await (await download.value).save_as(OUT/'plan.json')
  saved=json.loads((OUT/'plan.json').read_text());assert saved['plan']['height']==5 and saved['plan']['width']==8.5 and len(saved['variants'])==1
  assert 'test@example.invalid' not in json.dumps(saved)
  assert (work/'plans.json').exists()
  assert saved['plan']['height']==5
  async with page.expect_download() as download:await page.get_by_role('button',name='DXF exportieren',exact=True).click()
  await (await download.value).save_as(OUT/'plan.dxf')
  async with page.expect_download() as pdf:await page.get_by_role('button',name='PDF-Bericht',exact=True).click()
  await (await pdf.value).save_as(OUT/'php-report.pdf')
  assert (OUT/'php-report.pdf').read_bytes().startswith(b'%PDF-')
  await page.evaluate('window.print=()=>{}');await page.get_by_role('button',name='Bericht anzeigen / drucken',exact=True).click();await page.locator('.planner-report-wrap').wait_for(state='attached')
  await page.emulate_media(media='print');await page.pdf(path=str(OUT/'report.pdf'),format='A4')
  assert any('test@example.invalid' in r for r in api)
  # Owned save errors must stop exports, not silently fall back to preview.
  await context.unroute('**/api/room-planner.php');await context.route('**/api/room-planner.php',lambda r:r.fulfill(status=503,content_type='application/json',body=json.dumps({'success':False,'error':'Speichertest fehlgeschlagen'})))
  await page.emulate_media(media='screen');await page.get_by_role('button',name='JSON exportieren',exact=True).click();await page.get_by_role('status').filter(has_text='Speichertest fehlgeschlagen').wait_for()
  assert not errors,errors
  server.terminate();server.wait();shutil.rmtree(work)
  print('PASS PHP: free planning creates no record; contact at export; owned JSON/DXF/PDF/print; variants; failed save blocks output')
  await browser.close()
asyncio.run(main())
