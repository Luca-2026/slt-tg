import asyncio,json
from pathlib import Path
from playwright.async_api import async_playwright
OUT=Path('/tmp/browser/local-planning');OUT.mkdir(parents=True,exist_ok=True)
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader']);ctx=await browser.new_context(viewport={'width':927,'height':841},accept_downloads=True)
  page=await ctx.new_page();errors=[];requests=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('request',lambda r:requests.append(r.post_data or '') if '/api/room-planner' in r.url else None)
  await page.goto('http://localhost:8080/konferenzraumplaner#planung-freischalten',wait_until='domcontentloaded')
  cookie=page.get_by_role('button',name='Nur Essenzielle');
  if await cookie.count():await cookie.click()
  await page.get_by_role('button',name='Kontakt prüfen und lokal testen').wait_for()
  assert await page.get_by_label('Breite in Metern').is_disabled()
  for label,value in [('Firma *','Local Test GmbH'),('Ansprechpartner *','Test Person'),('E-Mail *','test@example.invalid'),('Standort / Ort *','Testort')]:await page.get_by_label(label,exact=True).fill(value)
  await page.get_by_role('button',name='Kontakt prüfen und lokal testen').click()
  await page.get_by_role('heading',name='Local Test GmbH · Testort').wait_for()
  await page.get_by_label('Breite in Metern').fill('8.5')
  await page.get_by_role('button',name='Aktuellen Stand als Variante sichern').click()
  await page.get_by_role('button',name='Vorauswahl übernehmen').click()
  async with page.expect_download() as pending:await page.get_by_role('button',name='Jetzt speichern + JSON').click()
  await (await pending.value).save_as(OUT/'local.json')
  state=json.loads((OUT/'local.json').read_text());assert state['plan']['width']==8.5 and len(state['variants'])==1 and state['mode']=='local-test'
  stored=await page.evaluate('JSON.parse(localStorage.getItem("slt-av-room-planner-local-test-v1"))');assert stored==state
  assert 'test@example.invalid' not in json.dumps(stored)
  async with page.expect_download() as pending:await page.get_by_role('button',name='DXF exportieren').click()
  await (await pending.value).save_as(OUT/'local.dxf');assert (OUT/'local.dxf').read_text().endswith('0\nEOF\n')
  assert await page.get_by_role('button',name='PDF mit PHP-Fallback').is_disabled()
  assert await page.get_by_role('button',name='Mit KI bewerten').is_disabled()
  await page.get_by_role('heading',name='Local Test GmbH · Testort').scroll_into_view_if_needed();await page.screenshot(path=str(OUT/'active.png'))
  await page.evaluate('window.print=()=>{}');await page.get_by_role('button',name='Bericht anzeigen / drucken').click()
  await page.emulate_media(media='print');await page.pdf(path=str(OUT/'local-print.pdf'),format='A4');assert await page.locator('.planner-report-wrap').is_visible()
  await page.emulate_media(media='screen');await page.get_by_role('button',name='Lokale Testplanung beenden').click()
  assert await page.get_by_label('Breite in Metern').is_disabled();assert await page.evaluate('localStorage.getItem("slt-av-room-planner-local-test-v1")') is None
  assert all('"action":"session"' in r for r in requests),requests
  assert not errors,errors
  print('PASS: contact-gated local edit, hardware selection, variants, real storage readback, JSON/DXF/print, no backend save/contact transmission, disabled real AI/PHP outputs, clean exit')
  await browser.close()
asyncio.run(main())
