/** Local Chromium only: external requests aborted, email contract intercepted. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { loadRouteData } from "./prerender.mjs";

const origin = "http://localhost:8080";
const output = "/tmp/browser/slt-final-countercheck";
async function context(browser, options = {}, acceptance = true) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", ...options });
  const requests = [];
  await ctx.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1") return route.continue();
    if (url.pathname.endsWith("/send-contact-email")) {
      if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" } });
      requests.push(route.request().postDataJSON());
      return route.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ success: acceptance }) });
    }
    return route.abort();
  });
  return { ctx, requests };
}
async function open(page, route) {
  await page.goto(origin + route, { waitUntil: "networkidle" });
  const consent = page.getByRole("button", { name: "Nur Essenzielle", exact: true });
  if (await consent.count()) { await consent.click(); await consent.waitFor({ state: "hidden" }); }
}
const next = page => page.getByRole("button", { name: "Weiter", exact: true }).click();
const submit = page => page.locator("form").evaluate(form => form.requestSubmit());

test("unique radio labels, keyboard selection, independent values, callback contract and phone focus", { timeout: 120_000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    await mkdir(output, { recursive: true });
    for (const callback of [false, true]) {
      const { ctx, requests } = await context(browser);
      const page = await ctx.newPage(); await open(page, "/projektanfrage");
      for (const [label, value] of [["Firma *", "Lokaler Formulartest"], ["Ansprechpartner *", "Test"], ["E-Mail *", "test@example.com"]]) await page.getByLabel(label, { exact: true }).fill(value);
      await next(page); await next(page);
      assert.equal(await page.evaluate(() => document.activeElement?.id), "room-type-boardroom");
      await page.getByLabel("Sonstiges", { exact: true }).check();
      await page.getByLabel("Andere Plattform", { exact: true }).check();
      const ids = await page.locator("[id]").evaluateAll(elements => elements.map(el => el.id));
      assert.equal(new Set(ids).size, ids.length);
      assert.equal(await page.locator('input[name="roomType"]:checked').inputValue(), "other");
      assert.equal(await page.locator('input[name="platform"]:checked').inputValue(), "other");
      await page.getByLabel("Sonstiges", { exact: true }).focus(); await page.keyboard.down("ArrowUp");
      await page.waitForFunction(() => document.getElementById("room-type-other")?.getAttribute("aria-checked") === "false");
      await page.keyboard.up("ArrowUp");
      assert.equal(await page.getByLabel("Andere Plattform", { exact: true }).isChecked(), true);
      await page.getByLabel("Andere Plattform", { exact: true }).focus(); await page.keyboard.down("ArrowUp");
      await page.waitForFunction(() => document.getElementById("uc-platform-other")?.getAttribute("aria-checked") === "false");
      await page.keyboard.up("ArrowUp");
      await page.getByRole("radiogroup", { name: "Raumtyp *", exact: true }).getByRole("radio", { checked: true }).waitFor();
      assert.equal(await page.getByLabel("Sonstiges", { exact: true }).isChecked(), false);
      assert.equal(await page.getByLabel("Andere Plattform", { exact: true }).isChecked(), false);
      await page.getByLabel("Sonstiges", { exact: true }).check(); await page.getByLabel("Andere Plattform", { exact: true }).check();
      await next(page); await page.getByLabel("Weitere Informationen").fill("Unveränderter Freitext"); await next(page); await next(page);
      await page.locator("#dsgvo").click();
      if (callback) {
        await page.locator("#callback").click();
        await page.getByRole("button", { name: "Telefonnummer für den Rückruf angeben" }).click();
        assert.equal(await page.evaluate(() => document.activeElement?.id), "phone");
        for (let i = 0; i < 4; i++) await next(page); // empty required phone prevents proceeding
        assert.equal(requests.length, 0);
        await page.getByLabel("Telefon *", { exact: true }).fill(" ");
        await next(page); assert.equal(await page.getByLabel("Telefon *", { exact: true }).getAttribute("aria-invalid"), "true");
        await page.getByLabel("Telefon *", { exact: true }).fill("+49 123 456789");
        for (let i = 0; i < 4; i++) await next(page);
      }
      await submit(page); await page.getByRole("heading", { name: /Vielen Dank/ }).waitFor();
      assert.equal(requests.length, 1); assert.equal(requests[0].roomType, "Sonstiges"); assert.equal(requests[0].platform, "Andere Plattform");
      assert.equal(requests[0].additionalInfo, `Unveränderter Freitext\n\nRückruf zur Terminvereinbarung: ${callback ? "Ja" : "Nein"}.`);
      assert.equal(requests[0].phone, callback ? "+49 123 456789" : "");
      await page.screenshot({ path: `${output}/callback-${callback}.png` }); await ctx.close();
    }
  } finally { await browser.close(); }
});

test("contact rejects blank values and only accepts explicit positive mock responses", { timeout: 90_000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const accepted of [false, true]) {
      const { ctx, requests } = await context(browser, {}, accepted); const page = await ctx.newPage(); await open(page, "/kontakt");
      await page.getByLabel("Name *", { exact: true }).fill(" "); await page.getByLabel("E-Mail *", { exact: true }).fill("test@example.com"); await page.getByLabel("Nachricht *", { exact: true }).fill(" ");
      await submit(page); assert.equal(requests.length, 0); assert.equal(await page.evaluate(() => document.activeElement?.id), "name");
      await page.getByLabel("Name *", { exact: true }).fill("Test"); await submit(page); assert.equal(requests.length, 0); assert.equal(await page.evaluate(() => document.activeElement?.id), "message");
      await page.getByLabel("Nachricht *", { exact: true }).fill("Lokaler Mock-Test"); await submit(page);
      await page.waitForFunction(() => !document.querySelector('button[type="submit"]')?.disabled);
      assert.equal(requests.length, 1); assert.equal(await page.getByLabel("Name *", { exact: true }).inputValue(), accepted ? "" : "Test");
      await ctx.close();
    }
  } finally { await browser.close(); }
});

test("Reduced Motion permits unfocused horizontal scrolling; only original links visible; home H1 parity", { timeout: 120_000 }, async () => {
  const { ALL_ROUTES } = await loadRouteData(); const home = ALL_ROUTES.find(route => route.path === "/"); assert.ok(home);
  const browser = await chromium.launch({ headless: true });
  try {
    for (const reducedMotion of ["reduce", "no-preference"]) {
      const { ctx } = await context(browser, { reducedMotion, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); await open(page, "/");
      assert.equal(await page.locator("h1").count(), 1); assert.equal((await page.locator("h1").innerText()).replace(/\s+/g, " ").trim(), home.h1);
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), "https://www.slt-tg.de/");
      assert.equal(await page.title(), home.title);
      const marquees = page.locator('[class~="group/marquee"]'); assert.equal(await marquees.count(), 2);
      for (const [i, originals] of [[0, 8], [1, 15]]) {
        const marquee = marquees.nth(i); const links = marquee.locator("a"); assert.equal(await links.count(), originals * 2);
        const clones = marquee.locator('a[aria-hidden="true"]'); assert.equal(await clones.count(), originals);
        assert.equal(await marquee.getByRole("link").count(), originals);
        assert.ok((await clones.evaluateAll(els => els.map(el => el.tabIndex))).every(value => value === -1));
        assert.equal(await marquee.locator('a:not([aria-hidden="true"])').count(), originals);
        if (reducedMotion === "reduce") {
          assert.ok((await clones.evaluateAll(els => els.map(el => getComputedStyle(el).display))).every(value => value === "none"));
          assert.equal(await marquee.evaluate(el => getComputedStyle(el).overflowX), "auto");
          await marquee.scrollIntoViewIfNeeded(); await marquee.hover(); await page.mouse.wheel(800, 0);
          await page.waitForFunction(el => el.scrollLeft > 0, await marquee.elementHandle());
          assert.ok(await marquee.evaluate(el => !el.contains(document.activeElement)));
          await marquee.evaluate(el => { el.scrollLeft = 0; });
          const box = await marquee.boundingBox(); assert.ok(box);
          const session = await ctx.newCDPSession(page);
          const y = Math.min(box.y + box.height / 2, 700);
          await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 320, y }] });
          for (const x of [270, 220, 170, 120, 70]) await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
          await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
          await page.waitForFunction(el => el.scrollLeft > 0, await marquee.elementHandle());
          await session.detach();
          await marquee.locator('a:not([aria-hidden="true"])').last().scrollIntoViewIfNeeded();
          assert.ok(await marquee.locator('a:not([aria-hidden="true"])').last().isVisible());
          await page.waitForFunction(el => el.complete && el.naturalWidth > 0, await marquee.locator('a:not([aria-hidden="true"]) img').last().elementHandle());
          await marquee.evaluate(el => el.scrollIntoView({ block: "center" }));
          const consent = page.getByRole("button", { name: "Nur Essenzielle", exact: true });
          if (await consent.count()) { await consent.click(); await consent.waitFor({ state: "hidden" }); }
          await marquee.screenshot({ path: `${output}/marquee-${i}-last.png` });
        }
      }
      if (reducedMotion === "reduce") await page.screenshot({ path: `${output}/reduced-motion-scroll.png` });
      await ctx.close();
    }
  } finally { await browser.close(); }
});