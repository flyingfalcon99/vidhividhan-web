import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";
import { getEnv } from "@/lib/env";
import type { UserRole } from "@/db/schema/auth";

export const ADMIN_PANEL_ROLES: readonly UserRole[] = ["admin", "manager", "pandit", "astrologer"];

/**
 * Pure RBAC predicate — easy to unit test and reuse across Server Actions & API routes.
 */
export function hasRequiredRole(
  userRole: string | null | undefined,
  allowedRoles: readonly UserRole[]
): boolean {
  if (!userRole) return false;
  return allowedRoles.includes(userRole as UserRole);
}

export async function getServerSession() {
  if (!getEnv().DATABASE_URL) {
    return null;
  }

  try {
    return await getAuth().api.getSession({
      headers: await headers(),
    });
  } catch {
    return null;
  }
}

export async function requireAuth(redirectTo = "/login") {
  const session = await getServerSession();
  if (!session) {
    redirect(redirectTo);
  }
  return session;
}

export async function requireRole(
  allowedRoles: readonly UserRole[],
  options?: { loginPath?: string; forbiddenPath?: string }
) {
  const session = await requireAuth(options?.loginPath ?? "/login");
  const role = (session.user as { role?: string }).role;

  if (!hasRequiredRole(role, allowedRoles)) {
    redirect(options?.forbiddenPath ?? "/account?error=unauthorized");
  }

  return session;
}
