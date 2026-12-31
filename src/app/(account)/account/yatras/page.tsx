import { Compass } from "lucide-react";
import { SupportTicketsPanel } from "@/components/account/support-tickets-panel";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { listUserSupportTickets } from "@/modules/account/support.service";
import { requireAuth } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

export default async function MyYatrasPage() {
  const session = await requireAuth("/login");
  const tickets = await listUserSupportTickets(session.user.id);
  const yatraTickets = tickets.filter((t) => t.category === "YATRA_ENQUIRY");

  return (
    <div className="space-y-6">
      <Card className="border-saffron/30 bg-saffron-soft/45">
        <div className="flex flex-wrap items-center gap-2">
          <Compass className="h-5 w-5 text-saffron" />
          <Badge variant="saffron">Coming Soon · Priority Enquiry Open</Badge>
        </div>
        <CardTitle className="mt-2 text-2xl">My Yatras &amp; Guided Tirth Pilgrimages</CardTitle>
        <CardDescription className="mt-1.5">
          Curated Chardham, Kashi Vishwanath, Ujjain Mahakaleshwar &amp; Shakti Peeth pilgrimage
          packages are launching soon. Submit a pilgrimage enquiry below to join our priority batch.
        </CardDescription>
      </Card>

      <SupportTicketsPanel initialTickets={yatraTickets} defaultCategory="YATRA_ENQUIRY" />
    </div>
  );
}
