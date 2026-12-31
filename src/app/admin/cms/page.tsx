import { CmsManager } from "@/components/admin/cms-manager";
import { requireAdminOrManager } from "@/modules/auth/rbac";
import { listAllAdminBlogs, listAllAdminFestivals } from "@/modules/cms/cms-admin.service";

export const dynamic = "force-dynamic";

export default async function AdminCmsPage() {
  await requireAdminOrManager();
  const [blogs, festivals] = await Promise.all([listAllAdminBlogs(), listAllAdminFestivals()]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-ink">
          Gyan Ganga Blog &amp; Festival Campaigns
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Publish Vedic articles and seasonal festival landing pages with instant ISR revalidation.
        </p>
      </div>
      <CmsManager initialBlogs={blogs} initialFestivals={festivals} />
    </div>
  );
}
