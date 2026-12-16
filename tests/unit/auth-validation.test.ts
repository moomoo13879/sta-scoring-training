import { describe, expect, it } from "vitest";
import { isAllowedSignupEmail, registerSchema } from "@/features/auth/validation";
import { safeNextPath } from "@/lib/site";

describe("self-registration domain allow-list", () => {
  it("accepts only listed domains, case-insensitively", () => {
    expect(isAllowedSignupEmail("a@sta.com.au", "sta.com.au")).toBe(true);
    expect(isAllowedSignupEmail("a@STA.com.au", "sta.com.au, other.org")).toBe(true);
    expect(isAllowedSignupEmail("a@evil-sta.com.au", "sta.com.au")).toBe(false);
    expect(isAllowedSignupEmail("a@sta.com.au.evil.com", "sta.com.au")).toBe(false);
  });
  it("blocks everyone when no domains are configured", () => {
    expect(isAllowedSignupEmail("a@sta.com.au", "")).toBe(false);
    expect(isAllowedSignupEmail("a@sta.com.au", undefined)).toBe(false);
  });
});

describe("registration form", () => {
  it("rejects short passwords", () => {
    expect(registerSchema.safeParse({ fullName: "A Person", email: "a@b.co", password: "short" }).success).toBe(false);
  });
});

describe("safeNextPath", () => {
  it("only allows same-site paths", () => {
    expect(safeNextPath("/set-password")).toBe("/set-password");
    expect(safeNextPath("//evil.com")).toBe("/dashboard");
    expect(safeNextPath("https://evil.com")).toBe("/dashboard");
    expect(safeNextPath("/\\evil.com")).toBe("/dashboard");
    expect(safeNextPath(null)).toBe("/dashboard");
  });
});

describe("temporary passwords", async () => {
  const { makeTemporaryPassword } = await import("@/features/admin/password");
  it("are long enough, readable and different each time", () => {
    const a = makeTemporaryPassword();
    expect(a).toMatch(/^[a-zA-Z2-9]{4}(-[a-zA-Z2-9]{4}){3}$/);
    expect(a.length).toBeGreaterThanOrEqual(12);
    expect(a).not.toMatch(/[0O1lI]/);
    expect(makeTemporaryPassword()).not.toBe(a);
  });
});
