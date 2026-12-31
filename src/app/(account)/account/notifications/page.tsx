import { NotificationPreferencesForm } from "@/components/account/notification-preferences-form";
import { getNotificationPreferences } from "@/modules/account/privacy-consent.service";
import { requireAuth } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

export default async function NotificationPreferencesPage() {
  const session = await requireAuth("/login");
  const prefs = await getNotificationPreferences(session.user.id);

  return <NotificationPreferencesForm initialPreferences={prefs} />;
}
