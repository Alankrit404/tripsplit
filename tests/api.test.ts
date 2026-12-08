import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError, fail, getSearchParam, handle, json, parseBody } from "../src/lib/server/api";
import { MoneyError } from "../src/lib/money";

function post(body: string, type = "application/json"): Request {
  return new Request("https://example.test/api", {
    method: "POST",
    headers: { "content-type": type },
    body,
  });
}

describe("json", () => {
  it("sets a JSON content type and disables caching", () => {
    const response = json({ ok: true });
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});

describe("fail", () => {
  it("uses a 400 by default and a custom status when given", async () => {
    expect(fail("bad").status).toBe(400);
    const response = fail("forbidden", 403);
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "forbidden" });
  });
});

describe("handle", () => {
  it("maps ApiError to its status and message", async () => {
    const response = await handle(async () => {
      throw new ApiError(403, "Only the trip admin can do that");
    });
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Only the trip admin can do that" });
  });

  it("maps ZodError to a 400 with the first issue", async () => {
    const parsed = z.object({ name: z.string() }).safeParse({});
    if (parsed.success) throw new Error("Expected parsing to fail");

    const response = await handle(async () => {
      throw parsed.error;
    });
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBeTruthy();
  });

  it("maps MoneyError to a 400 without leaking internals", async () => {
    const response = await handle(async () => {
      throw new MoneyError("Exact shares must add up to the total amount");
    });
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe("Exact shares must add up to the total amount");
  });

  it("turns unexpected errors into a generic 500", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const response = await handle(async () => {
        throw new Error("connection string leaked");
      });
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: "Something went wrong. Please try again.",
      });
      expect(spy).toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});

describe("parseBody", () => {
  const schema = z.object({ name: z.string().min(1) });

  it("returns the parsed data for a valid body", async () => {
    await expect(parseBody(post('{"name":"Aman"}'), schema)).resolves.toEqual({ name: "Aman" });
  });

  it("rejects malformed JSON", async () => {
    await expect(parseBody(post("{"), schema)).rejects.toMatchObject({ status: 400 });
  });

  it("rejects a body that does not match the schema", async () => {
    await expect(parseBody(post('{"name":""}'), schema)).rejects.toMatchObject({ status: 400 });
  });
});

describe("getSearchParam", () => {
  it("reads a query parameter or returns null", () => {
    const request = new Request("https://example.test/api?code=RAJ7X2");
    expect(getSearchParam(request, "code")).toBe("RAJ7X2");
    expect(getSearchParam(request, "missing")).toBeNull();
  });
});
