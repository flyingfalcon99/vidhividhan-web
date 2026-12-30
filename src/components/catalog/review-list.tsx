import { MapPin, ShieldCheck, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatRating, type CatalogReviewDto } from "@/modules/catalog/catalog.types";

export interface ReviewListProps {
  reviews: CatalogReviewDto[];
  ratingAvgX100?: number;
  reviewCount?: number;
  heading?: string;
  className?: string;
}

function formatReviewDate(isoDate: string): string | null {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return "D";
  const last = parts[parts.length - 1];
  if (parts.length === 1 || !last) return first.slice(0, 2).toUpperCase();
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

export function ReviewList({
  reviews,
  ratingAvgX100,
  reviewCount,
  heading = "Devotee Experiences",
  className,
}: ReviewListProps) {
  return (
    <section aria-label={heading} className={cn("space-y-6", className)}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-saffron">
            Verified Testimonials
          </p>
          <h2 className="mt-1 font-serif text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {heading}
          </h2>
        </div>

        {typeof ratingAvgX100 === "number" ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-sand-border bg-surface px-4 py-2 text-sm shadow-xs">
            <Star className="h-4 w-4 fill-gold text-gold" aria-hidden="true" />
            <span className="font-bold text-ink">{formatRating(ratingAvgX100)}</span>
            <span className="text-ink-muted">
              ({reviewCount ?? reviews.length}{" "}
              {(reviewCount ?? reviews.length) === 1 ? "review" : "reviews"})
            </span>
          </div>
        ) : null}
      </div>

      {reviews.length === 0 ? (
        <Card className="bg-sand/40 text-center py-10">
          <p className="text-sm text-ink-muted">
            No devotee reviews yet. Be the first to share your sacred experience.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {reviews.map((review) => {
            const clampedRating = Math.max(1, Math.min(5, Math.round(review.rating)));
            const dateLabel = formatReviewDate(review.createdAt);

            return (
              <Card key={review.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className="inline-flex items-center gap-0.5"
                      aria-label={`Rated ${clampedRating} out of 5 stars`}
                    >
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={cn(
                            "h-4 w-4",
                            idx < clampedRating
                              ? "fill-gold text-gold"
                              : "fill-sand text-sand-border"
                          )}
                          aria-hidden="true"
                        />
                      ))}
                    </div>

                    {review.verifiedBooking ? (
                      <Badge variant="trust" className="text-[11px]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Verified Booking
                      </Badge>
                    ) : null}
                  </div>

                  {review.title ? (
                    <h3 className="mt-3 font-serif text-base font-bold text-ink">{review.title}</h3>
                  ) : null}

                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{review.comment}</p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-sand pt-3.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-saffron-soft text-xs font-bold text-saffron"
                    >
                      {getInitials(review.authorName)}
                    </span>
                    <div className="min-w-0 leading-tight">
                      <p className="truncate text-sm font-semibold text-ink">{review.authorName}</p>
                      {review.authorLocation ? (
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-muted">
                          <MapPin className="h-3 w-3 shrink-0 text-saffron/80" />
                          <span className="truncate">{review.authorLocation}</span>
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {dateLabel ? (
                    <span className="shrink-0 text-xs text-ink-muted">{dateLabel}</span>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
