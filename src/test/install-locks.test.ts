import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("keeps both supported lockfile roots consistent with the actual package manifest", () => {
  const manifest = JSON.parse(readFileSync("package.json", "utf8"));
  const npm = JSON.parse(readFileSync("package-lock.json", "utf8"));
  const bun = JSON.parse(readFileSync("bun.lock", "utf8").replace(/,\s*([}\]])/g, "$1"));
  for (const scope of ["dependencies", "devDependencies"]) {
    expect(npm.packages[""][scope]).toEqual(manifest[scope]);
    expect(bun.workspaces[""][scope]).toEqual(manifest[scope]);
    for (const name of Object.keys(manifest[scope])) {
      expect(npm.packages[`node_modules/${name}`]?.version).toBeTypeOf("string");
      expect(bun.packages[name]?.[0]).toBeTypeOf("string");
    }
  }
});