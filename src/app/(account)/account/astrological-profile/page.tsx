import { AstrologicalProfileForm } from "@/components/account/astrological-profile-form";
import { getAstrologicalProfile } from "@/modules/account/profiles.service";
import { requireAuth } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

export default async function AstrologicalProfilePage() {
  const session = await requireAuth("/login");
  const profile = await getAstrologicalProfile(session.user.id);

  return <AstrologicalProfileForm initialProfile={profile} />;
}
