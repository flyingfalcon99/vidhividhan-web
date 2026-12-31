import { FamilyMembersManager } from "@/components/account/family-members-manager";
import { LifeEventsManager } from "@/components/account/life-events-manager";
import { listFamilyMembers } from "@/modules/account/profiles.service";
import { listLifeEventReminders } from "@/modules/account/reminders.service";
import { requireAuth } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

export default async function FamilyAndRemindersPage() {
  const session = await requireAuth("/login");
  const [members, reminders] = await Promise.all([
    listFamilyMembers(session.user.id),
    listLifeEventReminders(session.user.id),
  ]);

  return (
    <div className="space-y-8">
      <FamilyMembersManager initialMembers={members} />
      <div id="reminders" className="scroll-mt-24">
        <LifeEventsManager initialReminders={reminders} familyMembers={members} />
      </div>
    </div>
  );
}
