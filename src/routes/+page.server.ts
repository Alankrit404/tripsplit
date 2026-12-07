import type { PageServerLoad } from "./$types";
import { getCurrentUser } from "$lib/server/auth";

export const load: PageServerLoad = async ({ cookies }) => {
  const user = await getCurrentUser(cookies);
  return {
    user: user ? { name: user.name, avatarColor: user.avatarColor } : null,
  };
};
