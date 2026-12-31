import { CouponsManager } from "@/components/admin/coupons-manager";
import { requireAdminOrManager } from "@/modules/auth/rbac";
import { listAdminCoupons } from "@/modules/admin/coupon-admin.service";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  await requireAdminOrManager();
  const coupons = await listAdminCoupons();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-ink">Festival &amp; Promo Coupons</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Create, activate, or retire percentage and flat-INR promotional discount codes.
        </p>
      </div>
      <CouponsManager initialCoupons={coupons} />
    </div>
  );
}
