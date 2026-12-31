import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { requireAuth } from "@/modules/auth/rbac";
import { listUserWishlist } from "@/modules/cart/wishlist.service";
import { getArchetypeLabel, getCatalogItemHref } from "@/modules/catalog/catalog.types";

export const dynamic = "force-dynamic";

export default async function MyWishlistPage() {
  const session = await requireAuth("/login");
  const wishlist = await listUserWishlist(session.user.id);

  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <CardTitle className="flex items-center gap-2">
          <Heart className="h-5 w-5 text-saffron" />
          My Saved Wishlist
        </CardTitle>
        <Badge variant="neutral">{wishlist.length}</Badge>
      </div>
      <CardDescription className="mt-1">
        Offerings you have saved for auspicious upcoming dates and family occasions.
      </CardDescription>

      {wishlist.length > 0 ? (
        <ul className="mt-5 divide-y divide-sand">
          {wishlist.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="saffron">{getArchetypeLabel(item.archetype)}</Badge>
                  <span className="text-xs text-ink-muted">{item.categoryName}</span>
                </div>
                <Link
                  href={getCatalogItemHref(item.archetype, item.slug)}
                  className="mt-1 block font-semibold text-ink hover:text-saffron"
                >
                  {item.title}
                </Link>
              </div>
              <Link
                href={getCatalogItemHref(item.archetype, item.slug)}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                View Offering <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-xl border border-dashed border-sand-border bg-canvas p-8 text-center">
          <p className="text-sm text-ink-muted">Your wishlist is currently empty.</p>
          <div className="mt-4">
            <Link href="/pujas" className={buttonVariants({ variant: "primary", size: "sm" })}>
              Explore Online Poojas
            </Link>
          </div>
        </div>
      )}
    </Card>
  );
}
