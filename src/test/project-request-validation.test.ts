import { describe, expect, it } from "vitest";
import { projectRequestSchema, projectResponseAccepted, validateProjectRequest } from "@/lib/project-request-validation";

const valid = { company: "Test GmbH", contactName: "Jörg Müller", email: "test@example.com", roomType: "konferenz", dsgvo: true };

describe("Project request required fields", () => {
  it.each(["company", "contactName", "email"] as const)("requires %s in step one", field => {
    expect(validateProjectRequest({ ...valid, [field]: "" }, 1)[field]).toBeDefined();
  });
  it.each(["company", "contactName", "email"] as const)("rejects whitespace-only %s", field => {
    expect(validateProjectRequest({ ...valid, [field]: " \t " }, 1)[field]).toBeDefined();
  });
  it.each(["kein-email", "name@", "@example.com", "name@example..com"])("rejects invalid email %s", email => {
    expect(validateProjectRequest({ ...valid, email }, 1).email).toBeDefined();
  });
  it("accepts valid email and trims contact values", () => {
    expect(projectRequestSchema.parse({ ...valid, email: " test@example.com ", company: " Test GmbH " }).email).toBe("test@example.com");
    expect(validateProjectRequest(valid, 1)).toEqual({});
  });
  it("requires room type in step two", () => {
    expect(validateProjectRequest({ ...valid, roomType: "" }, 2).roomType).toBeDefined();
  });
  it("rejects unknown room types", () => {
    expect(validateProjectRequest({ ...valid, roomType: "unknown" }, 2).roomType).toBeDefined();
  });
  it("keeps requirements and documents optional", () => {
    expect(validateProjectRequest({}, 3)).toEqual({});
    expect(validateProjectRequest({}, 4)).toEqual({});
    expect(projectRequestSchema.safeParse(valid).success).toBe(true);
  });
  it("requires consent before final submission", () => {
    expect(validateProjectRequest({ ...valid, dsgvo: false }).dsgvo).toBeDefined();
  });
  it("rechecks all earlier required fields before final submission", () => {
    expect(Object.keys(validateProjectRequest({ company: "", contactName: "", email: "", roomType: "", dsgvo: true })))
      .toEqual(["company", "contactName", "email", "roomType"]);
  });
  it("only accepts the existing explicit success contract", () => {
    expect(projectResponseAccepted({ success: true })).toBe(true);
    for (const response of [null, {}, { success: false }, { error: "failed" }, { success: "true" }]) {
      expect(projectResponseAccepted(response)).toBe(false);
    }
  });
});