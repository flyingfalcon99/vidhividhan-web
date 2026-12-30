import { cn, type SupportedCurrency } from "@/lib/utils";
import { resolveDisplayPrice } from "@/modules/catalog/catalog.types";

export interface PriceDisplayProps {
  priceInrPaise: number;
  priceUsdCents?: number | null;
  currency: SupportedCurrency;
  inrPerUsd?: number;
  prefix?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<
  NonNullable<PriceDisplayProps["size"]>,
  { prefix: string; amount: string }
> = {
  sm: {
    prefix: "text-xs font-medium text-ink-muted",
    amount: "text-base font-bold tracking-tight text-ink tabular-nums",
  },
  md: {
    prefix: "text-xs font-medium text-ink-muted",
    amount: "text-xl font-bold tracking-tight text-ink tabular-nums",
  },
  lg: {
    prefix: "text-sm font-medium text-ink-muted",
    amount: "font-serif text-2xl sm:text-3xl font-bold tracking-tight text-ink tabular-nums",
  },
};

export function PriceDisplay({
  priceInrPaise,
  priceUsdCents,
  currency,
  inrPerUsd,
  prefix,
  size = "md",
  className,
}: PriceDisplayProps) {
  const resolved = resolveDisplayPrice({
    priceInrPaise,
    priceUsdCents,
    currency,
    inrPerUsd,
  });

  const styles = SIZE_CLASSES[size];

  return (
    <span className={cn("inline-flex items-baseline gap-1.5", className)}>
      {prefix ? <span className={styles.prefix}>{prefix}</span> : null}
      <span className={styles.amount}>{resolved.formatted}</span>
    </span>
  );
}
