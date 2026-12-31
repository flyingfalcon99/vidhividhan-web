"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  Loader2,
  Package,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import { CATALOG_ARCHETYPES, type CatalogArchetype } from "@/db/schema/catalog";
import type {
  AdminCatalogItemRow,
  AdminCategoryOption,
} from "@/modules/admin/catalog-admin.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { CatalogEditorForm } from "./catalog-editor-form";

export interface CatalogTableProps {
  initialItems?: AdminCatalogItemRow[];
  initialCategories?: AdminCategoryOption[];
  categories?: AdminCategoryOption[];
}

type StatusFilter = "ALL" | "PUBLISHED" | "DRAFT";

const ARCHETYPE_META: Record<
  CatalogArchetype,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  PUJA_RITUAL: {
    label: "Puja & Ritual",
    shortLabel: "Puja",
    badgeClass: "bg-saffron-soft text-saffron border border-saffron/25",
    icon: Flame,
  },
  CONSULTATION: {
    label: "Consultation",
    shortLabel: "Consultation",
    badgeClass: "bg-teal-soft text-teal-trust border border-teal-trust/25",
    icon: Users,
  },
  PHYSICAL_PRODUCT: {
    label: "Physical Product",
    shortLabel: "Samagri",
    badgeClass: "bg-sand text-ink border border-sand-border",
    icon: Package,
  },
  ASTROLOGY_REPORT: {
    label: "Astrology Report",
    shortLabel: "Astrology",
    badgeClass: "bg-amber-50 text-amber-900 border border-gold/40",
    icon: Star,
  },
};

function formatInrPaise(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(rupees);
}

function formatUsdCents(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

function formatGstPercent(bps: number): string {
  const pct = bps / 100;
  return `${pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(2)}%`;
}

export function CatalogTable({
  initialItems,
  initialCategories,
  categories: categoriesProp,
}: CatalogTableProps) {
  const providedCategories = initialCategories ?? categoriesProp;
  const [items, setItems] = React.useState<AdminCatalogItemRow[]>(initialItems ?? []);
  const [categories, setCategories] = React.useState<AdminCategoryOption[]>(
    providedCategories ?? []
  );
  const [loading, setLoading] = React.useState(initialItems === undefined);

  const [searchQuery, setSearchQuery] = React.useState("");
  const [archetypeFilter, setArchetypeFilter] = React.useState<CatalogArchetype | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("ALL");

  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editorMode, setEditorMode] = React.useState<"create" | "edit">("create");
  const [editingItem, setEditingItem] = React.useState<AdminCatalogItemRow | null>(null);

  const [busyItemId, setBusyItemId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);

  React.useEffect(() => {
    if (initialItems !== undefined && providedCategories !== undefined) {
      return;
    }

    let cancelled = false;
    async function loadCatalog() {
      setLoading(true);
      try {
        const res = await fetch("/api/admin/catalog", { cache: "no-store" });
        const json = (await res.json().catch(() => null)) as {
          items?: AdminCatalogItemRow[];
          categories?: AdminCategoryOption[];
          error?: string;
        } | null;

        if (!res.ok) {
          throw new Error(json?.error ?? "Unable to load catalog offerings.");
        }
        if (!cancelled) {
          if (initialItems === undefined && json?.items) {
            setItems(json.items);
          }
          if (providedCategories === undefined && json?.categories) {
            setCategories(json.categories);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setFeedback({
            tone: "error",
            message: err instanceof Error ? err.message : "Failed to load catalog.",
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadCatalog();
    return () => {
      cancelled = true;
    };
  }, [initialItems, providedCategories]);

  const countsByArchetype = React.useMemo(() => {
    const counts: Record<CatalogArchetype, number> = {
      PUJA_RITUAL: 0,
      CONSULTATION: 0,
      PHYSICAL_PRODUCT: 0,
      ASTROLOGY_REPORT: 0,
    };
    for (const item of items) {
      counts[item.archetype] = (counts[item.archetype] ?? 0) + 1;
    }
    return counts;
  }, [items]);

  const publishedCount = React.useMemo(
    () => items.filter((item) => item.published).length,
    [items]
  );
  const draftCount = items.length - publishedCount;
  const astrologyApprovedCount = React.useMemo(
    () =>
      items.filter((item) => item.archetype === "ASTROLOGY_REPORT" && item.commercialApproved)
        .length,
    [items]
  );

  const filteredItems = React.useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (archetypeFilter !== "ALL" && item.archetype !== archetypeFilter) {
        return false;
      }
      if (statusFilter === "PUBLISHED" && !item.published) return false;
      if (statusFilter === "DRAFT" && item.published) return false;

      if (!term) return true;
      const haystack = [
        item.title,
        item.slug,
        item.categoryName,
        item.deity ?? "",
        item.hsnSacCode ?? "",
        item.defaultVariant?.sku ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(term);
    });
  }, [items, searchQuery, archetypeFilter, statusFilter]);

  function openCreateDrawer() {
    setEditorMode("create");
    setEditingItem(null);
    setEditorOpen(true);
  }

  function openEditDrawer(item: AdminCatalogItemRow) {
    setEditorMode("edit");
    setEditingItem(item);
    setEditorOpen(true);
  }

  function handleSaved(saved: AdminCatalogItemRow) {
    setItems((prev) => {
      const exists = prev.some((row) => row.id === saved.id);
      if (exists) {
        return prev.map((row) => (row.id === saved.id ? saved : row));
      }
      return [saved, ...prev];
    });
    setFeedback({
      tone: "success",
      message:
        editorMode === "create"
          ? `Created "${saved.title}" and synced storefront cache.`
          : `Updated "${saved.title}" and revalidated storefront routes.`,
    });
  }

  async function quickPatchItem(
    item: AdminCatalogItemRow,
    patch: { published?: boolean; commercialApproved?: boolean; featured?: boolean },
    successLabel: string
  ) {
    setBusyItemId(item.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/catalog/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = (await res.json().catch(() => null)) as {
        item?: AdminCatalogItemRow;
        error?: string;
      } | null;

      if (!res.ok || !json?.item) {
        throw new Error(json?.error ?? "Failed to update offering status.");
      }

      setItems((prev) => prev.map((row) => (row.id === item.id ? json.item! : row)));
      setFeedback({ tone: "success", message: successLabel });
    } catch (err) {
      setFeedback({
        tone: "error",
        message: err instanceof Error ? err.message : "Quick status update failed.",
      });
    } finally {
      setBusyItemId(null);
    }
  }

  async function handleDelete(item: AdminCatalogItemRow) {
    setBusyItemId(item.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/catalog/${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        mode?: "deleted" | "unpublished";
        error?: string;
      } | null;

      if (!res.ok || !json?.ok) {
        throw new Error(json?.error ?? "Unable to remove offering.");
      }

      if (json.mode === "unpublished") {
        setItems((prev) =>
          prev.map((row) =>
            row.id === item.id ? { ...row, published: false, featured: false } : row
          )
        );
        setFeedback({
          tone: "success",
          message: `"${item.title}" has historical orders, so it was safely unpublished to preserve order history.`,
        });
      } else {
        setItems((prev) => prev.filter((row) => row.id !== item.id));
        setFeedback({
          tone: "success",
          message: `Permanently removed "${item.title}" from the catalog.`,
        });
      }
      setConfirmDeleteId(null);
    } catch (err) {
      setFeedback({
        tone: "error",
        message: err instanceof Error ? err.message : "Delete failed.",
      });
    } finally {
      setBusyItemId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI Overview Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Total Offerings
          </p>
          <p className="mt-1 font-serif text-2xl font-bold text-ink">{items.length}</p>
          <p className="mt-0.5 text-xs text-ink-muted">Across all 4 Vedic archetypes</p>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Live Published
          </p>
          <p className="mt-1 font-serif text-2xl font-bold text-teal-trust">{publishedCount}</p>
          <p className="mt-0.5 text-xs text-ink-muted">Visible on storefront & search</p>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Unpublished Drafts
          </p>
          <p className="mt-1 font-serif text-2xl font-bold text-saffron">{draftCount}</p>
          <p className="mt-0.5 text-xs text-ink-muted">Hidden from devotee browse</p>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Astrology Commercial Ready
          </p>
          <p className="mt-1 font-serif text-2xl font-bold text-ink">
            {astrologyApprovedCount}
            <span className="ml-1 font-sans text-sm font-normal text-ink-muted">
              / {countsByArchetype.ASTROLOGY_REPORT}
            </span>
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">Approved paid report SKUs</p>
        </Card>
      </div>

      {/* Feedback Banner */}
      {feedback ? (
        <div
          className={cn(
            "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
            feedback.tone === "success"
              ? "border-teal-trust/30 bg-teal-soft/75 text-teal-trust"
              : "border-red-200 bg-red-50/90 text-red-900"
          )}
        >
          <div className="flex items-center gap-2">
            {feedback.tone === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline underline-offset-2 opacity-80 hover:opacity-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Toolbar & Filters */}
      <Card className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <Input
              type="search"
              placeholder="Search title, slug, SKU, deity, or HSN/SAC…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by publish status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="h-10 rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35"
            >
              <option value="ALL">All Statuses</option>
              <option value="PUBLISHED">Published Only</option>
              <option value="DRAFT">Drafts Only</option>
            </select>

            <Button type="button" onClick={openCreateDrawer}>
              <Plus className="h-4 w-4" />
              New Offering
            </Button>
          </div>
        </div>

        {/* Archetype Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setArchetypeFilter("ALL")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              archetypeFilter === "ALL"
                ? "border-ink bg-ink text-white"
                : "border-sand-border bg-canvas text-ink-muted hover:border-saffron/50 hover:text-ink"
            )}
          >
            All Archetypes
            <span className="rounded-full bg-white/15 px-1.5 py-0.2 text-[11px]">
              {items.length}
            </span>
          </button>

          {CATALOG_ARCHETYPES.map((arch) => {
            const meta = ARCHETYPE_META[arch];
            const Icon = meta.icon;
            const active = archetypeFilter === arch;
            return (
              <button
                key={arch}
                type="button"
                onClick={() => setArchetypeFilter(arch)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  active
                    ? "border-saffron bg-saffron text-white"
                    : "border-sand-border bg-canvas text-ink-muted hover:border-saffron/50 hover:text-ink"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {meta.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[11px]",
                    active ? "bg-white/20 text-white" : "bg-sand text-ink-muted"
                  )}
                >
                  {countsByArchetype[arch]}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Offerings Table */}
      <Card className="overflow-hidden p-0">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-muted">
            <Loader2 className="h-5 w-5 animate-spin text-saffron" />
            Loading catalog offerings…
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-serif text-lg font-bold text-ink">No matching offerings found</p>
            <p className="mt-1 text-sm text-ink-muted">
              Adjust your search or archetype filters, or create a new sacred catalog offering.
            </p>
            <Button type="button" className="mt-4" onClick={openCreateDrawer}>
              <Plus className="h-4 w-4" />
              Create First Offering
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-sand-border bg-sand/55 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3.5">Offering & SKU</th>
                  <th className="px-4 py-3.5">Archetype</th>
                  <th className="px-4 py-3.5">Status & Governance</th>
                  <th className="px-4 py-3.5">INR / USD Pricing</th>
                  <th className="px-4 py-3.5">HSN & GST</th>
                  <th className="px-4 py-3.5">Stock</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-border/80 bg-surface">
                {filteredItems.map((item) => {
                  const archMeta = ARCHETYPE_META[item.archetype];
                  const ArchIcon = archMeta.icon;
                  const isBusy = busyItemId === item.id;
                  const isConfirmingDelete = confirmDeleteId === item.id;

                  return (
                    <tr
                      key={item.id}
                      className={cn(
                        "transition-colors hover:bg-canvas/70",
                        !item.published && "bg-sand/20"
                      )}
                    >
                      {/* Offering Identity */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-start gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-sand-border bg-sand/60">
                            {item.primaryImageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.primaryImageUrl}
                                alt={item.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <ArchIcon className="h-5 w-5 text-saffron" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-semibold text-ink">{item.title}</p>
                              {item.featured ? (
                                <span
                                  title="Featured offering"
                                  className="inline-flex items-center gap-0.5 rounded-full bg-saffron-soft px-1.5 py-0.5 text-[10px] font-semibold text-saffron"
                                >
                                  <Sparkles className="h-2.5 w-2.5" />
                                  Featured
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-0.5 text-xs text-ink-muted">
                              <span className="font-mono">/{item.slug}</span>
                              {" · "}
                              {item.categoryName}
                            </p>
                            {item.defaultVariant ? (
                              <p className="mt-0.5 font-mono text-[11px] text-ink-muted/80">
                                SKU: {item.defaultVariant.sku}
                                {item.variantCount > 1 ? ` (+${item.variantCount - 1} tiers)` : ""}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>

                      {/* Archetype */}
                      <td className="px-4 py-3.5">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                            archMeta.badgeClass
                          )}
                        >
                          <ArchIcon className="h-3 w-3" />
                          {archMeta.shortLabel}
                        </span>
                      </td>

                      {/* Status & Commercial Approval */}
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col items-start gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void quickPatchItem(
                                item,
                                { published: !item.published },
                                item.published
                                  ? `Moved "${item.title}" to Draft.`
                                  : `Published "${item.title}" live on the storefront.`
                              )
                            }
                            title="Click to toggle Published / Draft"
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-opacity hover:opacity-85 disabled:opacity-50 cursor-pointer",
                              item.published
                                ? "border-teal-trust/25 bg-teal-soft text-teal-trust"
                                : "border-sand-border bg-sand text-ink-muted"
                            )}
                          >
                            {item.published ? (
                              <>
                                <Eye className="h-3 w-3" />
                                Published
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3 w-3" />
                                Draft
                              </>
                            )}
                          </button>

                          {item.archetype === "ASTROLOGY_REPORT" ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void quickPatchItem(
                                  item,
                                  { commercialApproved: !item.commercialApproved },
                                  item.commercialApproved
                                    ? `Revoked commercial approval for "${item.title}".`
                                    : `Approved "${item.title}" for commercial Astrology PDF generation.`
                                )
                              }
                              title="Click to toggle Commercial Approval"
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-opacity hover:opacity-85 disabled:opacity-50 cursor-pointer",
                                item.commercialApproved
                                  ? "border-teal-trust/30 bg-teal-soft/80 text-teal-trust"
                                  : "border-gold/40 bg-saffron-soft text-saffron"
                              )}
                            >
                              {item.commercialApproved ? (
                                <>
                                  <ShieldCheck className="h-3 w-3" />
                                  Commercial Approved
                                </>
                              ) : (
                                <>
                                  <ShieldAlert className="h-3 w-3" />
                                  Pending Approval
                                </>
                              )}
                            </button>
                          ) : null}
                        </div>
                      </td>

                      {/* Pricing */}
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-ink">
                          {formatInrPaise(item.basePriceInrPaise)}
                        </p>
                        {item.basePriceUsdCents !== null ? (
                          <p className="mt-0.5 text-xs font-medium text-teal-trust">
                            {formatUsdCents(item.basePriceUsdCents)}{" "}
                            <span className="text-[10px] uppercase text-ink-muted">manual</span>
                          </p>
                        ) : (
                          <p className="mt-0.5 text-[11px] text-ink-muted">USD via live FX</p>
                        )}
                      </td>

                      {/* HSN / GST */}
                      <td className="px-4 py-3.5">
                        <p className="font-mono text-xs font-medium text-ink">
                          {item.hsnSacCode || "—"}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          GST {formatGstPercent(item.gstRateBps)}
                        </p>
                      </td>

                      {/* Stock */}
                      <td className="px-4 py-3.5">
                        {item.stockQty === null ? (
                          <span className="text-xs text-ink-muted">Unlimited</span>
                        ) : item.stockQty === 0 ? (
                          <Badge
                            variant="saffron"
                            className="bg-red-50 text-red-700 border-red-200"
                          >
                            Out of stock
                          </Badge>
                        ) : item.stockQty <= 5 ? (
                          <Badge variant="saffron">{item.stockQty} left</Badge>
                        ) : (
                          <span className="font-medium text-ink">{item.stockQty} in stock</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right">
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="primary"
                              disabled={isBusy}
                              onClick={() => void handleDelete(item)}
                              className="h-8 bg-red-700 px-2.5 text-xs hover:bg-red-800"
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                "Confirm"
                              )}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="h-8 px-2 text-xs"
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={isBusy}
                              onClick={() => openEditDrawer(item)}
                              className="h-8 px-2.5 text-xs"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label={`Delete or unpublish ${item.title}`}
                              className="h-8 px-2 text-ink-muted hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Slide-over Editor Drawer */}
      <CatalogEditorForm
        open={editorOpen}
        mode={editorMode}
        item={editingItem}
        categories={categories}
        onClose={() => setEditorOpen(false)}
        onSaved={handleSaved}
      />
    </div>
  );
}
