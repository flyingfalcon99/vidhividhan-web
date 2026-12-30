"use client";

import * as React from "react";
import type { CartSummaryDto } from "@/modules/cart/cart.types";

export interface AddCartItemInput {
  itemId: string;
  variantId: string;
  quantity?: number;
}

export interface CartActionResult {
  ok: boolean;
  error?: string;
}

export interface WishlistToggleResult {
  ok: boolean;
  saved?: boolean;
  requiresAuth?: boolean;
  error?: string;
}

export interface CartContextValue {
  cart: CartSummaryDto | null;
  isOpen: boolean;
  loading: boolean;
  wishlistIds: string[];
  isWishlisted: (itemId: string) => boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  refreshCart: () => Promise<void>;
  addItem: (input: AddCartItemInput) => Promise<CartActionResult>;
  updateQuantity: (cartItemId: string, quantity: number) => Promise<CartActionResult>;
  removeItem: (cartItemId: string) => Promise<CartActionResult>;
  clearCart: () => Promise<CartActionResult>;
  applyCoupon: (code: string) => Promise<CartActionResult>;
  removeCoupon: () => Promise<CartActionResult>;
  toggleWishlist: (itemId: string) => Promise<WishlistToggleResult>;
}

const CartContext = React.createContext<CartContextValue | null>(null);

export interface CartProviderProps {
  children: React.ReactNode;
  initialCart?: CartSummaryDto | null;
  initialWishlistIds?: string[];
}

export function CartProvider({
  children,
  initialCart = null,
  initialWishlistIds,
}: CartProviderProps) {
  const [cart, setCart] = React.useState<CartSummaryDto | null>(initialCart);
  const [isOpen, setIsOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [wishlistIds, setWishlistIds] = React.useState<string[]>(initialWishlistIds ?? []);

  const refreshCart = React.useCallback(async () => {
    try {
      const response = await fetch("/api/cart", {
        method: "GET",
        cache: "no-store",
      });
      if (!response.ok) return;
      const data = (await response.json()) as CartSummaryDto;
      setCart(data);
    } catch {
      // Non-fatal network failure; keep last known cart state
    }
  }, []);

  const refreshWishlist = React.useCallback(async () => {
    try {
      const response = await fetch("/api/wishlist", {
        method: "GET",
        cache: "no-store",
      });
      if (!response.ok) return;
      const data = (await response.json()) as { itemIds?: string[] };
      if (Array.isArray(data.itemIds)) {
        setWishlistIds(data.itemIds);
      }
    } catch {
      // Non-fatal
    }
  }, []);

  React.useEffect(() => {
    if (!initialCart) {
      void refreshCart();
    }
    if (initialWishlistIds === undefined) {
      void refreshWishlist();
    }
  }, [initialCart, initialWishlistIds, refreshCart, refreshWishlist]);

  React.useEffect(() => {
    const handleCurrencyChanged = () => {
      void refreshCart();
    };
    window.addEventListener("vv:currency-changed", handleCurrencyChanged);
    return () => {
      window.removeEventListener("vv:currency-changed", handleCurrencyChanged);
    };
  }, [refreshCart]);

  const openDrawer = React.useCallback(() => setIsOpen(true), []);
  const closeDrawer = React.useCallback(() => setIsOpen(false), []);

  const addItem = React.useCallback(async (input: AddCartItemInput): Promise<CartActionResult> => {
    setLoading(true);
    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: input.itemId,
          variantId: input.variantId,
          quantity: input.quantity ?? 1,
        }),
      });
      const data = (await response.json()) as CartSummaryDto & { error?: string };

      if (!response.ok) {
        return { ok: false, error: data.error || "Unable to add item to cart." };
      }

      setCart(data);
      setIsOpen(true);
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error while adding item to cart." };
    } finally {
      setLoading(false);
    }
  }, []);

  const updateQuantity = React.useCallback(
    async (cartItemId: string, quantity: number): Promise<CartActionResult> => {
      setLoading(true);
      try {
        const response = await fetch("/api/cart", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cartItemId, quantity }),
        });
        const data = (await response.json()) as CartSummaryDto & { error?: string };

        if (!response.ok) {
          return { ok: false, error: data.error || "Unable to update cart quantity." };
        }

        setCart(data);
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error while updating quantity." };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const removeItem = React.useCallback(async (cartItemId: string): Promise<CartActionResult> => {
    setLoading(true);
    try {
      const response = await fetch(`/api/cart?cartItemId=${encodeURIComponent(cartItemId)}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as CartSummaryDto & { error?: string };

      if (!response.ok) {
        return { ok: false, error: data.error || "Unable to remove item." };
      }

      setCart(data);
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error while removing item." };
    } finally {
      setLoading(false);
    }
  }, []);

  const clearCart = React.useCallback(async (): Promise<CartActionResult> => {
    setLoading(true);
    try {
      const response = await fetch("/api/cart", { method: "DELETE" });
      const data = (await response.json()) as CartSummaryDto & { error?: string };

      if (!response.ok) {
        return { ok: false, error: data.error || "Unable to clear cart." };
      }

      setCart(data);
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error while clearing cart." };
    } finally {
      setLoading(false);
    }
  }, []);

  const applyCoupon = React.useCallback(async (code: string): Promise<CartActionResult> => {
    const trimmed = code.trim();
    if (!trimmed) {
      return { ok: false, error: "Please enter a coupon code." };
    }

    setLoading(true);
    try {
      const response = await fetch("/api/cart/coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed }),
      });
      const data = (await response.json()) as
        CartSummaryDto | { error?: string; cart?: CartSummaryDto };

      if (!response.ok) {
        const errPayload = data as { error?: string; cart?: CartSummaryDto };
        if (errPayload.cart) {
          setCart(errPayload.cart);
        }
        return { ok: false, error: errPayload.error || "Invalid coupon code." };
      }

      setCart(data as CartSummaryDto);
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error while applying coupon." };
    } finally {
      setLoading(false);
    }
  }, []);

  const removeCoupon = React.useCallback(async (): Promise<CartActionResult> => {
    setLoading(true);
    try {
      const response = await fetch("/api/cart/coupon", { method: "DELETE" });
      const data = (await response.json()) as CartSummaryDto & { error?: string };

      if (!response.ok) {
        return { ok: false, error: data.error || "Unable to remove coupon." };
      }

      setCart(data);
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error while removing coupon." };
    } finally {
      setLoading(false);
    }
  }, []);

  const toggleWishlist = React.useCallback(
    async (itemId: string): Promise<WishlistToggleResult> => {
      try {
        const response = await fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ itemId }),
        });

        if (response.status === 401) {
          return {
            ok: false,
            requiresAuth: true,
            error: "Please sign in to save items to your wishlist.",
          };
        }

        const data = (await response.json()) as {
          saved?: boolean;
          itemIds?: string[];
          error?: string;
        };

        if (!response.ok) {
          return { ok: false, error: data.error || "Unable to update wishlist." };
        }

        if (Array.isArray(data.itemIds)) {
          setWishlistIds(data.itemIds);
        } else if (typeof data.saved === "boolean") {
          setWishlistIds((prev) =>
            data.saved ? Array.from(new Set([itemId, ...prev])) : prev.filter((id) => id !== itemId)
          );
        }

        return { ok: true, saved: Boolean(data.saved) };
      } catch {
        return { ok: false, error: "Network error while updating wishlist." };
      }
    },
    []
  );

  const isWishlisted = React.useCallback(
    (itemId: string) => wishlistIds.includes(itemId),
    [wishlistIds]
  );

  const value = React.useMemo<CartContextValue>(
    () => ({
      cart,
      isOpen,
      loading,
      wishlistIds,
      isWishlisted,
      openDrawer,
      closeDrawer,
      refreshCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      applyCoupon,
      removeCoupon,
      toggleWishlist,
    }),
    [
      cart,
      isOpen,
      loading,
      wishlistIds,
      isWishlisted,
      openDrawer,
      closeDrawer,
      refreshCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      applyCoupon,
      removeCoupon,
      toggleWishlist,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = React.useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return context;
}
