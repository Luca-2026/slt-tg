"""Desktop/touch acceptance: coverage controls, front speakers, variants and contact-only local export."""
import asyncio,json
from pathlib import Path
from playwright.async_api import async_playwright
OUT=Path('/tmp/browser/planner-layout');OUT.mkdir(parents=True,exist_ok=True)
async def check(browser,width,height,touch):
 context=await browser.new_context(viewport={'width':width,'height':height},has_touch=touch,accept_downloads=True)
 page=await context.new_page();errors=[];requests=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('request',lambda r:requests.append(r.post_data or '') if '/api/room-planner.php' in r.url else None)
 await page.goto('http://localhost:8080/konferenzraumplaner',wait_until='networkidle')
 await page.get_by_role('button',name='Nur Essenzielle',exact=True).click(timeout=30000)
 await page.get_by_label('Mikrofonierung',exact=False).select_option('shure-mxa920')
 await page.get_by_label('Wiedergabe',exact=False).select_option('front-column')
 await page.locator('[data-scene-ready=true]').wait_for(timeout=30000)
 assert await page.get_by_label('Firma *',exact=True).count()==0
 # Controls share state with 2D and retain geometry while toggling visibility.
 toggle=page.get_by_role('checkbox',name='Kamera H/V',exact=True)
 await toggle.uncheck();assert not await toggle.is_checked();await toggle.check()
 speaker=page.locator('[data-object="speaker-0"]');await speaker.scroll_into_view_if_needed()
 before=float(await speaker.get_attribute('data-x'))
 if touch:
  svg=page.locator('svg[aria-label^="Maßstäblicher 2D"]');y=float(await speaker.get_attribute('data-y'))
  pos=await svg.evaluate('(s,p)=>{let v=s.createSVGPoint();v.x=p.x;v.y=p.y;let q=v.matrixTransform(s.getScreenCTM());return {x:q.x,y:q.y}}',{'x':before,'y':y})
  cdp=await context.new_cdp_session(page)
  await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pos]})
  await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':pos['x']+15,'y':pos['y']+8}]})
  await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 else:
  await speaker.focus();await page.keyboard.press('ArrowRight')
 assert float(await speaker.get_attribute('data-x'))>before
 await page.get_by_role('button',name='Aktuellen Stand als Variante sichern',exact=True).click()
 await page.get_by_label('Wiedergabe',exact=False).select_option('front-point')
 await page.get_by_role('button',name='Laden',exact=True).click()
 assert await page.get_by_label('Wiedergabe',exact=False).input_value()=='front-column'
 await page.get_by_role('button',name='Teilnehmer',exact=True).click()
 await page.wait_for_timeout(1000)
 await page.locator('.planner-scene').screenshot(path=str(OUT/f'participant-{width}.png'))
 await page.get_by_role('button',name='Übersicht',exact=True).click()
 await page.wait_for_timeout(300)
 await page.locator('.planner-scene').screenshot(path=str(OUT/f'coverage-{width}.png'))
 await page.get_by_role('button',name='JSON exportieren',exact=True).click()
 dialog=page.get_by_role('dialog')
 await dialog.get_by_role('button',name='Kontaktdaten bestätigen und exportieren',exact=True).click()
 assert await dialog.get_by_label('Firma *',exact=True).get_attribute('aria-invalid')=='true'
 for label,value in [('Firma *','Test GmbH'),('Ansprechpartner *','Test Person'),('E-Mail *','test@example.invalid'),('Standort / Ort *','Testort')]:await dialog.get_by_label(label,exact=True).fill(value)
 async with page.expect_download() as download:await dialog.get_by_role('button',name='Kontaktdaten bestätigen und exportieren',exact=True).click()
 dest=OUT/f'front-{width}.json';await (await download.value).save_as(dest)
 saved=json.loads(dest.read_text());assert saved['plan']['speakerId']=='front-column';assert saved['variants'][0]['plan']==saved['plan'] or saved['variants'][0]['plan']['speakers']==saved['plan']['speakers']
 async with page.expect_download() as download:await page.get_by_role('button',name='DXF exportieren',exact=True).click()
 dest=OUT/f'front-{width}.dxf';await (await download.value).save_as(dest)
 assert dest.read_text().count('8\nLAUTSPRECHER\n')==2
 await page.evaluate('window.print=()=>{}')
 await page.get_by_role('button',name='PDF-Bericht',exact=True).click()
 await page.locator('.planner-report-wrap').wait_for(state='attached')
 await page.emulate_media(media='print');await page.pdf(path=str(OUT/f'front-{width}.pdf'),format='A4')
 assert not any('test@example.invalid' in r or '"action":"save"' in r for r in requests)
 await page.emulate_media(media='screen')
 assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
 assert not errors,errors
 print(f'PASS {width}x{height}: front speaker move, coverage switches, variants, JSON/DXF/PDF; no contact transmission or runtime errors')
 await context.close()
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,args=["--enable-unsafe-swiftshader","--use-angle=swiftshader"])
  await check(browser,927,841,False)
  await check(browser,390,844,True)
  await browser.close()
asyncio.run(main())
