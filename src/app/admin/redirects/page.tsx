import { RedirectsManager } from "@/components/admin/redirects-manager";
import { requireAdminOrManager } from "@/modules/auth/rbac";
import { listAdminRedirects } from "@/modules/seo/redirect.service";

export const dynamic = "force-dynamic";

export default async function AdminRedirectsPage() {
  await requireAdminOrManager();
  const redirects = await listAdminRedirects();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-ink">SEO 301 Redirect Manager</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Preserve 100% of legacy WordPress &amp; WooCommerce SEO equity via Redis-cached 301 rules.
        </p>
      </div>
      <RedirectsManager initialRedirects={redirects} />
    </div>
  );
}
