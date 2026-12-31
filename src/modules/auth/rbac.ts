import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";
import { getEnv } from "@/lib/env";
import type { UserRole } from "@/db/schema/auth";

export const ADMIN_PANEL_ROLES: readonly UserRole[] = ["admin", "manager", "pandit", "astrologer"];
export const ADMIN_MANAGER_ROLES: readonly UserRole[] = ["admin", "manager"];
export const RITUAL_STAFF_ROLES: readonly UserRole[] = ["pandit", "astrologer"];

export class AuthGuardError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 403, code = "FORBIDDEN") {
    super(message);
    this.name = "AuthGuardError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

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

export function isAdminOrManager(userRole: string | null | undefined): boolean {
  return hasRequiredRole(userRole, ADMIN_MANAGER_ROLES);
}

export function isStaffRole(userRole: string | null | undefined): boolean {
  return hasRequiredRole(userRole, ADMIN_PANEL_ROLES);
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

export async function requireAdminOrManager(options?: {
  loginPath?: string;
  forbiddenPath?: string;
}) {
  return requireRole(ADMIN_MANAGER_ROLES, {
    loginPath: options?.loginPath ?? "/login",
    forbiddenPath: options?.forbiddenPath ?? "/admin/bookings",
  });
}

export async function requireStaffPortal(options?: { loginPath?: string; forbiddenPath?: string }) {
  return requireRole(ADMIN_PANEL_ROLES, options);
}

export async function requireApiSession(): Promise<{
  userId: string;
  email: string;
  name: string;
  role: UserRole;
}> {
  const session = await getServerSession();
  if (!session) {
    throw new AuthGuardError("Authentication required.", 401, "UNAUTHORIZED");
  }
  const role = ((session.user as { role?: string }).role ?? "customer") as UserRole;
  return {
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name,
    role,
  };
}

export async function requireApiRole(allowedRoles: readonly UserRole[]) {
  const actor = await requireApiSession();
  if (!hasRequiredRole(actor.role, allowedRoles)) {
    throw new AuthGuardError("Insufficient permissions for this resource.", 403, "FORBIDDEN");
  }
  return actor;
}
