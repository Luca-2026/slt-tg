import asyncio
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
  for width,height,touch in [(927,841,False),(390,844,True)]:
   context=await browser.new_context(viewport={'width':width,'height':height},has_touch=touch)
   page=await context.new_page()
   await page.goto('http://localhost:8080/konferenzraumplaner',wait_until='networkidle')
   await page.get_by_role('button',name='Nur Essenzielle',exact=True).click(timeout=30000)
   await page.locator('.planner-scene').scroll_into_view_if_needed()
   await page.locator('[data-scene-ready=true]').wait_for(timeout=30000)
   await page.wait_for_timeout(700)
   pos=await page.evaluate('''async()=>{
    const url=performance.getEntriesByType('resource').find(x=>x.name.includes('/react-three_fiber.mjs')).name;
    const fiber=await import(url);const canvas=document.querySelector('.planner-scene canvas');const state=fiber._roots.get(canvas).store.getState();
    let display;state.scene.traverse(o=>{if(o.userData.label==='Display')display=o;});
    const point=display.position.clone();point.project(state.camera);const r=canvas.getBoundingClientRect();
    return {x:r.x+(point.x+1)*r.width/2,y:r.y+(1-point.y)*r.height/2};
   }''')
   before=float(await page.locator('[data-object="display"]').get_attribute('data-x'))
   if touch:
    cdp=await context.new_cdp_session(page)
    await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[pos]})
    for step in range(1,6):await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':pos['x']+step*4,'y':pos['y']+step*2}]})
    await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   else:
    await page.mouse.move(pos['x'],pos['y']);await page.mouse.down();await page.mouse.move(pos['x']+35,pos['y']+15,steps=8);await page.mouse.up()
   after=float(await page.locator('[data-object="display"]').get_attribute('data-x'))
   assert abs(after-before)>.01,(width,pos,before,after)
   await page.locator('.planner-scene').screenshot(path=f'/tmp/browser/planner-devices/drag3d-{width}.png')
   print(f'PASS 3D real {"touch" if touch else "mouse"} display drag {width}: x {before:.3f} -> {after:.3f}')
   await context.close()
  await browser.close()
asyncio.run(main())
