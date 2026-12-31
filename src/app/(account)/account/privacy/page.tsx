import { PrivacyConsentPanel } from "@/components/account/privacy-consent-panel";
import { listUserConsents } from "@/modules/account/privacy-consent.service";
import { requireAuth } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

export default async function PrivacyConsentPage() {
  const session = await requireAuth("/login");
  const consents = await listUserConsents(session.user.id);

  return <PrivacyConsentPanel initialConsents={consents} />;
}
