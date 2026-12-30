"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Globe } from "lucide-react";
import { cn, type SupportedCurrency } from "@/lib/utils";

export interface CurrencySwitcherProps {
  currentCurrency: SupportedCurrency;
  className?: string;
}

const CURRENCY_OPTIONS: ReadonlyArray<{
  code: SupportedCurrency;
  label: string;
}> = [
  { code: "INR", label: "₹ INR" },
  { code: "USD", label: "$ USD" },
];

export function CurrencySwitcher({ currentCurrency, className }: CurrencySwitcherProps) {
  const router = useRouter();
  const [selected, setSelected] = React.useState<SupportedCurrency>(currentCurrency);
  const [isUpdating, setIsUpdating] = React.useState(false);
  const [isRefreshing, startTransition] = React.useTransition();

  React.useEffect(() => {
    setSelected(currentCurrency);
  }, [currentCurrency]);

  const isPending = isUpdating || isRefreshing;

  async function handleSelect(nextCurrency: SupportedCurrency) {
    if (nextCurrency === selected || isPending) {
      return;
    }

    const previousCurrency = selected;
    setSelected(nextCurrency);
    setIsUpdating(true);

    try {
      const response = await fetch("/api/currency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currency: nextCurrency }),
      });

      if (!response.ok) {
        setSelected(previousCurrency);
        return;
      }

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("vv:currency-changed", { detail: { currency: nextCurrency } })
        );
      }

      startTransition(() => {
        router.refresh();
      });
    } catch {
      setSelected(previousCurrency);
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <div
      role="group"
      aria-label="Select display currency"
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full border border-sand-border bg-sand/85 p-0.5 text-xs font-semibold text-ink shadow-2xs",
        className
      )}
    >
      <span aria-hidden="true" className="flex items-center justify-center pl-2 pr-1 text-saffron">
        <Globe className="h-3.5 w-3.5" />
      </span>

      {CURRENCY_OPTIONS.map((option) => {
        const isActive = selected === option.code;
        return (
          <button
            key={option.code}
            type="button"
            disabled={isPending}
            aria-pressed={isActive}
            onClick={() => void handleSelect(option.code)}
            className={cn(
              "rounded-full px-2.5 py-1 leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-1",
              isActive
                ? "bg-saffron text-white shadow-xs"
                : "cursor-pointer text-ink-muted hover:bg-surface/80 hover:text-ink",
              isPending && "cursor-not-allowed opacity-70"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
