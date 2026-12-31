import { OrdersList } from "@/components/account/orders-list";
import { requireAuth } from "@/modules/auth/rbac";
import { listUserOrders } from "@/modules/checkout/checkout.service";

export const dynamic = "force-dynamic";

export default async function MyOrdersPage() {
  const session = await requireAuth("/login");
  const orders = await listUserOrders(session.user.id);

  return <OrdersList orders={orders} />;
}
