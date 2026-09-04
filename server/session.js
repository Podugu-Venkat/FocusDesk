import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

/**
 * Returns the current authenticated user's session on the server, or null.
 * Use in API routes and server components.
 */
export async function getCurrentUser() {
  const session = await getServerSession(authOptions);
  return session?.user ?? null;
}
