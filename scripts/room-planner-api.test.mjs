import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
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

async function startServer(port, storage, sessionPath, configPath) {
  const env = { ...process.env, SLT_PLANNER_STORAGE: storage, SLT_PLANNER_REVIEW_TOKEN: reviewToken, SLT_PLANNER_LATEX: "0" };
  delete env.SLT_PLANNER_CONFIG;
  if (configPath) {
    delete env.SLT_PLANNER_STORAGE;
    delete env.SLT_PLANNER_REVIEW_TOKEN;
    delete env.SLT_PLANNER_LATEX;
    env.SLT_PLANNER_CONFIG = configPath;
  }
  const child = spawn(phpBinary, ["-d", `session.save_path=${sessionPath}`, "-S", `127.0.0.1:${port}`, "-t", "public"], {
    cwd: process.cwd(),
    env,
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
    const configPath = join(directory, "room-planner-config.json");
    writeFileSync(configPath, JSON.stringify({ SLT_PLANNER_STORAGE: storage, SLT_PLANNER_REVIEW_TOKEN: reviewToken, SLT_PLANNER_LATEX: "0" }), { mode: 0o600 });
    const sessions = join(directory, "sessions"); mkdirSync(sessions);
    const port = 18600 + Math.floor(Math.random() * 700);
    let server = await startServer(port, storage, sessions, configPath);
    t.after(async () => { await stopServer(server.child); rmSync(directory, { recursive: true, force: true }); });

    const session = await request(server.url, { action: "session" });
    assert.equal(session.payload.success, true);
    assert.equal(session.payload.capabilities?.persistence, true, JSON.stringify(session.payload));
    assert.equal(session.payload.capabilities.pdfEngine, "php");
    assert.equal(session.payload.capabilities.reviewEnabled, true);
    assert.equal(readdirSync(directory).some((name) => name.startsWith("planner-health-")), false, "Health probes must be cleaned up");
    const auth = { cookie: session.cookie, csrf: session.payload.csrf };

    await request(server.url,{action:"report",format:"json"},{...auth,expected:403});
    await request(server.url,{action:"recommend-open",plan:validPlan},{...auth,csrf:"wrong",expected:403});
    await request(server.url,{action:"recommend-open",plan:validPlan},{...auth,expected:503});
    const beforeContact=await request(server.url,{action:"review"},{...auth,token:reviewToken});
    assert.equal(beforeContact.payload.entries.length,0,"Anonymous planning/advice must not create customer records");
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
    const json = await request(server.url, { action: "report", id, editToken, format: "json", plan: validPlan }, auth);
    assert.equal(json.payload.format, "slt-konferenzraumplan");
    assert.equal(json.payload.version, 1);
    assert.deepEqual(json.payload.plan, review.payload.entries[0].plan, "Export must use stored plan, not request plan");
    assert.deepEqual(json.payload.variants.map((variant) => variant.plan), [validPlan]);
    assert.equal("contact" in json.payload, false);
    assert.equal("editToken" in json.payload, false);
    const dxf = await request(server.url, { action: "report", id, editToken, format: "dxf", plan: validPlan }, auth);
    assert.ok(dxf.payload.toString().includes("aver-cam520-pro3"));
    assert.equal((dxf.payload.toString().match(/8\nSTUEHLE\n/g) || []).length, 12);
    assert.ok(dxf.payload.toString().endsWith("0\nEOF\n"));
    await request(server.url, { action: "report", id, editToken: "wrong", format: "json" }, { ...auth, expected: 403 });
    await request(server.url, { action: "report", id, editToken: "wrong", format: "dxf" }, { ...auth, expected: 403 });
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

    const outline=[{x:0,y:0},{x:8,y:0},{x:8,y:4},{x:4,y:4},{x:4,y:8},{x:0,y:8}];
    const polygonPlan={...changedPlan,width:8,length:8,outline,table:{x:2,y:4},camera:{x:2,y:.3},microphone:{x:2,y:4},speakers:[{x:2,y:3}]};
    await request(server.url,{action:"save",id,editToken,plan:{...polygonPlan,table:{x:6,y:6}},variants:[]},{...auth,expected:422});
    await request(server.url,{action:"save",id,editToken,plan:{...polygonPlan,outline:[{x:0,y:0},{x:8,y:8},{x:0,y:8},{x:8,y:0}]},variants:[]},{...auth,expected:422});
    await request(server.url,{action:"save",id,editToken,plan:polygonPlan,variants:[{name:"L-Variante",plan:polygonPlan}]},auth);
    const polygonJson=await request(server.url,{action:"report",id,editToken,format:"json"},auth);
    assert.deepEqual(polygonJson.payload.plan.outline,outline);
    assert.deepEqual(polygonJson.payload.variants[0].plan.outline,outline);
    const polygonDxf=await request(server.url,{action:"report",id,editToken,format:"dxf"},auth);
    assert.equal((polygonDxf.payload.toString().match(/8\nRAUM\n/g)||[]).length,6);
    const polygonTex=await request(server.url,{action:"report",id,editToken,format:"tex"},auth);
    assert.ok(polygonTex.payload.toString().includes(" -- cycle;"));
    const polygonPdf=await request(server.url,{action:"report",id,editToken,format:"pdf"},auth);
    assert.equal(polygonPdf.payload.subarray(0,5).toString(),"%PDF-");
    for (const speakerId of ["front-column", "front-point"]) {
      const frontPlan={...polygonPlan,speakerId,speakers:[{x:1,y:.3},{x:3,y:.3}]};
      await request(server.url,{action:"save",id,editToken,plan:frontPlan,variants:[{name:"Front",plan:frontPlan}]},auth);
      const frontJson=await request(server.url,{action:"report",id,editToken,format:"json"},auth);
      assert.equal(frontJson.payload.plan.speakerId,speakerId);
      assert.equal(frontJson.payload.variants[0].plan.speakerId,speakerId);
      const frontDxf=await request(server.url,{action:"report",id,editToken,format:"dxf"},auth);
      assert.equal((frontDxf.payload.toString().match(/8\nLAUTSPRECHER\n/g)||[]).length,2);
      assert.ok(frontDxf.payload.toString().includes(speakerId));
      const frontTex=await request(server.url,{action:"report",id,editToken,format:"tex"},auth);
      assert.ok(frontTex.payload.toString().includes(speakerId === "front-column" ? "Zeilenlautsprecher Front" : "Wandlautsprecher Front"));
      const frontPdf=await request(server.url,{action:"report",id,editToken,format:"pdf"},auth);
      assert.equal(frontPdf.payload.subarray(0,5).toString(),"%PDF-");
    }
    const deskPlan={...polygonPlan,display:{x:3,y:.2},touchPanel:true,tableConnection:true};
    await request(server.url,{action:"save",id,editToken,plan:{...deskPlan,display:{x:6,y:6}},variants:[]},{...auth,expected:422});
    await request(server.url,{action:"save",id,editToken,plan:{...deskPlan,touchPanel:"yes"},variants:[]},{...auth,expected:422});
    await request(server.url,{action:"save",id,editToken,plan:deskPlan,variants:[{name:"Desk",plan:deskPlan}]},auth);
    const deskJson=await request(server.url,{action:"report",id,editToken,format:"json"},auth);
    assert.deepEqual(deskJson.payload.plan.display,{x:3,y:.2});assert.equal(deskJson.payload.plan.touchPanel,true);assert.equal(deskJson.payload.plan.tableConnection,true);assert.deepEqual(deskJson.payload.variants[0].plan.display,{x:3,y:.2});
    const deskDxf=await request(server.url,{action:"report",id,editToken,format:"dxf"},auth);
    for(const layer of ["DISPLAY","TOUCHPANEL","TISCHANSCHLUSSFELD"]) assert.ok(deskDxf.payload.toString().includes("8\n"+layer+"\n"));
    const deskTex=await request(server.url,{action:"report",id,editToken,format:"tex"},auth);
    for(const text of ["Touchpanel","Tischanschlussfeld","Verkabelungsanforderungen","Keine ermittelten Kabellaengen"]) assert.ok(deskTex.payload.toString().includes(text),text);
    const deskPdf=await request(server.url,{action:"report",id,editToken,format:"pdf"},auth);
    const deskPath=join(directory,"desk-report.pdf");writeFileSync(deskPath,deskPdf.payload);
    const deskText=spawnSync("pdftotext",[deskPath,"-"],{encoding:"utf8"});assert.equal(deskText.status,0);
    for(const text of ["Touchpanel","Tischanschlussfeld","VERKABELUNGSANFORDERUNGEN"]) assert.ok(deskText.stdout.includes(text),text);
    await request(server.url,{action:"save",id,editToken,plan:polygonPlan,variants:[]},auth);
    await stopServer(server.child);
    server = await startServer(port, storage, sessions, configPath);
    const secondSession = await request(server.url, { action: "session" });
    const persisted = await request(server.url, { action: "review" }, { cookie: secondSession.cookie, csrf: secondSession.payload.csrf, token: reviewToken });
    assert.equal(persisted.payload.entries[0].status, "in-pruefung");
    assert.equal(persisted.payload.entries[0].plan.seatCount, 12);
    assert.deepEqual(persisted.payload.entries[0].plan.outline,outline);
  });
}

test("PHP refuses public storage and corrupt or missing private configuration", { timeout: 30000 }, async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "slt-hosting-negative-"));
  const sessions = join(directory, "sessions"); mkdirSync(sessions);
  const configPath = join(directory, "config.json");
  const port = 18600 + Math.floor(Math.random() * 700);
  const storage = join(process.cwd(), "public/api/forbidden-planner.json");
  writeFileSync(configPath, JSON.stringify({ SLT_PLANNER_STORAGE: storage }));
  const server = await startServer(port, storage, sessions, configPath);
  t.after(async () => { await stopServer(server.child); rmSync(directory, { recursive: true, force: true }); });
  const session = await request(server.url, { action: "session" });
  assert.equal(session.payload.capabilities.persistence, false);
  assert.equal(existsSync(storage), false, "No customer data may be created under public");
  writeFileSync(configPath, "broken JSON");
  await request(server.url, { action: "session" }, { expected: 503 });
  rmSync(configPath);
  await request(server.url, { action: "session" }, { expected: 503 });
  const corruptStore = join(directory, "corrupt.json");
  writeFileSync(corruptStore, "broken JSON");
  writeFileSync(configPath, JSON.stringify({ SLT_PLANNER_STORAGE: corruptStore }));
  const corruptSession = await request(server.url, { action: "session" });
  assert.equal(corruptSession.payload.capabilities.persistence, false);
});
