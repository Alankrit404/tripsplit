import type { PageServerLoad } from "./$types";
import { redirect } from "@sveltejs/kit";
import { getCurrentUser } from "$lib/server/auth";

export const load: PageServerLoad = async ({ cookies, url }) => {
  const user = await getCurrentUser(cookies);
  if (user) redirect(303, "/dashboard");
  const next = url.searchParams.get("next") ?? "/dashboard";
  return { next: next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard" };
};
