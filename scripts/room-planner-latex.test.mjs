import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

const php = process.env.PHP_BINARY || "php";
const compiler = process.env.SLT_PLANNER_PDFLATEX;
const plan = {
  name: "LaTeX-Abnahme – Müller & Co_#", width: 7.2, length: 8.4, height: 3, seatCount: 12,
  tableShape: "oval", table: { x: 3.6, y: 4.8 }, camera: { x: 3.6, y: 0.45 },
  microphone: { x: 3.6, y: 4.8 }, speakers: [{ x: 2.1, y: 3.2 }, { x: 5.1, y: 6.2 }],
  cameraId: "aver-cam520-pro3", microphoneId: "shure-mxa920", speakerId: "yamaha-vxc4",
  cameraHeight: 1.6, displaySize: 86,
};

test("Real LaTeX: generated saved-model report compiles and API uses LaTeX, not fallback", {
  timeout: 60000, skip: !compiler ? "Set SLT_PLANNER_PDFLATEX to an installed pdflatex binary" : false,
}, async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "slt-real-latex-"));
  const sessions = join(directory, "sessions"); mkdirSync(sessions);
  const server = spawn(php, ["-d", `session.save_path=${sessions}`, "-S", "127.0.0.1:0", "-t", "public"], {
    env: { ...process.env, SLT_PLANNER_LATEX: "1", SLT_PLANNER_STORAGE: join(directory, "plans.json") },
    stdio: ["ignore", "pipe", "pipe"],
  });
  t.after(async () => {
    if (server.exitCode === null) {
      server.kill("SIGTERM"); await new Promise(resolve => server.once("exit", resolve));
    }
    rmSync(directory, { recursive: true, force: true });
  });
  const url = await new Promise((resolve, reject) => {
    let output = "";
    const timeout = setTimeout(() => reject(new Error("PHP startup timeout")), 10000);
    server.once("error", error => { clearTimeout(timeout); reject(error); });
    server.once("exit", code => { clearTimeout(timeout); reject(new Error(`PHP exited ${code}: ${output}`)); });
    server.stderr.on("data", chunk => {
      output += chunk;
      const match = output.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (match) { clearTimeout(timeout); resolve(`http://127.0.0.1:${match[1]}/api/room-planner.php`); }
    });
  });
  let cookie = "", csrf = "";
  const request = async (body, expected = 200) => {
    const response = await fetch(url, { method: "POST", headers: {
      "Content-Type": "application/json", Cookie: cookie, "X-CSRF-Token": csrf,
    }, body: JSON.stringify(body) });
    cookie = response.headers.get("set-cookie")?.split(";")[0] || cookie;
    assert.equal(response.status, expected, `API ${body.action} returned ${response.status}`);
    return response;
  };
  const session = await (await request({ action: "session" })).json();
  csrf = session.csrf;
  assert.equal(session.capabilities.pdfEngine, "latex");
  const created = await (await request({ action: "save", plan, variants: [], contact: {
    company: "Müller & Co_#", contactName: "Test {Kontakt}", email: "test@example.invalid", location: "Testort",
  } }, 201)).json();
  assert.equal(created.success, true);
  const report = { action: "report", id: created.id, editToken: created.editToken };
  const tex = await (await request({ ...report, format: "tex" })).text();
  assert.equal((tex.match(/\\begin\{tikzpicture\}/g) || []).length, 2);
  assert.equal(tex.includes("data:image"), false);
  const texFile = join(directory, "example.tex"); writeFileSync(texFile, tex);
  const compile = spawnSync(compiler, ["-no-shell-escape", "-interaction=nonstopmode", "-halt-on-error", texFile], {
    cwd: directory, encoding: "utf8", timeout: 30000,
  });
  const artifacts = process.env.SLT_LATEX_TEST_OUTPUT ? resolve(process.env.SLT_LATEX_TEST_OUTPUT) : null;
  if (artifacts) {
    mkdirSync(artifacts, { recursive: true }); writeFileSync(join(artifacts, "example.tex"), tex);
    writeFileSync(join(artifacts, "compile.log"), (compile.stdout || "") + (compile.stderr || ""));
  }
  assert.equal(compile.status, 0, `pdflatex failed: ${compile.stdout}\n${compile.stderr}`);
  const response = await request({ ...report, format: "pdf" });
  assert.equal(response.headers.get("x-report-engine"), "latex", "A working compiler must not silently fall back");
  const pdf = Buffer.from(await response.arrayBuffer());
  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
  const pdfFile = join(directory, "api-report.pdf"); writeFileSync(pdfFile, pdf);
  const info = spawnSync("pdfinfo", [pdfFile], { encoding: "utf8" });
  assert.equal(info.status, 0, info.stderr);
  assert.ok(Number(info.stdout.match(/Pages:\s+(\d+)/)?.[1]) >= 2);
  const text = spawnSync("pdftotext", [pdfFile, "-"], { encoding: "utf8" });
  assert.equal(text.status, 0, text.stderr);
  for (const value of ["Müller", "Test {Kontakt}", "Maßstäblicher Grundriss", "Räumliche Modellansicht", "Stückliste", "Offene Fach-"]) {
    assert.ok(text.stdout.includes(value), `PDF missing ${value}`);
  }
  if (artifacts) {
    writeFileSync(join(artifacts, "example.pdf"), readFileSync(join(directory, "example.pdf")));
    writeFileSync(join(artifacts, "api-report.pdf"), pdf);
    writeFileSync(join(artifacts, "pdfinfo.txt"), info.stdout);
    writeFileSync(join(artifacts, "report.txt"), text.stdout);
  }
});