import { eq } from "drizzle-orm";
import { SecurityLoginPanel } from "@/components/account/security-login-panel";
import { getDb } from "@/db";
import { account } from "@/db/schema/auth";
import { requireAuth } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

export default async function SecurityLoginPage() {
  const session = await requireAuth("/login");
  const role = (session.user as { role?: string }).role ?? "customer";
  const linkedAccounts = await getDb()
    .select({ providerId: account.providerId })
    .from(account)
    .where(eq(account.userId, session.user.id));

  return (
    <SecurityLoginPanel
      email={session.user.email}
      name={session.user.name}
      emailVerified={Boolean(session.user.emailVerified)}
      role={role}
      connectedProviders={linkedAccounts.map((a) => a.providerId)}
    />
  );
}
