import type { PageServerLoad } from "./$types";
import { redirect } from "@sveltejs/kit";
import { getCurrentUser } from "$lib/server/auth";

export const load: PageServerLoad = async ({ cookies }) => {
  const user = await getCurrentUser(cookies);
  if (!user) redirect(303, "/login?next=/trips/new");
  return {};
};
