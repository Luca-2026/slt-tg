import asyncio,json
from pathlib import Path
from playwright.async_api import async_playwright
OUT=Path('/tmp/browser/planner-devices');OUT.mkdir(parents=True,exist_ok=True)
async def check(browser,width,height,touch):
 context=await browser.new_context(viewport={'width':width,'height':height},has_touch=touch,accept_downloads=True)
 page=await context.new_page();errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 await page.goto('http://localhost:8080/konferenzraumplaner',wait_until='networkidle')
 await page.get_by_role('button',name='Nur Essenzielle',exact=True).click(timeout=30000)
 await page.get_by_label('Breite in Metern',exact=True).fill('12')
 display=page.locator('[data-object="display"]')
 assert float(await display.get_attribute('data-x'))==6
 assert float(await page.locator('[data-object="camera"]').get_attribute('data-x'))==6
 await page.get_by_role('checkbox',name='Touchpanel am Tisch',exact=True).check()
 await page.get_by_role('checkbox',name='Tischanschlussfeld',exact=True).check()
 assert await page.locator('[data-object="touch-panel"]').count()==1
 assert await page.locator('[data-object="table-connection"]').count()==1
 # Actual display drag at its centre, with mouse or real CDP touch.
 await display.scroll_into_view_if_needed()
 svg=page.locator('svg[aria-label^="Maßstäblicher 2D"]')
 async def drag(obj,dx,dy):
  x=float(await obj.get_attribute('data-x'));y=float(await obj.get_attribute('data-y'))
  pos=await svg.evaluate('(s,p)=>{let v=s.createSVGPoint();v.x=p.x;v.y=p.y;let q=v.matrixTransform(s.getScreenCTM());return {x:q.x,y:q.y}}',{'x':x,'y':y})
  if touch:
   cdp=await context.new_cdp_session(page)
   await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pos]})
   await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':pos['x']+dx,'y':pos['y']+dy}]})
   await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  else:
   await page.mouse.move(pos['x'],pos['y']);await page.mouse.down();await page.mouse.move(pos['x']+dx,pos['y']+dy,steps=5);await page.mouse.up()
  return x
 before=await drag(display,25,12)
 after=float(await display.get_attribute('data-x'));assert after>before
 camera_x=float(await page.locator('[data-object="camera"]').get_attribute('data-x'));assert abs(camera_x-after)<.001
 table=page.locator('[data-object="table"]');await table.scroll_into_view_if_needed()
 panel_before=float(await page.locator('[data-object="touch-panel"]').get_attribute('data-x'))
 # Free tabletop away from optional devices, so they do not mask pointer events.
 await table.focus();await page.keyboard.press('ArrowRight')
 assert float(await page.locator('[data-object="touch-panel"]').get_attribute('data-x'))>panel_before
 await page.get_by_role('button',name='Aktuellen Stand als Variante sichern',exact=True).click()
 await page.get_by_role('checkbox',name='Touchpanel am Tisch',exact=True).uncheck()
 await page.get_by_role('button',name='Laden',exact=True).click()
 assert await page.get_by_role('checkbox',name='Touchpanel am Tisch',exact=True).is_checked()
 await page.locator('.planner-scene').scroll_into_view_if_needed()
 await page.wait_for_timeout(1500)
 await page.locator('.planner-scene').screenshot(path=str(OUT/f'devices-{width}.png'))
 await page.get_by_role('region',name='Verkabelungsanforderungen',exact=True).screenshot(path=str(OUT/f'cabling-{width}.png'))
 await page.get_by_role('button',name='JSON exportieren',exact=True).click()
 dialog=page.get_by_role('dialog')
 for label,value in [('Firma *','Test GmbH'),('Ansprechpartner *','Test Person'),('E-Mail *','test@example.invalid'),('Standort / Ort *','Testort')]:await dialog.get_by_label(label,exact=True).fill(value)
 async with page.expect_download() as download:await dialog.get_by_role('button',name='Kontaktdaten bestätigen und exportieren',exact=True).click()
 dest=OUT/f'devices-{width}.json';await (await download.value).save_as(dest)
 saved=json.loads(dest.read_text());assert saved['plan']['touchPanel'] and saved['plan']['tableConnection'];assert abs(saved['plan']['display']['x']-after)<.001;assert saved['variants'][0]['plan']['display']==saved['plan']['display']
 async with page.expect_download() as download:await page.get_by_role('button',name='DXF exportieren',exact=True).click()
 dest=OUT/f'devices-{width}.dxf';await (await download.value).save_as(dest)
 assert all(layer in dest.read_text() for layer in ['DISPLAY','TOUCHPANEL','TISCHANSCHLUSSFELD'])
 await page.evaluate('window.print=()=>{}');await page.get_by_role('button',name='PDF-Bericht',exact=True).click()
 await page.locator('.planner-report-wrap').wait_for(state='attached');await page.emulate_media(media='print');await page.pdf(path=str(OUT/f'devices-{width}.pdf'),format='A4')
 await page.emulate_media(media='screen');assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');assert not errors,errors
 print(f'PASS {width}: relative resize, real display drag, camera follows, optional desk devices follow table, variant/JSON/DXF/PDF, no runtime errors')
 await context.close()
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  await check(browser,927,841,False);await check(browser,390,844,True)
  await browser.close()
asyncio.run(main())
