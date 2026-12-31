import { AdminOrdersTable } from "@/components/admin/orders-table";
import { requireAdminOrManager } from "@/modules/auth/rbac";
import { listAdminOrders } from "@/modules/admin/order-admin.service";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  await requireAdminOrManager();
  const orders = await listAdminOrders({ limit: 50 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-ink">Orders &amp; Fulfillment</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Review captured orders, download GST invoices, and dispatch Samagri shipments or Puja
          Prasadam.
        </p>
      </div>
      <AdminOrdersTable initialOrders={orders} />
    </div>
  );
}
