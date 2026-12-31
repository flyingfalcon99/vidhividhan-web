import { SupportTicketsPanel } from "@/components/account/support-tickets-panel";
import { listUserSupportTickets } from "@/modules/account/support.service";
import { requireAuth } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

export default async function HelpAndSupportPage() {
  const session = await requireAuth("/login");
  const tickets = await listUserSupportTickets(session.user.id);

  return <SupportTicketsPanel initialTickets={tickets} />;
}
