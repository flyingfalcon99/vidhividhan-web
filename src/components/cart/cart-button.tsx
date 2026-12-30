"use client";

import * as React from "react";
import { ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCart } from "./cart-provider";

export interface CartButtonProps {
  className?: string;
}

export function CartButton({ className }: CartButtonProps) {
  const { cart, openDrawer } = useCart();
  const itemCount = cart?.itemCount ?? 0;

  return (
    <button
      type="button"
      onClick={openDrawer}
      aria-label={`Open shopping cart${itemCount > 0 ? ` (${itemCount} items)` : ""}`}
      className={cn(
        "relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-sand-border bg-surface text-ink transition-colors hover:border-saffron hover:text-saffron focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/40",
        className
      )}
    >
      <ShoppingBag className="h-4.5 w-4.5" />
      {itemCount > 0 && (
        <span className="absolute -top-1.5 -right-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-saffron px-1 py-0.5 text-[10px] leading-none font-bold text-white shadow-xs">
          {itemCount > 99 ? "99+" : itemCount}
        </span>
      )}
    </button>
  );
}
