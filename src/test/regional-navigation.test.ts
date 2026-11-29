import { describe, expect, it } from "vitest";
import { ALL_ROUTES } from "@/data/seo-routes";
import { getLocalSEORoutes } from "@/data/localSEO";
import { regionalHubs, regionalNavigation } from "@/data/regionalNavigation";
import { readFileSync } from "node:fs";

describe("Existing regional navigation", () => {
  const regions = getLocalSEORoutes();
  const paths = new Set(ALL_ROUTES.map(route => route.path));
  it("covers exactly 36 existing regional paths from the five existing content hubs", () => {
    expect(regions).toHaveLength(36);
    const destinations = new Set(Object.keys(regionalHubs).flatMap(path => regionalNavigation(path).links.map(link => link.to)));
    expect(destinations.size).toBe(36);
    expect([...destinations].sort()).toEqual(regions.map(route => route.path).sort());
  });
  it("has only canonical existing destinations and no self-links or duplicates", () => {
    for (const source of [...Object.keys(regionalHubs), ...regions.map(route => route.path)]) {
      expect(paths.has(source)).toBe(true);
      const links = regionalNavigation(source).links;
      expect(new Set(links.map(link => link.to)).size).toBe(links.length);
      for (const link of links) {
        expect(link.to).not.toBe(source);
        expect(paths.has(link.to)).toBe(true);
      }
    }
  });
  it("connects each city's five services without cross-city mass links", () => {
    for (const route of regions.filter(route => route.city !== "nrw")) {
      const links = regionalNavigation(route.path).links;
      expect(links).toHaveLength(4);
      expect(links.every(link => link.to.endsWith(`/${route.city}`))).toBe(true);
    }
  });
  it("keeps the staged policy deletion exact and historical migration intact", () => {
    expect(readFileSync("docs/pending-migrations/20261129113800_remove_legacy_cv_read_policy.sql", "utf8").trim()).toBe('DROP POLICY IF EXISTS "Allow reading CVs" ON storage.objects;');
    expect(readFileSync("supabase/migrations/20260308165748_ad2da262-703f-4524-a9e0-8a6ac50b3a1a.sql", "utf8")).toContain('CREATE POLICY "Allow reading CVs"');
  });
});