"""Synthetic local PHP persistence + optional real Cloud KI; no mail or production records."""
import asyncio
import json
import os
import random
import shutil
import subprocess
import tempfile
from pathlib import Path
from playwright.async_api import async_playwright

OUTPUT = Path('/tmp/browser/room-planner-advisor')
OUTPUT.mkdir(parents=True, exist_ok=True)
WORK = Path(tempfile.mkdtemp(prefix='planner-advisor-'))
(WORK / 'sessions').mkdir()
PORT = 20600 + random.randrange(300)
BACKEND = f'http://127.0.0.1:{PORT}/api/room-planner.php'
LAST_PLAN = {}
ERRORS = []

async def attach(context, real_ai):
    async def route_request(route):
        global LAST_PLAN
        if '/api/room-planner.php' not in route.request.url:
            if route.request.url.startswith('http://localhost:8080/'):
                await route.continue_()
            else:
                await route.abort('blockedbyclient')
            return
        assert '?' not in route.request.url
        data = json.loads(route.request.post_data or '{}')
        assert 'data:image' not in json.dumps(data)
        if data.get('action') == 'save':
            LAST_PLAN = data['plan']
        if data.get('action') == 'recommend' and not real_ai:
            assert set(data) == {'action', 'id', 'editToken'}
            await route.fulfill(status=200, content_type='application/json', body=json.dumps({'success': True, 'analyzedPlan': LAST_PLAN, 'advice': {'candidateId': 'yealink-a40:ceiling', 'summary': 'Synthetischer Mobiltest', 'reasons': ['Sitzgeometrie geprüft.'], 'checks': ['Akustik vor Ort prüfen.']}}))
            return
        headers = dict(route.request.headers)
        headers.pop('host', None)
        headers.pop('content-length', None)
        response = await route.fetch(url=BACKEND, method='POST', headers=headers, post_data=route.request.post_data_buffer, timeout=90000)
        await route.fulfill(response=response)
    await context.route('**/*', route_request)

async def open_planner(page):
    page.set_default_timeout(30000)
    page.on('pageerror', lambda error: ERRORS.append(str(error)))
    await page.goto('http://localhost:8080/konferenzraumplaner', wait_until='domcontentloaded')
    cookies = page.get_by_role('button', name='Nur Essenzielle')
    if await cookies.is_visible():
        await cookies.click()
    await page.locator('[data-scene-ready="true"]').wait_for(timeout=90000)

async def unlock(page, company):
    await page.get_by_label('Firma *').fill(company)
    await page.get_by_label('Ansprechpartner *').fill('Synthetischer Testkontakt')
    await page.get_by_label('E-Mail *').fill('test@example.invalid')
    await page.get_by_label('Standort / Ort *').fill('Testort')
    await page.get_by_role('button', name='Kontakt prüfen und eigene Planung anlegen').click()
    await page.get_by_role('heading', name=f'{company} · Testort').wait_for(timeout=20000)

async def run(playwright):
    browser = await playwright.chromium.launch(headless=True)
    try:
        desktop = await browser.new_context(viewport={'width': 1440, 'height': 1000}, reduced_motion='reduce')
        await attach(desktop, True)
        page = await desktop.new_page()
        await open_planner(page)
        assert await page.get_by_role('button', name='Mit KI bewerten').is_disabled()
        await page.emulate_media(media='print')
        assert await page.locator('#planner-print-report').count() == 0
        await page.emulate_media(media='screen')
        scene = page.get_by_label('Interaktive 3D-Raumszene')
        assert await scene.evaluate('(el) => getComputedStyle(el).backgroundColor') == 'rgb(0, 80, 125)'
        await scene.screenshot(path=str(OUTPUT / 'desktop-chairs-ci.png'))
        await page.get_by_role('heading', name='Grundriss und Sitzplatzprüfung', exact=True).scroll_into_view_if_needed()
        await page.locator('section:has(#plan-2d-title)').screenshot(path=str(OUTPUT / 'desktop-plan-chairs.png'))
        await unlock(page, 'Synthetische KI Desktop GmbH')
        await page.get_by_role('button', name='Mit KI bewerten').click()
        await page.get_by_text('KI-Vorschlag · fachlich zu bestätigen', exact=True).wait_for(timeout=100000)
        advisor = page.locator('section:has(#hardware-advisor-title)')
        await advisor.screenshot(path=str(OUTPUT / 'desktop-real-cloud-advice.png'))
        await page.get_by_role('button', name='KI-Vorschlag übernehmen').click()
        assert await page.get_by_label('Kamera / Videobar').input_value() in ['yealink-a40', 'logitech-rally-bar-mini', 'aver-cam520-pro3']
        # Editing invalidates the old model response, and exports still persist the accepted hardware.
        await page.get_by_role('button', name='Aktuellen Stand als Variante sichern').click()
        async with page.expect_download() as download:
            await page.get_by_role('button', name='Jetzt speichern + JSON').click()
        await (await download.value).save_as(OUTPUT / 'accepted-hardware.json')
        accepted = json.loads((OUTPUT / 'accepted-hardware.json').read_text())
        assert accepted['plan']['cameraId'] == await page.get_by_label('Kamera / Videobar').input_value()
        assert 'test@example.invalid' not in (OUTPUT / 'accepted-hardware.json').read_text()
        await desktop.close()

        mobile = await browser.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, reduced_motion='reduce')
        await attach(mobile, False)
        phone = await mobile.new_page()
        await open_planner(phone)
        await unlock(phone, 'Synthetische KI Mobil GmbH')
        await phone.get_by_role('button', name='Mit KI bewerten').click()
        await phone.get_by_text('Synthetischer Mobiltest').wait_for()
        await phone.get_by_role('button', name='KI-Vorschlag übernehmen').click()
        assert await phone.get_by_label('Mikrofonierung').input_value() == 'shure-mxa920'
        table = phone.locator('[data-object="table"]')
        await table.scroll_into_view_if_needed()
        before = float(await table.get_attribute('data-x'))
        box = await table.bounding_box()
        assert box
        x, y = box['x'] + box['width'] * 0.25, box['y'] + box['height'] * 0.5
        assert await phone.evaluate('([x,y]) => document.elementFromPoint(x,y)?.closest("[data-object]")?.getAttribute("data-object")', [x, y]) == 'table'
        cdp = await mobile.new_cdp_session(phone)
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + 18, 'y': y + 10}]})
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        assert float(await table.get_attribute('data-x')) != before
        assert await phone.get_by_text('Synthetischer Mobiltest').count() == 0
        await phone.locator('section:has(#hardware-advisor-title)').screenshot(path=str(OUTPUT / 'mobile-advice.png'))
        assert await phone.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
        assert not ERRORS, ERRORS
        await mobile.close()
        print(json.dumps({'desktop': 'real Cloud recommendation, confirmed local contact, hardware application, variant and saved JSON', 'mobile': 'mocked recommendation, hardware application, actual touch position change, stale advice cleared, no overflow', 'screenshots': str(OUTPUT), 'runtimeErrors': ERRORS}))
    finally:
        await browser.close()

async def main():
    # Only public integration address is read; do not log environment or secrets.
    values = {}
    for line in Path('.env').read_text().splitlines():
        if line.startswith('VITE_SUPABASE_URL='):
            values['cloud'] = line.split('=', 1)[1].strip().strip('"\'')
    assert values.get('cloud') and os.environ.get('SLT_PLANNER_AI_PROXY_SECRET')
    server = subprocess.Popen([os.environ.get('PHP_BINARY', 'php'), '-d', f'session.save_path={WORK / "sessions"}', '-S', f'127.0.0.1:{PORT}', '-t', 'public'], env={**os.environ, 'SLT_PLANNER_STORAGE': str(WORK / 'plans.json'), 'SLT_PLANNER_AI_URL': values['cloud'] + '/functions/v1/room-planner-advice', 'SLT_PLANNER_LATEX': '0'}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        async with async_playwright() as playwright:
            client = await playwright.request.new_context()
            for attempt in range(60):
                try:
                    response = await client.post(BACKEND, data=json.dumps({'action': 'session'}), headers={'Content-Type': 'application/json'})
                    assert (await response.json())['capabilities']['aiEnabled']
                    break
                except Exception:
                    if attempt == 59:
                        raise
                    await asyncio.sleep(0.1)
            await client.dispose()
            await run(playwright)
    finally:
        server.terminate()
        await asyncio.to_thread(server.wait)
        shutil.rmtree(WORK, ignore_errors=True)

if __name__ == '__main__':
    asyncio.run(main())