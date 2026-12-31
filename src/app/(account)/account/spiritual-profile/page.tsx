import { SpiritualProfileForm } from "@/components/account/spiritual-profile-form";
import { getSpiritualProfile } from "@/modules/account/profiles.service";
import { requireAuth } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

export default async function SpiritualProfilePage() {
  const session = await requireAuth("/login");
  const profile = await getSpiritualProfile(session.user.id);

  return <SpiritualProfileForm initialProfile={profile} />;
}
