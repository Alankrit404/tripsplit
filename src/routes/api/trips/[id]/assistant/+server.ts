import type { RequestHandler } from "./$types";
import { getTripAccess } from "$lib/server/access";
import { handle, json, parseBody } from "$lib/server/api";
import { askAssistant, assertAssistantQuota } from "$lib/server/assistant";
import { buildTripState } from "$lib/server/state";
import { assistantSchema } from "$lib/validation";

// Gemini tool rounds can take a while on the free tier; give the function room.
export const config = { maxDuration: 60 };

export const POST: RequestHandler = ({ request, cookies, params }) =>
  handle(async () => {
    const access = await getTripAccess(cookies, params.id);
    assertAssistantQuota(access.user.id);

    const body = await parseBody(request, assistantSchema);
    const state = await buildTripState(access);

    const reply = await askAssistant({
      state,
      message: body.message,
      interactionId: body.interactionId ?? null,
    });

    return json(reply);
  });
