import { ZodError, type ZodType } from "zod";
import { MoneyError } from "$lib/money";

/**
 * One error shape for the whole API. Handlers throw ApiError / ZodError /
 * MoneyError and `handle` converts them into a JSON `{ error }` response with
 * the right status; unexpected errors are logged server-side and returned as a
 * generic 500 so stack traces and SQL never reach the browser.
 */
export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

export function json(data: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...(init?.headers ?? {}),
    },
  });
}

export function fail(message: string, status = 400): Response {
  return json({ error: message }, { status });
}

export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ApiError) {
      return fail(error.message, error.status);
    }
    if (error instanceof ZodError) {
      return fail(error.issues[0]?.message ?? "Invalid input", 400);
    }
    if (error instanceof MoneyError) {
      return fail(error.message, 400);
    }
    console.error("[api]", error);
    return fail("Something went wrong. Please try again.", 500);
  }
}

export async function parseBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError(400, "Invalid request body");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, parsed.error.issues[0]?.message ?? "Invalid input");
  }
  return parsed.data;
}

export function getSearchParam(request: Request, key: string): string | null {
  return new URL(request.url).searchParams.get(key);
}
