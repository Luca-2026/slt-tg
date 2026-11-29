import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import {
  readFileSync,
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
  readdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const php = process.env.PHP_BINARY || "php",
  decoder = process.env.SLT_TEST_DWGREAD;
test(
  "Real binary DWG: private converter, metres, L-room, invalid/oversized inputs and CSRF",
  {
    timeout: 30000,
    skip: !decoder
      ? "Set SLT_TEST_DWGREAD to a locally installed LibreDWG decoder"
      : false,
  },
  async (t) => {
    const dir = mkdtempSync(join(tmpdir(), "slt-dwg-api-")),
      sessions = join(dir, "sessions");
    mkdirSync(sessions);
    const config = join(dir, "config.json");
    writeFileSync(
      config,
      JSON.stringify({
        SLT_PLANNER_STORAGE: join(dir, "plans.json"),
        SLT_PLANNER_DWGREAD: decoder,
      }),
      { mode: 0o600 },
    );
    const server = spawn(
      php,
      [
        "-d",
        "post_max_size=32M",
        "-d",
        "display_errors=0",
        "-d",
        `session.save_path=${sessions}`,
        "-S",
        "127.0.0.1:0",
        "-t",
        "public",
      ],
      {
        env: { ...process.env, SLT_PLANNER_CONFIG: config },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    t.after(async () => {
      server.kill("SIGTERM");
      await new Promise((r) => server.once("exit", r));
      rmSync(dir, { recursive: true, force: true });
    });
    const url = await new Promise((resolve, reject) => {
      let buf = "";
      server.once("error", reject);
      server.stderr.on("data", (chunk) => {
        buf += chunk;
        const match = buf.match(/http:\/\/127\.0\.0\.1:(\d+)/);
        if (match) resolve(`http://127.0.0.1:${match[1]}/api/`);
      });
    });
    const session = await fetch(url + "room-planner.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "session" }),
    });
    const cookie = session.headers.get("set-cookie").split(";")[0],
      state = await session.json();
    assert.equal(state.capabilities.dwgEnabled, true);
    const before = readdirSync(tmpdir())
      .filter((p) => p.startsWith("slt-dwg-"))
      .sort();
    const binary = readFileSync(
      "tests/fixtures/room-import/multi-room-r2000.dwg",
    );
    assert.equal(binary.subarray(0, 6).toString(), "AC1015");
    const send = async (
      body,
      csrf = state.csrf,
      type = "application/octet-stream",
    ) =>
      fetch(url + "room-planner-import.php", {
        method: "POST",
        headers: { Cookie: cookie, "X-CSRF-Token": csrf, "Content-Type": type },
        body,
      });
    assert.equal((await send(binary, "wrong")).status, 403);
    assert.equal((await send(Buffer.alloc(25_000_001))).status, 413);
    assert.equal(
      (await send(binary, state.csrf, "application/json")).status,
      415,
    );
    assert.equal(
      (await send(readFileSync("tests/fixtures/room-import/broken.dwg")))
        .status,
      422,
    );
    assert.equal(
      (
        await send(
          readFileSync("tests/fixtures/room-import/multi-room-source.dxf"),
        )
      ).status,
      422,
    );
    const response = await send(binary);
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.version, "AC1015");
    assert.equal(result.unitScale, 0.001);
    assert.equal(result.rooms.length, 2);
    assert.equal(result.rooms[0].points.length, 6);
    const p = result.rooms[0].points;
    const area =
      Math.abs(
        p.reduce(
          (n, a, i) =>
            n + a.x * p[(i + 1) % p.length].y - p[(i + 1) % p.length].x * a.y,
          0,
        ) / 2,
      ) *
      0.001 ** 2;
    assert.equal(area, 48);
    assert.deepEqual(
      readdirSync(tmpdir())
        .filter((p) => p.startsWith("slt-dwg-"))
        .sort(),
      before,
      "private conversion temporary files are cleaned",
    );
    assert.equal(
      readdirSync(dir).includes("plans.json"),
      false,
      "import does not create a contact or persisted plan",
    );
  },
);
