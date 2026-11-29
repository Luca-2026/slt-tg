import asyncio
import json
import os
import random
import shutil
import subprocess
import tempfile
from pathlib import Path
from playwright.async_api import async_playwright

PHP_BINARY = os.environ.get("PHP_BINARY", "php")
REVIEW_TOKEN = "synthetic-review-token-for-local-e2e-only"
OUTPUT = Path("/tmp/browser/slt-room-planner-e2e")
OUTPUT.mkdir(parents=True, exist_ok=True)
WORK = Path(tempfile.mkdtemp(prefix="slt-planner-e2e-"))
(WORK / "sessions").mkdir()
STORAGE = WORK / "plans.sqlite"
PORT = 19700 + random.randrange(300)
BACKEND_URL = f"http://127.0.0.1:{PORT}/api/room-planner.php"
runtime_errors = []
api_save_count = 0


async def attach_api(context):
    async def block_external(route):
        url = route.request.url
        if url.startswith("http://localhost:8080/"):
            await route.continue_()
        else:
            await route.abort("blockedbyclient")

    async def forward_api(route):
        global api_save_count
        request = route.request
        assert "?" not in request.url, "No PII or action in request URL"
        body = request.post_data or ""
        assert "data:image" not in body, "Floor plan image data must stay local"
        if '"action":"save"' in body:
            api_save_count += 1
        headers = dict(request.headers)
        headers.pop("host", None)
        headers.pop("content-length", None)
        response = await route.fetch(url=BACKEND_URL, method="POST", headers=headers, post_data=request.post_data_buffer)
        await route.fulfill(response=response)

    await context.route("**/*", block_external)
    await context.route("**/api/room-planner.php", forward_api)
    return forward_api


async def review_records(playwright):
    request = await playwright.request.new_context()
    try:
        json_headers = {"Content-Type": "application/json", "Accept": "application/json"}
        session_response = await request.post(BACKEND_URL, headers=json_headers, data=json.dumps({"action": "session"}))
        session_body = await session_response.json()
        assert session_response.ok and session_body["success"] is True
        response = await request.post(BACKEND_URL, headers={**json_headers, "X-CSRF-Token": session_body["csrf"], "Authorization": f"Bearer {REVIEW_TOKEN}"}, data=json.dumps({"action": "review"}))
        body = await response.json()
        assert response.ok and body["success"] is True
        return body["entries"]
    finally:
        await request.dispose()


async def dismiss_cookies(page):
    button = page.get_by_role("button", name="Nur Essenzielle")
    if await button.is_visible():
        await button.click()


async def open_planner(page):
    page.on("pageerror", lambda error: runtime_errors.append(str(error)))
    await page.goto("http://localhost:8080/konferenzraumplaner", wait_until="domcontentloaded")
    await dismiss_cookies(page)
    await page.locator('[data-scene-ready="true"]').wait_for(timeout=90000)


async def unlock(page, company):
    await page.get_by_role("button", name="Kontakt prüfen und eigene Planung anlegen").click()
    assert await page.get_by_text("Bitte die Firma mit mindestens zwei Zeichen angeben.").is_visible()
    await page.get_by_label("Firma *").fill(company)
    await page.get_by_label("Ansprechpartner *").fill("Lokaler Testkontakt")
    await page.get_by_label("E-Mail *").fill("test@example.invalid")
    await page.get_by_label("Standort / Ort *").fill("Testort")
    await page.get_by_role("button", name="Kontakt prüfen und eigene Planung anlegen").click()
    await page.get_by_role("heading", name=f"{company} · Testort").wait_for(timeout=15000)
    assert await page.get_by_label("Breite in Metern").is_enabled()


async def download_from(page, button_name, destination):
    async with page.expect_download(timeout=30000) as pending:
        await page.get_by_role("button", name=button_name).click()
    download = await pending.value
    await download.save_as(destination)
    return Path(destination)


async def run_flow(playwright, server):
    global api_save_count
    browser = await playwright.chromium.launch(headless=True)
    try:
        desktop_context = await browser.new_context(viewport={"width": 1440, "height": 1000}, accept_downloads=True)
        await attach_api(desktop_context)
        page = await desktop_context.new_page()
        page.set_default_timeout(20000)
        await open_planner(page)
        assert await page.get_by_label("Breite in Metern").is_disabled()
        assert await page.get_by_role("button", name="DXF exportieren").is_disabled()
        await page.emulate_media(media="print")
        assert await page.locator("#planner-print-report").count() == 0, "Native print must not expose a report before confirmed contact creation"
        await page.emulate_media(media="screen")
        await page.get_by_label("Interaktive 3D-Raumszene").screenshot(path=str(OUTPUT / "desktop-scene.png"))
        await unlock(page, "Synthetische Desktop GmbH")

        seats = page.get_by_label("Anzahl Sitzplätze")
        await seats.focus()
        await seats.press("Home")
        for _ in range(10):
            await seats.press("ArrowRight")
        assert await seats.input_value() == "12"
        await page.get_by_label("Kamera / Videobar").select_option("aver-cam520-pro3")
        await page.get_by_label("Mikrofonierung").select_option("shure-mxa920")
        await page.get_by_label("Wiedergabe").select_option("yamaha-vxc4")
        await page.get_by_role("button", name="Aktuellen Stand als Variante sichern").click()
        await seats.focus()
        await seats.press("ArrowRight")
        await seats.press("ArrowRight")
        await page.get_by_role("button", name="Aktuellen Stand als Variante sichern").click()
        assert await page.get_by_role("button", name="Laden").count() == 2

        table = page.locator('[data-object="table"]')
        table_before = float(await table.get_attribute("data-x"))
        await table.scroll_into_view_if_needed()
        box = await table.bounding_box()
        assert box
        # Die Raummitte liegt unter dem MXA920; eine freie Tischfläche daneben ziehen.
        start_x = box["x"] + box["width"] * 0.25
        start_y = box["y"] + box["height"] * 0.5
        assert await page.evaluate("([x,y]) => document.elementFromPoint(x,y)?.closest('[data-object]')?.getAttribute('data-object')", [start_x, start_y]) == "table"
        await page.mouse.move(start_x, start_y)
        await page.mouse.down()
        await page.mouse.move(start_x + 35, start_y + 18, steps=5)
        await page.mouse.up()
        table_after = float(await table.get_attribute("data-x"))
        assert table_after != table_before, "2D table should move with pointer"

        camera = page.locator('[data-object="camera"]')
        camera_before = float(await camera.get_attribute("data-x"))
        await camera.focus()
        await camera.press("ArrowRight")
        assert float(await camera.get_attribute("data-x")) > camera_before, "Camera should move with keyboard"

        json_path = await download_from(page, "Jetzt speichern + JSON", OUTPUT / "desktop-plan.json")
        exported = json.loads(json_path.read_text())
        assert exported["plan"]["seatCount"] == 14
        assert len(exported["variants"]) == 2
        assert "test@example.invalid" not in json_path.read_text()
        assert abs(exported["plan"]["table"]["x"] - table_after) < 0.001

        dxf_path = await download_from(page, "DXF exportieren", OUTPUT / "desktop-plan.dxf")
        assert dxf_path.read_text().endswith("0\nEOF\n")
        tex_path = await download_from(page, "LaTeX-Vorlage", OUTPUT / "desktop-report.tex")
        assert "Synthetische Desktop GmbH" in tex_path.read_text()
        pdf_path = await download_from(page, "PDF mit PHP-Fallback", OUTPUT / "desktop-report.pdf")
        assert pdf_path.read_bytes()[:5] == b"%PDF-"
        pdf_info = subprocess.check_output(["pdfinfo", str(pdf_path)], text=True)
        assert int(pdf_info.split("Pages:")[1].splitlines()[0].strip()) >= 2
        pdf_text = subprocess.check_output(["pdftotext", str(pdf_path), "-"], text=True)
        assert "MODELLANSICHTEN" in pdf_text and "Massstablicher Grundriss" in pdf_text and "Raeumliche Modellansicht" in pdf_text

        await page.evaluate("window.__printed = false; window.print = () => { window.__printed = true; }")
        await page.get_by_role("button", name="Bericht anzeigen / drucken").click()
        await page.wait_for_function("window.__printed === true")
        assert await page.locator("#planner-print-report").is_visible()
        assert await page.get_by_test_id("report-model-2d").is_visible()
        assert await page.get_by_test_id("report-model-3d").is_visible()
        await page.emulate_media(media="print")
        assert not await page.locator("header.fixed").is_visible(), "Global navigation must not overlay the printable report"
        await page.locator("#planner-print-report").screenshot(path=str(OUTPUT / "browser-print-report.png"))
        await page.emulate_media(media="screen")

        await page.locator('input[type="file"]').set_input_files(str(pdf_path))
        floor_canvas = page.locator("canvas[aria-label^='Grundriss:']")
        await floor_canvas.wait_for(timeout=30000)
        floor_box = await floor_canvas.bounding_box()
        assert floor_box
        await floor_canvas.click(position={"x": int(floor_box["width"] * 0.25), "y": int(floor_box["height"] * 0.3)})
        await floor_canvas.click(position={"x": int(floor_box["width"] * 0.65), "y": int(floor_box["height"] * 0.3)})
        await page.get_by_label("Reale Distanz der Punkte in Metern").fill("4")
        await page.get_by_role("button", name="Maßstab kalibrieren").click()
        assert await page.locator("svg image[aria-label^='Kalibrierter Grundriss']").count() == 1
        await page.get_by_label("Maßstäblicher 2D-Grundriss mit Kamera-, Mikrofon- und Lautsprecherbereichen").screenshot(path=str(OUTPUT / "desktop-calibrated-2d.png"))

        await page.goto("http://localhost:8080/konferenzraumplaner/pruefliste", wait_until="domcontentloaded")
        await page.get_by_label("SLT-Prüfschlüssel").fill(REVIEW_TOKEN)
        await page.get_by_role("button", name="Prüfliste geschützt laden").click()
        await page.get_by_role("heading", name="Synthetische Desktop GmbH").wait_for()
        await page.get_by_label("Prüfstatus für Synthetische Desktop GmbH").select_option("in-pruefung")
        await page.get_by_text("Prüfstatus wurde vom Server bestätigt.").wait_for()
        assert "test@example.invalid" not in page.url
        await page.screenshot(path=str(OUTPUT / "desktop-review.png"))
        await desktop_context.close()

        mobile_context = await browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, reduced_motion="reduce", accept_downloads=True)
        await attach_api(mobile_context)
        mobile = await mobile_context.new_page()
        mobile.set_default_timeout(20000)
        await open_planner(mobile)
        await unlock(mobile, "Synthetische Mobil GmbH")
        mobile_table = mobile.locator('[data-object="table"]')
        mobile_before = float(await mobile_table.get_attribute("data-x"))
        await mobile_table.scroll_into_view_if_needed()
        mobile_box = await mobile_table.bounding_box()
        assert mobile_box
        cdp = await mobile_context.new_cdp_session(mobile)
        x = mobile_box["x"] + mobile_box["width"] * 0.25
        y = mobile_box["y"] + mobile_box["height"] * 0.5
        assert await mobile.evaluate("([x,y]) => document.elementFromPoint(x,y)?.closest('[data-object]')?.getAttribute('data-object')", [x, y]) == "table"
        await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y, "id": 1}]})
        await cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x + 28, "y": y + 12, "id": 1}]})
        await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        assert float(await mobile_table.get_attribute("data-x")) != mobile_before, "2D table should move with touch"
        assert not await mobile.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
        await download_from(mobile, "DXF exportieren", OUTPUT / "mobile-plan.dxf")
        await mobile.get_by_label("Maßstäblicher 2D-Grundriss mit Kamera-, Mikrofon- und Lautsprecherbereichen").screenshot(path=str(OUTPUT / "mobile-2d.png"))
        await mobile_context.close()

        failure_context = await browser.new_context()
        async def failure_api(route):
            body = json.loads(route.request.post_data or "{}")
            if body.get("action") == "session":
                await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True, "csrf": "synthetic-csrf", "capabilities": {"persistence": True, "pdfEngine": "php", "reviewEnabled": False}}))
            else:
                await route.fulfill(status=503, content_type="application/json", body=json.dumps({"success": False, "error": "Synthetischer Transportfehler: nichts gespeichert."}))
        await failure_context.route("**/api/room-planner.php", failure_api)
        failure = await failure_context.new_page()
        await failure.goto("http://localhost:8080/konferenzraumplaner", wait_until="domcontentloaded")
        await dismiss_cookies(failure)
        await failure.get_by_label("Firma *").fill("Transportfehler GmbH")
        await failure.get_by_label("Ansprechpartner *").fill("Lokaler Test")
        await failure.get_by_label("E-Mail *").fill("failure@example.invalid")
        await failure.get_by_label("Standort / Ort *").fill("Testort")
        await failure.get_by_role("button", name="Kontakt prüfen und eigene Planung anlegen").click()
        await failure.get_by_text("Synthetischer Transportfehler: nichts gespeichert.").wait_for()
        assert await failure.get_by_label("Firma *").input_value() == "Transportfehler GmbH"
        assert await failure.get_by_label("Breite in Metern").is_disabled()
        await failure_context.close()

        transfer_context = await browser.new_context(accept_downloads=True)
        transfer_api = await attach_api(transfer_context)
        transfer = await transfer_context.new_page()
        transfer.set_default_timeout(20000)
        transfer_downloads = []
        transfer.on("download", lambda download: transfer_downloads.append(download.suggested_filename))
        await open_planner(transfer)
        await unlock(transfer, "Synthetische Transfer GmbH")
        before_failure = next(entry for entry in await review_records(playwright) if entry["contact"]["company"] == "Synthetische Transfer GmbH")
        transfer_seats = transfer.get_by_label("Anzahl Sitzplätze")
        await transfer_seats.focus()
        await transfer_seats.press("Home")
        for _ in range(8):
            await transfer_seats.press("ArrowRight")
        assert await transfer_seats.input_value() == "10"

        async def reject_update(route):
            await route.fulfill(status=503, content_type="application/json", body=json.dumps({"success": False, "error": "Synthetischer Übertragungsfehler: Export nicht gestartet."}))
        await transfer_context.unroute("**/api/room-planner.php", transfer_api)
        await transfer_context.route("**/api/room-planner.php", reject_update)
        await transfer.get_by_role("button", name="Jetzt speichern + JSON").click()
        await transfer.get_by_text("Synthetischer Übertragungsfehler: Export nicht gestartet.").wait_for()
        assert transfer_downloads == [], "A failed save must not start a download"
        assert await transfer_seats.input_value() == "10"
        assert await transfer.get_by_role("heading", name="Synthetische Transfer GmbH · Testort").is_visible()
        after_failure = next(entry for entry in await review_records(playwright) if entry["contact"]["company"] == "Synthetische Transfer GmbH")
        assert after_failure == before_failure, "Failed transfer must leave the complete review record unchanged"

        await transfer_context.unroute("**/api/room-planner.php", reject_update)
        await transfer_context.route("**/api/room-planner.php", transfer_api)
        retry_path = await download_from(transfer, "Jetzt speichern + JSON", OUTPUT / "transfer-retry.json")
        assert json.loads(retry_path.read_text())["plan"]["seatCount"] == 10
        after_retry = next(entry for entry in await review_records(playwright) if entry["contact"]["company"] == "Synthetische Transfer GmbH")
        assert after_retry["plan"]["seatCount"] == 10
        await transfer_context.close()

        assert runtime_errors == []
        assert api_save_count >= 10
        print(json.dumps({"result": "passed", "desktop": "contact, drag, keyboard, variants, JSON, DXF, LaTeX, PDF, print, PDF calibration, review", "mobile": "contact, touch drag, DXF, overflow", "negative": "contact 503 retains fields and stays locked; update 503 starts no export and preserves inputs and identical review record; retry persists and exports", "apiSaveCount": api_save_count, "runtimeErrors": runtime_errors}, ensure_ascii=False, indent=2))
    finally:
        await browser.close()


async def main():
    config = WORK / "room-planner-config.json"
    config.write_text(json.dumps({"SLT_PLANNER_STORAGE": str(STORAGE), "SLT_PLANNER_REVIEW_TOKEN": REVIEW_TOKEN, "SLT_PLANNER_LATEX": "0"}))
    config.chmod(0o600)
    env = {key: value for key, value in os.environ.items() if not key.startswith("SLT_PLANNER_")}
    env["SLT_PLANNER_CONFIG"] = str(config)
    server = subprocess.Popen([PHP_BINARY, "-d", f"session.save_path={WORK / 'sessions'}", "-S", f"127.0.0.1:{PORT}", "-t", "public"], cwd=os.getcwd(), env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for attempt in range(60):
            try:
                async with async_playwright() as playwright:
                    if attempt == 0:
                        pass
                    # Use Playwright's API request client for the readiness check.
                    request = await playwright.request.new_context()
                    try:
                        response = await request.post(BACKEND_URL, headers={"Content-Type": "application/json"}, data=json.dumps({"action": "session"}))
                        assert response.ok
                        break
                    finally:
                        await request.dispose()
            except Exception:
                if attempt == 59:
                    raise
                await asyncio.sleep(0.1)
        async with async_playwright() as playwright:
            await run_flow(playwright, server)
    finally:
        server.terminate()
        await asyncio.to_thread(server.wait)
        shutil.rmtree(WORK, ignore_errors=True)


asyncio.run(main())
