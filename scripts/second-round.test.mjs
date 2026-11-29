/** Local-only source/Chromium regression. No deployment or production service calls. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "node:http";
import { mkdtemp, readFile, rm, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { loadRouteData, renderSnapshots } from "./prerender.mjs";
import { visibleMainText, textDifference } from "./prerender-checks.mjs";

const source = "http://localhost:8080";
const output = "/tmp/browser/slt-second-round";
const hubs = ["/loesungen", "/konferenzraum-ausstattung", "/videokonferenzanlage", "/digital-signage", "/loesungen/it-infrastruktur-netzwerk"];
async function localContext(browser, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 1800 }, reducedMotion: "reduce", ...options });
  await context.route("**/*", async route => {
    if (["localhost", "127.0.0.1"].includes(new URL(route.request().url()).hostname)) await route.continue();
    else await route.abort();
  });
  return context;
}

test("42 Chromium snapshots: 36 regional paths reachable from homepage, static linkgraph and text parity", { timeout: 600_000 }, async () => {
  await mkdir(output, { recursive: true });
  const { ALL_ROUTES } = await loadRouteData();
  const regional = ALL_ROUTES.filter(route => route.routeType === "localseo");
  assert.equal(regional.length, 36);
  const routes = ALL_ROUTES.filter(route => route.path === "/" || hubs.includes(route.path) || regional.includes(route));
  const directory = await mkdtemp(path.join(os.tmpdir(), "slt-second-round-"));
  let browser, server;
  try {
    await renderSnapshots({ sourceUrl: source, outputDir: directory, routes });
    server = createServer(async (req, res) => {
      const url = new URL(req.url ?? "/", source);
      if (path.extname(url.pathname)) { res.writeHead(307, { Location: `${source}${url.pathname}${url.search}` }); res.end(); return; }
      const file = path.resolve(directory, `.${url.pathname.replace(/\/$/, "")}/index.html`);
      if (!file.startsWith(`${directory}${path.sep}`)) { res.writeHead(403); res.end(); return; }
      try { res.setHeader("Content-Type", "text/html; charset=utf-8"); res.end(await readFile(file)); }
      catch { res.writeHead(404); res.end(); }
    });
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const origin = `http://127.0.0.1:${address.port}`;
    browser = await chromium.launch({ headless: true });
    const js = await localContext(browser), nojs = await localContext(browser, { javaScriptEnabled: false });
    const graph = {}, results = [];
    for (const route of routes) {
      const client = await js.newPage(), staticPage = await nojs.newPage();
      await Promise.all([client, staticPage].map(page => page.goto(`${origin}${route.path}`, { waitUntil: "networkidle" })));
      const texts = await Promise.all([client, staticPage].map(page => page.evaluate(visibleMainText)));
      const difference = textDifference(texts[0], texts[1]);
      assert.ok(difference <= 0.02, route.path);
      const canonical = await staticPage.locator('link[rel="canonical"]').getAttribute("href");
      assert.equal(canonical, `https://www.slt-tg.de${route.path}`);
      const links = await staticPage.locator("main a[href]").evaluateAll(elements => elements.map(el => el.getAttribute("href")).filter(href => href?.startsWith("/")).map(href => href.split(/[?#]/)[0]));
      graph[route.path] = [...new Set(links)];
      const nav = await staticPage.locator("[data-regional-navigation] a").evaluateAll(elements => elements.map(el => el.getAttribute("href")));
      for (const href of nav) {
        assert.notEqual(href, route.path);
        assert.ok(ALL_ROUTES.some(item => item.path === href), `unknown link ${href}`);
      }
      results.push({ path: route.path, difference, navigation: nav });
      await client.close(); await staticPage.close();
    }
    const visited = new Set(["/"]), predecessors = {}, queue = ["/"];
    while (queue.length) {
      const current = queue.shift();
      for (const next of graph[current] ?? []) if (graph[next] && !visited.has(next)) { visited.add(next); predecessors[next] = current; queue.push(next); }
    }
    for (const route of regional) {
      assert.ok(visited.has(route.path), `unreachable ${route.path}`);
      const chain = [route.path];
      while (chain[0] !== "/") chain.unshift(predecessors[chain[0]]);
      console.log(`[regional-reachable] ${chain.join(" -> ")}`);
    }
    await writeFile(`${output}/regional-linkgraph.json`, JSON.stringify({ graph, results, reachable: regional.map(route => route.path) }, null, 2));
    console.log("36/36 Regionalrouten erreichbar, 42 Snapshots innerhalb 2 % JS/no-JS-Parität");
  } finally {
    await browser?.close();
    if (server) await new Promise(resolve => server.close(resolve));
    await rm(directory, { recursive: true, force: true });
  }
});

test("Local Montserrat normal/italic and mobile layout, intercepted contact acceptance", { timeout: 90_000 }, async () => {
  await mkdir(output, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await localContext(browser, { viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const fonts = [], google = [], errors = [];
    page.on("request", request => {
      if (request.resourceType() === "font") fonts.push(request.url());
      if (/fonts\.googleapis|fonts\.gstatic/.test(request.url())) google.push(request.url());
    });
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(source, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Nur Essenzielle", exact: true }).click();
    await page.getByRole("button", { name: "Nur Essenzielle", exact: true }).waitFor({ state: "hidden" });
    assert.equal(await page.locator("h1").isVisible(), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.evaluate(async () => { await document.fonts.load('italic 400 16px "Montserrat"'); await document.fonts.ready; });
    assert.ok(fonts.some(url => url.includes("normal.woff2")));
    assert.ok(fonts.some(url => url.includes("italic.woff2")));
    assert.ok(fonts.every(url => new URL(url).origin === source));
    assert.deepEqual(google, []);
    await page.screenshot({ path: `${output}/mobile-local-font.png` });
    await page.goto(`${source}/agb`, { waitUntil: "networkidle" });
    const italic = page.locator("p.italic").first();
    assert.equal(await italic.isVisible(), true);
    assert.equal(await italic.evaluate(el => getComputedStyle(el).fontStyle), "italic");
    await italic.screenshot({ path: `${output}/visible-italic.png` });
    await page.goto(`${source}/medientechnik/koeln`, { waitUntil: "networkidle" });
    await page.locator("[data-regional-navigation]").scrollIntoViewIfNeeded();
    await page.locator("[data-regional-navigation]").screenshot({ path: `${output}/regional-navigation.png` });
    let success = false, calls = 0;
    await context.route("**/functions/v1/send-contact-email", async route => {
      if (route.request().method() === "OPTIONS") { await route.fulfill({ headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*" } }); return; }
      calls++;
      await route.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ success }) });
    });
    await page.goto(`${source}/kontakt`, { waitUntil: "networkidle" });
    await page.locator("#name").fill("Testformular");
    await page.locator("#email").fill("test@example.com");
    await page.locator("#message").fill("Simulierte Antwort ohne Versand");
    await page.getByRole("button", { name: "Nachricht senden" }).click();
    await page.getByText("Fehler beim Senden", { exact: true }).waitFor();
    assert.equal(await page.locator("#name").inputValue(), "Testformular");
    success = true;
    await page.getByRole("button", { name: "Nachricht senden" }).click();
    await page.waitForFunction(() => document.querySelector("#name")?.value === "");
    assert.equal(calls, 2);
    assert.deepEqual(google, []);
    assert.deepEqual(errors, []);
    console.log("Lokale Normal-/Kursivschrift, keine Google-Font-Anfragen, 2 abgefangene Kontaktantworten, keine echten Mails");
  } finally { await browser.close(); }
});