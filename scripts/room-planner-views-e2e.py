import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
from PIL import Image,ImageChops,ImageStat
OUT=Path('/tmp/browser/planner-views')
OUT.mkdir(parents=True, exist_ok=True)
def change(a,b):
 d=ImageChops.difference(Image.open(a).convert('RGB'),Image.open(b).convert('RGB'))
 return sum(ImageStat.Stat(d).mean)
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  for mobile in [False,True]:
   ctx=await browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':927,'height':809},has_touch=mobile,is_mobile=mobile)
   page=await ctx.new_page();page.set_default_timeout(20000)
   await page.goto('http://localhost:8080/konferenzraumplaner',wait_until='domcontentloaded')
   b=page.get_by_role('button',name='Nur Essenzielle')
   await b.wait_for();await b.click()
   canvas=page.locator('.planner-viewport canvas')
   for view in ['Gerätekamera','Teilnehmer']:
    await page.get_by_role('button',name=view,exact=True).click()
    await canvas.evaluate('(el)=>el.scrollIntoView({block:"center"})');await page.wait_for_timeout(1000)
    prefix=OUT/('touch-' if mobile else 'desktop-')
    a=str(prefix)+view+'-before.png';b=str(prefix)+view+'-after.png';c=str(prefix)+view+'-settled.png'
    await canvas.screenshot(path=a,timeout=20000)
    box=await canvas.bounding_box();x=box['x']+box['width']*.5;y=box['y']+box['height']*.5
    if mobile:
     cdp=await ctx.new_cdp_session(page)
     await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]})
     await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+40,'y':y+15,'id':1}]})
     await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:
     await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+60,y+20,steps=8);await page.mouse.up()
    await canvas.screenshot(path=b,timeout=20000)
    await page.wait_for_timeout(1800)
    await canvas.screenshot(path=c,timeout=20000)
    assert change(a,b)>1,(view,'no drag change')
    assert change(b,c)<0.05,(view,'unsolicited drift',change(b,c))
    dims=await canvas.bounding_box()
    assert abs(dims['width']-box['width'])<1 and abs(dims['height']-box['height'])<1
    await page.get_by_role('button',name='Ansicht zurücksetzen').click()
    assert await page.get_by_role('button',name=view,exact=True).get_attribute('aria-pressed')=='true'
    print('PASS', 'touch' if mobile else 'desktop',view,'manual drag, no drift, stable size, reset preserves view',flush=True)
   await ctx.close()
  await browser.close()
asyncio.run(main())
