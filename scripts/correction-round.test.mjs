/** Local-only Chromium regressions. Never send requests to production services. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdtemp, mkdir, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import os from "node:os";
import { loadRouteData, renderSnapshots } from "./prerender.mjs";
import { textDifference, visibleMainText } from "./prerender-checks.mjs";

const origin = process.env.CORRECTION_TEST_SOURCE ?? "http://localhost:8080";
if (!["localhost", "127.0.0.1"].includes(new URL(origin).hostname)) throw new Error("Tests require a local origin");
const screenshots = process.env.CORRECTION_SCREENSHOTS ?? "/tmp/browser/slt-correction/screenshots";
await mkdir(screenshots, { recursive: true });

async function safeContext(browser, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 1800 }, ...options });
  await context.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (["localhost", "127.0.0.1"].includes(url.hostname) || ["fonts.googleapis.com", "fonts.gstatic.com"].includes(url.hostname)) {
      await route.continue();
    } else await route.abort();
  });
  return context;
}

test("Project request: click/Enter, whitespace/email, room selection, back, intercepted success/error", { timeout: 120_000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await safeContext(browser);
    const calls = [];
    let response = { status: 200, body: { success: true } };
    await context.route("**/functions/v1/send-contact-email", async route => {
      if (route.request().method() === "OPTIONS") {
        await route.fulfill({ status: 200, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" } }); return;
      }
      calls.push(route.request().postDataJSON());
      await route.fulfill({ status: response.status, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify(response.body) });
    });
    const page = await context.newPage();
    await page.goto(`${origin}/projektanfrage`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Weiter", exact: true }).click();
    assert.equal(await page.locator("#company").evaluate(el => el === document.activeElement), true);
    const companyBox = await page.locator("#company").boundingBox();
    assert.ok(companyBox && companyBox.y >= 180 && companyBox.y + companyBox.height < 1800);
    for (const field of ["company", "contactName", "email"]) {
      assert.equal(await page.locator(`#${field}`).getAttribute("aria-invalid"), "true");
      const describedBy = await page.locator(`#${field}`).getAttribute("aria-describedby");
      assert.ok(describedBy && await page.locator(`#${describedBy}`).isVisible());
    }
    await page.screenshot({ path: `${screenshots}/project-required.png` });
    await page.locator("#company").fill("   ");
    await page.locator("#contactName").fill("   ");
    await page.locator("#email").fill("ungueltig");
    await page.locator("#email").press("Enter");
    assert.equal(await page.locator("#company").evaluate(el => el === document.activeElement), true);
    await page.locator("#company").fill("Lokale Testfirma");
    await page.locator("#contactName").fill("Jörg Müller");
    await page.locator("#email").press("Enter");
    assert.equal(await page.locator("#email").evaluate(el => el === document.activeElement), true);
    await page.locator("#email").fill("test@example.com");
    await page.locator("#email").press("Enter");
    await page.getByRole("button", { name: "Weiter", exact: true }).click();
    assert.equal(await page.locator("#boardroom").evaluate(el => el === document.activeElement), true);
    assert.equal(calls.length, 0);
    await page.getByRole("button", { name: "Zurück", exact: true }).click();
    assert.equal(await page.locator("#company").inputValue(), "Lokale Testfirma");
    assert.equal(await page.locator("#email").inputValue(), "test@example.com");
    await page.locator("#email").press("Enter");
    await page.getByRole("radio", { name: "Konferenzraum", exact: true }).check();
    await page.locator("#timeline").fill("In drei Monaten");
    await page.locator("#timeline").press("Enter");
    await page.getByRole("button", { name: "Zurück", exact: true }).click();
    assert.equal(await page.locator("#konferenz").getAttribute("aria-checked"), "true");
    assert.equal(await page.locator("#timeline").inputValue(), "In drei Monaten");
    await page.getByRole("button", { name: "Weiter", exact: true }).click();
    await page.getByRole("button", { name: "Weiter", exact: true }).click();
    await page.getByRole("button", { name: "Weiter", exact: true }).click();
    await page.getByRole("button", { name: "Anfrage absenden", exact: true }).press("Enter");
    assert.equal(await page.locator("#dsgvo").evaluate(el => el === document.activeElement), true);
    assert.equal(calls.length, 0);
    await page.locator("#dsgvo").check();
    response = { status: 500, body: { error: "Abgefangener lokaler Testfehler" } };
    await page.getByRole("button", { name: "Anfrage absenden", exact: true }).click();
    await page.getByText("Ihre Anfrage konnte nicht gesendet werden.", { exact: false }).waitFor();
    assert.equal(calls.length, 1);
    await page.screenshot({ path: `${screenshots}/project-error.png` });
    response = { status: 200, body: { success: false } };
    await page.getByRole("button", { name: "Anfrage absenden", exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('button[type="submit"]')?.disabled);
    assert.equal(await page.locator("main form").count(), 1);
    assert.equal(calls.length, 2);
    response = { status: 200, body: { success: true } };
    await page.getByRole("button", { name: "Anfrage absenden", exact: true }).press("Enter");
    await page.getByRole("heading", { name: "Vielen Dank für Ihre Anfrage!" }).waitFor();
    assert.equal(calls.length, 3);
    assert.equal(calls[2].name, "Jörg Müller");
    assert.equal(calls[2].roomType, "Konferenzraum");
    await page.screenshot({ path: `${screenshots}/project-success.png` });
    console.log("Projektanfrage: 3 abgefangene Antworten, 0 echte Versandaufrufe");
  } finally { await browser.close(); }
});

test("Homepage: one visible H1, single slogan, priority, links and accessible marquees", { timeout: 120_000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 1800 }]) {
      for (const reducedMotion of ["reduce", "no-preference"]) {
        const context = await safeContext(browser, { viewport, reducedMotion });
        const page = await context.newPage();
        const errors = [];
        const requestedImages = [];
        page.on("request", request => { if (request.resourceType() === "image") requestedImages.push(new URL(request.url()).pathname); });
        page.on("pageerror", error => errors.push(error.message));
        await page.goto(origin, { waitUntil: "networkidle" });
        const essentialCookies = page.getByRole("button", { name: "Nur Essenzielle", exact: true });
        if (await essentialCookies.isVisible()) await essentialCookies.click();
        const h1 = page.getByRole("heading", { level: 1 });
        assert.equal(await h1.count(), 1);
        assert.equal(await h1.isVisible(), true);
        const box = await h1.boundingBox();
        assert.ok(box && box.x >= 0 && box.x + box.width <= viewport.width && box.y >= 0 && box.y + box.height <= viewport.height);
        assert.equal(await page.locator('[data-home-hero] p').filter({ hasText: /^your digital future\.$/ }).count(), 1);
        assert.equal(await page.locator('link[rel="preload"][as="image"]').count(), 0);
        assert.equal(requestedImages.includes("/assets/hero-konferenzraum.jpg"), false);
        const image = page.locator("[data-home-hero] picture img");
        assert.equal(await image.getAttribute("fetchpriority"), "high");
        if (viewport.width > 640) assert.ok(await image.evaluate(el => el.complete && el.naturalWidth > 0 && el.currentSrc.endsWith("hero-konferenzraum.webp")));
        for (const target of ["/projektanfrage", "/projekte", "/managed-services"]) {
          const link = page.locator(`[data-home-hero] a[href="${target}"]`);
          assert.equal(await link.isVisible(), true);
          await link.click();
          assert.equal(new URL(page.url()).pathname, target);
          await page.goto(origin, { waitUntil: "networkidle" });
        }
        for (const [heading, count] of [["Vertrauen führender Unternehmen", 8], ["Unsere Technologiepartner", 15]]) {
          const section = page.locator("section").filter({ has: page.getByRole("heading", { name: heading, exact: true }) });
          assert.equal(await section.getByRole("link").count(), count);
          assert.equal(await section.locator('a[aria-hidden="true"][tabindex="-1"]').count(), count);
          const originals = section.locator('a:not([aria-hidden="true"])');
          for (let i = 0; i < count; i++) {
            await originals.nth(i).focus();
            assert.ok(await originals.nth(i).evaluate(el => el === document.activeElement));
          }
          const ax = await section.ariaSnapshot();
          assert.equal((ax.match(/- link /g) ?? []).length, count);
          const animation = await section.locator('[class*="animate-scroll-logos"]').evaluate(el => getComputedStyle(el).animationName);
          assert.equal(animation, "none"); // focus stops motion for keyboard users
          await originals.last().blur();
          if (reducedMotion === "reduce") assert.equal(await section.locator('[class*="animate-scroll-logos"]').evaluate(el => getComputedStyle(el).animationName), "none");
          else assert.equal(await section.locator('[class*="animate-scroll-logos"]').evaluate(el => getComputedStyle(el).animationName), "scroll-logos");
        }
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({ path: `${screenshots}/home-${viewport.width}-${reducedMotion}.png` });
        assert.deepEqual(errors, []);
        console.log(`Homepage ${viewport.width}px ${reducedMotion}: H1 sichtbar, Links funktionieren, 8/15 originale Links erreichbar, keine Laufzeitfehler`);
        await context.close();
      }
    }
  } finally { await browser.close(); }
});

test("Real Chromium preview snapshots: JS/no-JS homepage H1 and SEO parity at mobile/desktop", { timeout: 180_000 }, async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "slt-correction-static-"));
  let server, browser;
  try {
    const { ALL_ROUTES } = await loadRouteData();
    await renderSnapshots({ sourceUrl: origin, outputDir: directory, routes: ALL_ROUTES.filter(route => ["/", "/projektanfrage"].includes(route.path)) });
    server = createServer(async (req, res) => {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (path.extname(url.pathname)) { res.writeHead(307, { Location: `${origin}${url.pathname}${url.search}` }); res.end(); return; }
      const file = path.resolve(directory, `.${url.pathname.replace(/\/$/, "")}/index.html`);
      if (!file.startsWith(`${directory}${path.sep}`)) { res.writeHead(403); res.end(); return; }
      try { res.setHeader("Content-Type", "text/html; charset=utf-8"); res.end(await readFile(file)); }
      catch { res.writeHead(404); res.end(); }
    });
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const staticOrigin = `http://127.0.0.1:${address.port}`;
    browser = await chromium.launch({ headless: true });
    for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 1800 }]) {
      const contexts = await Promise.all([true, false].map(javaScriptEnabled => safeContext(browser, { viewport, javaScriptEnabled, reducedMotion: "reduce" })));
      const pages = await Promise.all(contexts.map(context => context.newPage()));
      await Promise.all(pages.map(page => page.goto(staticOrigin, { waitUntil: "networkidle" })));
      const texts = await Promise.all(pages.map(page => page.evaluate(visibleMainText)));
      assert.ok(textDifference(texts[0], texts[1]) <= 0.02);
      for (const [i, page] of pages.entries()) {
        assert.equal(await page.locator("h1").count(), 1);
        assert.equal(await page.locator("h1").isVisible(), true);
        assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), "https://www.slt-tg.de/");
        await page.screenshot({ path: `${screenshots}/home-static-${viewport.width}-js-${i === 0}.png` });
      }
      await pages[1].locator('[data-home-hero] a[href="/projektanfrage"]').click();
      assert.equal(new URL(pages[1].url()).pathname, "/projektanfrage");
      assert.equal(await pages[1].locator("#company").isVisible(), true);
      console.log(`Chromium-Snapshot ${viewport.width}px: JS/no-JS Textabweichung ${(textDifference(texts[0], texts[1]) * 100).toFixed(2)}%`);
      await Promise.all(contexts.map(context => context.close()));
    }
  } finally {
    await browser?.close();
    if (server) await new Promise(resolve => server.close(resolve));
    await rm(directory, { recursive: true, force: true });
  }
});