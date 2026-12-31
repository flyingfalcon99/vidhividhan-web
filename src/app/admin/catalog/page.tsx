import { CatalogTable } from "@/components/admin/catalog-table";
import { requireAdminOrManager } from "@/modules/auth/rbac";
import { listAdminCatalogItems, listAdminCategories } from "@/modules/admin/catalog-admin.service";

export const dynamic = "force-dynamic";

export default async function AdminCatalogPage() {
  await requireAdminOrManager();
  const [items, categories] = await Promise.all([listAdminCatalogItems(), listAdminCategories()]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-ink">Catalog &amp; Pricing Manager</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Manage Pujas, Consultations, Samagri SKUs, USD overrides, and Commercial Astrology Report
          approvals.
        </p>
      </div>
      <CatalogTable initialItems={items} initialCategories={categories} />
    </div>
  );
}
