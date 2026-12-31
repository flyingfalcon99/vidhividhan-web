"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import {
  CATALOG_ARCHETYPES,
  LIFE_GOALS,
  type CatalogArchetype,
  type LifeGoal,
} from "@/db/schema/catalog";
import type {
  AdminCatalogItemRow,
  AdminCategoryOption,
} from "@/modules/admin/catalog-admin.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface CatalogEditorFormProps {
  open: boolean;
  mode: "create" | "edit";
  item?: AdminCatalogItemRow | null;
  categories: AdminCategoryOption[];
  onClose: () => void;
  onSaved: (saved: AdminCatalogItemRow) => void;
}

const ARCHETYPE_LABELS: Record<CatalogArchetype, string> = {
  PUJA_RITUAL: "Puja & Ritual",
  CONSULTATION: "Vedic Consultation",
  PHYSICAL_PRODUCT: "Pooja Samagri & Product",
  ASTROLOGY_REPORT: "Astrology Report",
};

const GST_PRESETS_BPS = [0, 500, 1200, 1800, 2800] as const;

const ALLOWED_IMAGE_TYPES = new Set(["image/webp", "image/avif", "image/jpeg", "image/png"]);

function slugifyTitle(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

function minorToMajorInput(minor: number | null | undefined): string {
  if (minor === null || minor === undefined) return "";
  return (minor / 100).toFixed(minor % 100 === 0 ? 0 : 2);
}

function majorInputToMinor(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.round(parsed * 100);
}

function formatLifeGoalLabel(goal: LifeGoal): string {
  return goal
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

interface FormState {
  title: string;
  slug: string;
  archetype: CatalogArchetype;
  categoryId: string;
  subtitle: string;
  shortDescription: string;
  description: string;
  deity: string;
  lifeGoal: LifeGoal | "";
  primaryImageUrl: string;
  inrRupees: string;
  usdDollars: string;
  hsnSacCode: string;
  gstRateBps: number;
  weightGrams: string;
  stockQty: string;
  defaultVariantName: string;
  defaultVariantSku: string;
  featured: boolean;
  published: boolean;
  commercialApproved: boolean;
}

function buildInitialState(
  mode: "create" | "edit",
  item: AdminCatalogItemRow | null | undefined,
  categories: AdminCategoryOption[]
): FormState {
  if (mode === "edit" && item) {
    return {
      title: item.title,
      slug: item.slug,
      archetype: item.archetype,
      categoryId: item.categoryId,
      subtitle: item.subtitle ?? "",
      shortDescription: item.shortDescription,
      description: item.description,
      deity: item.deity ?? "",
      lifeGoal: item.lifeGoal ?? "",
      primaryImageUrl: item.primaryImageUrl ?? "",
      inrRupees: minorToMajorInput(item.basePriceInrPaise),
      usdDollars: minorToMajorInput(item.basePriceUsdCents),
      hsnSacCode: item.hsnSacCode ?? "",
      gstRateBps: item.gstRateBps,
      weightGrams: item.weightGrams !== null ? String(item.weightGrams) : "",
      stockQty: item.stockQty !== null ? String(item.stockQty) : "",
      defaultVariantName: item.defaultVariant?.name ?? "",
      defaultVariantSku: item.defaultVariant?.sku ?? "",
      featured: item.featured,
      published: item.published,
      commercialApproved: item.commercialApproved,
    };
  }

  const defaultArchetype: CatalogArchetype = "PUJA_RITUAL";
  const matchingCat = categories.find((c) => c.archetype === defaultArchetype) ?? categories[0];

  return {
    title: "",
    slug: "",
    archetype: defaultArchetype,
    categoryId: matchingCat?.id ?? "",
    subtitle: "",
    shortDescription: "",
    description: "",
    deity: "",
    lifeGoal: "",
    primaryImageUrl: "",
    inrRupees: "",
    usdDollars: "",
    hsnSacCode: "",
    gstRateBps: 0,
    weightGrams: "",
    stockQty: "",
    defaultVariantName: "Standard Offering",
    defaultVariantSku: "",
    featured: false,
    published: false,
    commercialApproved: false,
  };
}

export function CatalogEditorForm({
  open,
  mode,
  item,
  categories,
  onClose,
  onSaved,
}: CatalogEditorFormProps) {
  const [form, setForm] = React.useState<FormState>(() =>
    buildInitialState(mode, item, categories)
  );
  const [slugTouched, setSlugTouched] = React.useState(mode === "edit");
  const [submitting, setSubmitting] = React.useState(false);
  const [uploadingImage, setUploadingImage] = React.useState(false);
  const [uploadSuccess, setUploadSuccess] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (open) {
      setForm(buildInitialState(mode, item, categories));
      setSlugTouched(mode === "edit");
      setError(null);
      setUploadSuccess(null);
    }
  }, [open, mode, item, categories]);

  React.useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open) {
    return null;
  }

  const archetypeCategories = categories.filter((c) => c.archetype === form.archetype);
  const visibleCategories = archetypeCategories.length > 0 ? archetypeCategories : categories;

  function handleArchetypeChange(nextArchetype: CatalogArchetype) {
    const matching = categories.filter((c) => c.archetype === nextArchetype);
    const keepCurrent = matching.some((c) => c.id === form.categoryId);
    setForm((prev) => ({
      ...prev,
      archetype: nextArchetype,
      categoryId: keepCurrent
        ? prev.categoryId
        : (matching[0]?.id ?? categories[0]?.id ?? prev.categoryId),
      commercialApproved:
        nextArchetype === "ASTROLOGY_REPORT"
          ? mode === "edit"
            ? prev.commercialApproved
            : false
          : prev.commercialApproved,
    }));
  }

  function handleTitleChange(value: string) {
    setForm((prev) => ({
      ...prev,
      title: value,
      slug: !slugTouched && mode === "create" ? slugifyTitle(value) : prev.slug,
    }));
  }

  async function handleImageFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadSuccess(null);

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setError("Unsupported image format. Please choose WebP, AVIF, JPEG, or PNG.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image must be 10 MB or smaller.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setUploadingImage(true);
    try {
      const presignRes = await fetch("/api/media/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type,
          folder: "catalog",
        }),
      });

      const presignJson = (await presignRes.json().catch(() => null)) as {
        uploadUrl?: string;
        publicUrl?: string;
        key?: string;
        error?: string;
      } | null;

      if (!presignRes.ok || !presignJson?.uploadUrl || !presignJson?.publicUrl) {
        throw new Error(presignJson?.error ?? "Unable to generate R2 presigned upload URL.");
      }

      const uploadRes = await fetch(presignJson.uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": file.type,
        },
        body: file,
      });

      if (!uploadRes.ok) {
        throw new Error(`R2 upload failed (HTTP ${uploadRes.status}).`);
      }

      setForm((prev) => ({ ...prev, primaryImageUrl: presignJson.publicUrl ?? "" }));
      setUploadSuccess(`Uploaded ${file.name} to Cloudflare R2.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const basePriceInrPaise = majorInputToMinor(form.inrRupees);
    if (!basePriceInrPaise) {
      setError("Please enter a valid positive INR price (e.g., 1500).");
      return;
    }

    let basePriceUsdCents: number | null = null;
    if (form.usdDollars.trim().length > 0) {
      const parsedUsd = majorInputToMinor(form.usdDollars);
      if (!parsedUsd) {
        setError(
          "Manual USD override must be a valid positive number (e.g., 25.00), or leave blank for live FX."
        );
        return;
      }
      basePriceUsdCents = parsedUsd;
    }

    const stockQty =
      form.stockQty.trim() === "" ? null : Math.max(0, Math.floor(Number(form.stockQty)));
    if (stockQty !== null && !Number.isFinite(stockQty)) {
      setError("Stock quantity must be a valid non-negative integer.");
      return;
    }

    const weightGrams =
      form.weightGrams.trim() === "" ? null : Math.max(0, Math.floor(Number(form.weightGrams)));
    if (weightGrams !== null && !Number.isFinite(weightGrams)) {
      setError("Weight (grams) must be a valid non-negative integer.");
      return;
    }

    if (!form.categoryId) {
      setError("Please select a catalog category.");
      return;
    }

    const payload = {
      slug: form.slug.trim().toLowerCase(),
      archetype: form.archetype,
      categoryId: form.categoryId,
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || null,
      shortDescription: form.shortDescription.trim(),
      description: form.description.trim(),
      deity: form.deity.trim() || null,
      lifeGoal: form.lifeGoal || null,
      primaryImageUrl: form.primaryImageUrl.trim() || null,
      basePriceInrPaise,
      basePriceUsdCents,
      hsnSacCode: form.hsnSacCode.trim() || null,
      gstRateBps: form.gstRateBps,
      weightGrams,
      stockQty,
      featured: form.featured,
      published: form.published,
      ...(form.archetype === "ASTROLOGY_REPORT"
        ? { commercialApproved: form.commercialApproved }
        : {}),
      ...(form.defaultVariantName.trim()
        ? { defaultVariantName: form.defaultVariantName.trim() }
        : {}),
      ...(form.defaultVariantSku.trim()
        ? { defaultVariantSku: form.defaultVariantSku.trim() }
        : {}),
    };

    setSubmitting(true);
    try {
      const endpoint =
        mode === "edit" && item
          ? `/api/admin/catalog/${encodeURIComponent(item.id)}`
          : "/api/admin/catalog";

      const res = await fetch(endpoint, {
        method: mode === "edit" ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = (await res.json().catch(() => null)) as {
        item?: AdminCatalogItemRow;
        error?: string;
        details?: { fieldErrors?: Record<string, string[] | undefined> };
      } | null;

      if (!res.ok || !json?.item) {
        const fieldErrors = json?.details?.fieldErrors;
        const firstFieldIssue = fieldErrors
          ? Object.entries(fieldErrors).find(([, errs]) => errs && errs.length > 0)
          : undefined;
        const detailMsg = firstFieldIssue
          ? `${firstFieldIssue[0]}: ${firstFieldIssue[1]?.[0]}`
          : null;
        throw new Error(detailMsg ?? json?.error ?? "Failed to save catalog offering.");
      }

      onSaved(json.item);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save catalog offering.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalog-editor-title"
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col border-l border-sand-border bg-canvas shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sand-border bg-surface px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="saffron">
                {mode === "create" ? "New Offering" : "Edit Offering"}
              </Badge>
              <span className="text-xs font-medium text-ink-muted">
                {ARCHETYPE_LABELS[form.archetype]}
              </span>
            </div>
            <h2 id="catalog-editor-title" className="mt-1 font-serif text-xl font-bold text-ink">
              {mode === "create"
                ? "Create Sacred Catalog Offering"
                : (item?.title ?? "Update Catalog Offering")}
            </h2>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close catalog editor"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
            {error ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                <span>{error}</span>
              </div>
            ) : null}

            {/* Core Identity */}
            <section className="space-y-4 rounded-xl border border-sand-border bg-surface p-4">
              <h3 className="font-serif text-sm font-bold uppercase tracking-wider text-ink-muted">
                1. Offering Identity & Classification
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="cat-title">Title *</Label>
                  <Input
                    id="cat-title"
                    required
                    minLength={2}
                    maxLength={180}
                    placeholder="e.g., Rudrabhishek Mahapuja at Kashi Vishwanath"
                    value={form.title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-slug">URL Slug *</Label>
                  <Input
                    id="cat-slug"
                    required
                    pattern="^[a-z0-9-]+$"
                    placeholder="rudrabhishek-mahapuja"
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setForm((prev) => ({
                        ...prev,
                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                      }));
                    }}
                  />
                  <p className="text-[11px] text-ink-muted">
                    Lowercase alphanumeric with hyphens only.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-archetype">Archetype *</Label>
                  <select
                    id="cat-archetype"
                    value={form.archetype}
                    onChange={(e) => handleArchetypeChange(e.target.value as CatalogArchetype)}
                    className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:border-saffron"
                  >
                    {CATALOG_ARCHETYPES.map((arch) => (
                      <option key={arch} value={arch}>
                        {ARCHETYPE_LABELS[arch]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-category">Category *</Label>
                  <select
                    id="cat-category"
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm((prev) => ({ ...prev, categoryId: e.target.value }))}
                    className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:border-saffron"
                  >
                    {visibleCategories.length === 0 ? (
                      <option value="">No categories available</option>
                    ) : (
                      visibleCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                          {!cat.active ? " (Inactive)" : ""}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-subtitle">Subtitle</Label>
                  <Input
                    id="cat-subtitle"
                    maxLength={240}
                    placeholder="Performed by certified Kashi Vedpathis"
                    value={form.subtitle}
                    onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-deity">Presiding Deity</Label>
                  <Input
                    id="cat-deity"
                    maxLength={80}
                    placeholder="e.g., Lord Shiva, Maa Lakshmi"
                    value={form.deity}
                    onChange={(e) => setForm((prev) => ({ ...prev, deity: e.target.value }))}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-goal">Life Goal / Intention</Label>
                  <select
                    id="cat-goal"
                    value={form.lifeGoal}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        lifeGoal: e.target.value as LifeGoal | "",
                      }))
                    }
                    className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:border-saffron"
                  >
                    <option value="">None specified</option>
                    {LIFE_GOALS.map((goal) => (
                      <option key={goal} value={goal}>
                        {formatLifeGoalLabel(goal)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-short-desc">Short Description *</Label>
                <textarea
                  id="cat-short-desc"
                  required
                  minLength={10}
                  maxLength={500}
                  rows={2}
                  placeholder="Concise summary shown on catalog cards (10–500 characters)."
                  value={form.shortDescription}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, shortDescription: e.target.value }))
                  }
                  className="w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:border-saffron"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-desc">Full Description *</Label>
                <textarea
                  id="cat-desc"
                  required
                  minLength={10}
                  rows={4}
                  placeholder="Detailed ritual vidhi, consultation scope, or product craftsmanship details."
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  className="w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:border-saffron"
                />
              </div>
            </section>

            {/* Pricing, Tax & Inventory */}
            <section className="space-y-4 rounded-xl border border-sand-border bg-surface p-4">
              <h3 className="font-serif text-sm font-bold uppercase tracking-wider text-ink-muted">
                2. Dual-Currency Pricing, GST & Inventory
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="cat-price-inr">Base Price (INR ₹) *</Label>
                  <Input
                    id="cat-price-inr"
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    placeholder="2100"
                    value={form.inrRupees}
                    onChange={(e) => setForm((prev) => ({ ...prev, inrRupees: e.target.value }))}
                  />
                  <p className="text-[11px] text-ink-muted">
                    Stored as{" "}
                    <span className="font-mono font-semibold text-ink">
                      {majorInputToMinor(form.inrRupees) ?? 0}
                    </span>{" "}
                    paise
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-price-usd">Manual USD Override ($)</Label>
                  <Input
                    id="cat-price-usd"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="Leave blank for live FX"
                    value={form.usdDollars}
                    onChange={(e) => setForm((prev) => ({ ...prev, usdDollars: e.target.value }))}
                  />
                  <p className="text-[11px] text-ink-muted">
                    {majorInputToMinor(form.usdDollars)
                      ? `Fixed at ${majorInputToMinor(form.usdDollars)} USD cents`
                      : "Auto-converted from INR via daily FX rate"}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-hsn">HSN / SAC Code</Label>
                  <Input
                    id="cat-hsn"
                    maxLength={20}
                    placeholder="e.g., 999799 or 33074100"
                    value={form.hsnSacCode}
                    onChange={(e) => setForm((prev) => ({ ...prev, hsnSacCode: e.target.value }))}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-gst">GST Rate (% / bps)</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {GST_PRESETS_BPS.map((bps) => (
                      <button
                        key={bps}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, gstRateBps: bps }))}
                        className={cn(
                          "rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                          form.gstRateBps === bps
                            ? "border-saffron bg-saffron text-white"
                            : "border-sand-border bg-canvas text-ink-muted hover:border-saffron/60 hover:text-ink"
                        )}
                      >
                        {bps / 100}%
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-ink-muted">
                    Stored as{" "}
                    <span className="font-mono font-semibold text-ink">{form.gstRateBps}</span> bps
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-stock">Stock Quantity</Label>
                  <Input
                    id="cat-stock"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="Blank = unlimited"
                    value={form.stockQty}
                    onChange={(e) => setForm((prev) => ({ ...prev, stockQty: e.target.value }))}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-weight">Weight (grams)</Label>
                  <Input
                    id="cat-weight"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="For physical samagri shipping"
                    value={form.weightGrams}
                    onChange={(e) => setForm((prev) => ({ ...prev, weightGrams: e.target.value }))}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-variant-name">Default Package / Variant Name</Label>
                  <Input
                    id="cat-variant-name"
                    maxLength={120}
                    placeholder="Standard Offering"
                    value={form.defaultVariantName}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        defaultVariantName: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cat-variant-sku">Default SKU</Label>
                  <Input
                    id="cat-variant-sku"
                    maxLength={80}
                    placeholder="Auto-generated if left blank"
                    value={form.defaultVariantSku}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        defaultVariantSku: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
            </section>

            {/* Primary Image & Direct R2 Upload */}
            <section className="space-y-3 rounded-xl border border-sand-border bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-serif text-sm font-bold uppercase tracking-wider text-ink-muted">
                  3. Offering Artwork (Cloudflare R2)
                </h3>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/webp,image/avif,image/jpeg,image/png"
                  onChange={handleImageFileSelected}
                  className="sr-only"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingImage || submitting}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploadingImage ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <UploadCloud className="h-3.5 w-3.5 text-saffron" />
                  )}
                  {uploadingImage ? "Uploading to R2…" : "Upload Image to R2"}
                </Button>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-sand-border bg-sand/60">
                  {form.primaryImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={form.primaryImageUrl}
                      alt={form.title || "Offering preview"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="h-6 w-6 text-ink-muted/60" />
                  )}
                </div>

                <div className="flex-1 space-y-1.5">
                  <Label htmlFor="cat-img-url">Primary Image URL</Label>
                  <Input
                    id="cat-img-url"
                    type="url"
                    placeholder="https://media.vidhividhan.com/catalog/..."
                    value={form.primaryImageUrl}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, primaryImageUrl: e.target.value }))
                    }
                  />
                  {uploadSuccess ? (
                    <p className="flex items-center gap-1 text-xs font-medium text-teal-trust">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {uploadSuccess}
                    </p>
                  ) : (
                    <p className="text-[11px] text-ink-muted">
                      Upload directly via <code className="font-mono">/api/media/presign</code> or
                      paste an existing R2 CDN URL.
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Visibility & Governance Toggles */}
            <section className="space-y-3 rounded-xl border border-sand-border bg-surface p-4">
              <h3 className="font-serif text-sm font-bold uppercase tracking-wider text-ink-muted">
                4. Storefront Visibility & Compliance
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-sand-border bg-canvas/70 p-3 hover:border-saffron/60">
                  <input
                    type="checkbox"
                    checked={form.published}
                    onChange={(e) => setForm((prev) => ({ ...prev, published: e.target.checked }))}
                    className="mt-1 h-4 w-4 rounded border-sand-border accent-saffron"
                  />
                  <div>
                    <p className="text-sm font-semibold text-ink">Published on Storefront</p>
                    <p className="text-xs text-ink-muted">
                      Visible to devotees on public catalog & search routes.
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-sand-border bg-canvas/70 p-3 hover:border-saffron/60">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm((prev) => ({ ...prev, featured: e.target.checked }))}
                    className="mt-1 h-4 w-4 rounded border-sand-border accent-saffron"
                  />
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                      <Sparkles className="h-3.5 w-3.5 text-gold" />
                      Featured Offering
                    </p>
                    <p className="text-xs text-ink-muted">
                      Highlighted on the Vidhividhan homepage & curated shelves.
                    </p>
                  </div>
                </label>
              </div>

              {form.archetype === "ASTROLOGY_REPORT" ? (
                <label
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors",
                    form.commercialApproved
                      ? "border-teal-trust/40 bg-teal-soft/60"
                      : "border-gold/40 bg-saffron-soft/70"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={form.commercialApproved}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        commercialApproved: e.target.checked,
                      }))
                    }
                    className="mt-1 h-4 w-4 rounded border-sand-border accent-teal-trust"
                  />
                  <div className="space-y-0.5">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                      <ShieldCheck
                        className={cn(
                          "h-4 w-4",
                          form.commercialApproved ? "text-teal-trust" : "text-saffron"
                        )}
                      />
                      Commercial Astrology Report Approved
                    </p>
                    <p className="text-xs text-ink-muted">
                      Required governance flag for paid PDF Kundli & Vedic report generation. New
                      Astrology Reports default to unapproved until commercial API & Jyotish QA
                      review is signed off.
                    </p>
                  </div>
                </label>
              ) : null}
            </section>
          </div>

          {/* Sticky Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-sand-border bg-surface px-6 py-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || uploadingImage}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving…
                </>
              ) : mode === "create" ? (
                "Create Offering"
              ) : (
                "Save Changes"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
