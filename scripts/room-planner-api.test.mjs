import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const phpBinary = process.env.PHP_BINARY || "php";
const reviewToken = "synthetic-review-token-for-local-tests-only";
const syntheticContact = { company: "Müller & Co_#", contactName: "Test {Kontakt}", email: "test@example.invalid", location: "Testort" };
const validPlan = {
  name: "Synthetischer Testraum", width: 7.2, length: 8.4, height: 3, seatCount: 10,
  tableShape: "oval", table: { x: 3.6, y: 4.8 }, camera: { x: 3.6, y: 0.45 },
  microphone: { x: 3.6, y: 4.8 }, speakers: [{ x: 2.1, y: 3.2 }, { x: 5.1, y: 6.2 }],
  cameraId: "yealink-a40", microphoneId: "integrated", speakerId: "integrated", cameraHeight: 1.6, displaySize: 86,
};

async function waitForServer(url, child) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`PHP exited with ${child.exitCode}`);
    try { const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }); if (response.status) return; } catch { /* retry */ }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("PHP server did not start");
}

async function startServer(port, storage, sessionPath) {
  const child = spawn(phpBinary, ["-d", `session.save_path=${sessionPath}`, "-S", `127.0.0.1:${port}`, "-t", "public"], {
    cwd: process.cwd(),
    env: { ...process.env, SLT_PLANNER_STORAGE: storage, SLT_PLANNER_REVIEW_TOKEN: reviewToken, SLT_PLANNER_LATEX: "0" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const url = `http://127.0.0.1:${port}/api/room-planner.php`;
  await waitForServer(url, child);
  return { child, url };
}

async function stopServer(child) {
  if (child.exitCode !== null) return;
  child.kill("SIGTERM");
  await new Promise((resolve) => child.once("exit", resolve));
}

async function request(url, body, { cookie = "", csrf = "", token = "", expected = 200 } = {}) {
  assert.equal(new URL(url).search, "", "PII or actions must not be placed in URLs");
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...(cookie ? { Cookie: cookie } : {}), ...(csrf ? { "X-CSRF-Token": csrf } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const type = response.headers.get("content-type") || "";
  const payload = type.includes("application/json") ? await response.json() : Buffer.from(await response.arrayBuffer());
  assert.equal(response.status, expected, `Unexpected status for ${body.action}: ${response.status}; ${type.includes("application/json") ? JSON.stringify(payload) : "binary"}`);
  return { response, payload, cookie: response.headers.get("set-cookie")?.split(";")[0] || cookie };
}

for (const extension of ["json", "sqlite"]) {
  test(`PHP ${extension}: validation, persistence, protected review and reports`, { timeout: 30000 }, async (t) => {
    if (extension === "sqlite") {
      const probe = spawnSync(phpBinary, ["-r", "exit(in_array('sqlite', PDO::getAvailableDrivers(), true) ? 0 : 1);"]);
      if (probe.status !== 0) { t.skip("PDO SQLite is unavailable in this PHP runtime"); return; }
    }
    const directory = mkdtempSync(join(tmpdir(), `slt-planner-${extension}-`));
    const storage = join(directory, `plans.${extension}`);
    const sessions = join(directory, "sessions"); mkdirSync(sessions);
    const port = 18600 + Math.floor(Math.random() * 700);
    let server = await startServer(port, storage, sessions);
    t.after(async () => { await stopServer(server.child); rmSync(directory, { recursive: true, force: true }); });

    const session = await request(server.url, { action: "session" });
    assert.equal(session.payload.success, true);
    assert.equal(session.payload.capabilities?.persistence, true, JSON.stringify(session.payload));
    assert.equal(session.payload.capabilities.pdfEngine, "php");
    assert.equal(session.payload.capabilities.reviewEnabled, true);
    const auth = { cookie: session.cookie, csrf: session.payload.csrf };

    await request(server.url, { action: "save", contact: syntheticContact, plan: validPlan, variants: [] }, { ...auth, csrf: "wrong", expected: 403 });
    const invalid = await request(server.url, { action: "save", contact: { company: " ", contactName: "", email: "bad", location: "" }, plan: validPlan, variants: [] }, { ...auth, expected: 422 });
    assert.deepEqual(Object.keys(invalid.payload.fields).sort(), ["company", "contactName", "email", "location"]);
    await request(server.url, { action: "save", contact: syntheticContact, plan: { ...validPlan, width: 2 }, variants: [] }, { ...auth, expected: 422 });

    const created = await request(server.url, { action: "save", contact: syntheticContact, plan: validPlan, variants: [], website: "" }, { ...auth, expected: 201 });
    assert.equal(created.payload.success, true);
    assert.ok(created.payload.id);
    assert.ok(created.payload.editToken);
    assert.equal(existsSync(storage), true);
    const id = created.payload.id;
    const editToken = created.payload.editToken;
    assert.equal(JSON.stringify(created.payload).includes(syntheticContact.email), false, "Create response should not echo PII");

    const changedPlan = { ...validPlan, seatCount: 12, cameraId: "aver-cam520-pro3", microphoneId: "shure-mxa920", speakerId: "yamaha-vxc4" };
    await request(server.url, { action: "save", id, editToken: "wrong", plan: changedPlan, variants: [] }, { ...auth, expected: 403 });
    const updated = await request(server.url, { action: "save", id, editToken, plan: changedPlan, variants: [{ id: "client-id", name: "Variante & Prüfung", plan: validPlan }] }, { ...auth });
    assert.equal(updated.payload.success, true);

    await request(server.url, { action: "review" }, { ...auth, token: "wrong", expected: 401 });
    const review = await request(server.url, { action: "review" }, { ...auth, token: reviewToken });
    assert.equal(review.payload.entries.length, 1);
    assert.equal(review.payload.entries[0].contact.email, syntheticContact.email);
    assert.equal(review.payload.entries[0].plan.seatCount, 12);
    assert.equal("editHash" in review.payload.entries[0], false);
    await request(server.url, { action: "review-status", id, status: "in-pruefung" }, { ...auth, token: reviewToken });

    const tex = await request(server.url, { action: "report", id, editToken, format: "tex" }, auth);
    assert.ok(String(tex.response.headers.get("content-type")).includes("application/x-tex"));
    const texText = tex.payload.toString("utf8");
    assert.ok(texText.includes("Müller \\& Co\\_\\#"));
    assert.ok(texText.includes("Test \\{Kontakt\\}"));
    assert.ok(texText.includes("keine aktuellen Herstellerpreise"));
    assert.ok(texText.includes("\\usepackage{tikz}"));
    assert.ok(texText.includes("Maßstäblicher Grundriss"));
    assert.ok(texText.includes("Räumliche Modellansicht"));
    assert.ok((texText.match(/\\begin\{tikzpicture\}/g) || []).length === 2);
    assert.ok(!texText.includes("data:image"), "Private background data must not enter LaTeX");

    const pdf = await request(server.url, { action: "report", id, editToken, format: "pdf" }, auth);
    assert.equal(pdf.response.headers.get("x-report-engine"), "php-fallback");
    assert.equal(pdf.payload.subarray(0, 5).toString(), "%PDF-");
    const pdfPath = join(directory, "report.pdf"); writeFileSync(pdfPath, pdf.payload);
    const info = spawnSync("pdfinfo", [pdfPath], { encoding: "utf8" });
    assert.equal(info.status, 0, info.stderr);
    const pageCount = Number(info.stdout.match(/Pages:\s+(\d+)/)?.[1]);
    assert.ok(pageCount >= 2, `PDF must include a separate vector model page: ${info.stdout}`);
    const text = spawnSync("pdftotext", [pdfPath, "-"], { encoding: "utf8" });
    assert.equal(text.status, 0, text.stderr);
    assert.ok(text.stdout.includes("MODELLANSICHTEN"));
    assert.ok(text.stdout.includes("Massstablicher Grundriss"));
    assert.ok(text.stdout.includes("Raeumliche Modellansicht"));
    assert.ok(!pdf.payload.includes(Buffer.from("data:image")), "Private background data must not enter PDF");
    await request(server.url, { action: "report", id, editToken: "wrong", format: "pdf" }, { ...auth, expected: 403 });
    await request(server.url, { action: "report", id, editToken, format: "dwg" }, { ...auth, expected: 400 });

    await stopServer(server.child);
    server = await startServer(port, storage, sessions);
    const secondSession = await request(server.url, { action: "session" });
    const persisted = await request(server.url, { action: "review" }, { cookie: secondSession.cookie, csrf: secondSession.payload.csrf, token: reviewToken });
    assert.equal(persisted.payload.entries[0].status, "in-pruefung");
    assert.equal(persisted.payload.entries[0].plan.seatCount, 12);
  });
}
