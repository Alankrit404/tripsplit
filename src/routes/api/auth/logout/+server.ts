import type { RequestHandler } from "./$types";
import { destroySession } from "$lib/server/auth";
import { handle, json } from "$lib/server/api";

export const POST: RequestHandler = ({ cookies }) =>
  handle(async () => {
    await destroySession(cookies);
    return json({ ok: true });
  });
