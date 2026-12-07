import { describe, expect, it } from "vitest";
import { loginKey, normalizeName } from "../src/lib/names";

describe("account names", () => {
  it("trims and collapses whitespace while keeping the readable spelling", () => {
    expect(normalizeName("  Aman   Sharma  ")).toBe("Aman Sharma");
    expect(normalizeName("Riya\tMehta")).toBe("Riya Mehta");
  });

  it("matches logins case-insensitively", () => {
    expect(loginKey("  AMAN   sharma ")).toBe("aman sharma");
    expect(loginKey("Aman Sharma")).toBe(loginKey("aman sharma"));
  });

  it("does not treat two different names as the same login", () => {
    expect(loginKey("Aman Sharma")).not.toBe(loginKey("Aman S Sharma"));
  });
});
