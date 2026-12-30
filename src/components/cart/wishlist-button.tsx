"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCart } from "./cart-provider";

export interface WishlistButtonProps {
  itemId: string;
  className?: string;
  showLabel?: boolean;
  size?: "sm" | "md";
}

export function WishlistButton({
  itemId,
  className,
  showLabel = false,
  size = "sm",
}: WishlistButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isWishlisted, toggleWishlist } = useCart();

  const [pending, setPending] = React.useState(false);
  const [authRedirecting, setAuthRedirecting] = React.useState(false);

  const saved = isWishlisted(itemId);

  async function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    if (pending || authRedirecting) return;

    setPending(true);
    try {
      const result = await toggleWishlist(itemId);
      if (result.requiresAuth) {
        setAuthRedirecting(true);
        const redirectTarget = pathname ? `?redirect=${encodeURIComponent(pathname)}` : "";
        window.setTimeout(() => {
          router.push(`/login${redirectTarget}`);
        }, 450);
      }
    } finally {
      setPending(false);
    }
  }

  const sizeClasses = showLabel
    ? size === "md"
      ? "h-10 px-3.5 text-sm"
      : "h-9 px-3 text-xs"
    : size === "md"
      ? "h-10 w-10"
      : "h-9 w-9";

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending || authRedirecting}
      aria-pressed={saved}
      aria-label={
        authRedirecting
          ? "Redirecting to sign in"
          : saved
            ? "Remove from wishlist"
            : "Save to wishlist"
      }
      title={
        authRedirecting
          ? "Sign in to save to wishlist"
          : saved
            ? "Saved in wishlist"
            : "Save to wishlist"
      }
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/40 disabled:cursor-not-allowed disabled:opacity-75",
        saved
          ? "border-saffron/40 bg-saffron-soft text-saffron hover:bg-saffron-soft/80"
          : "border-sand-border bg-surface/95 text-ink-muted hover:border-saffron/50 hover:text-saffron",
        sizeClasses,
        className
      )}
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Heart
          className={cn("h-4 w-4 transition-transform", saved && "fill-saffron text-saffron")}
        />
      )}
      {authRedirecting ? (
        <span className="text-xs font-medium whitespace-nowrap">Sign in…</span>
      ) : showLabel ? (
        <span className="font-semibold whitespace-nowrap">{saved ? "Saved" : "Save"}</span>
      ) : null}
    </button>
  );
}
