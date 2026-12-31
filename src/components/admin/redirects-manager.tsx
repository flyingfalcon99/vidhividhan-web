"use client";

import * as React from "react";
import { ArrowRight, Loader2, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import type { UrlRedirectRule } from "@/modules/cms/cms.types";

export function RedirectsManager({ initialRedirects }: { initialRedirects: UrlRedirectRule[] }) {
  const [redirects, setRedirects] = React.useState<UrlRedirectRule[]>(initialRedirects);
  const [sourcePath, setSourcePath] = React.useState("");
  const [targetPath, setTargetPath] = React.useState("");
  const [statusCode, setStatusCode] = React.useState<301 | 308>(301);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/redirects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourcePath, targetPath, statusCode, active: true }),
      });
      const data = (await res.json()) as { redirect?: UrlRedirectRule; error?: string };
      if (!res.ok || !data.redirect) throw new Error(data.error ?? "Could not create redirect.");
      setRedirects((prev) => [data.redirect!, ...prev]);
      setSourcePath("");
      setTargetPath("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error adding redirect.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/admin/redirects/${id}`, { method: "DELETE" });
    if (res.ok) setRedirects((prev) => prev.filter((r) => r.id !== id));
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardTitle>Add Legacy / Vanity 301 Redirect</CardTitle>
        <CardDescription className="mt-1">
          Cached in Upstash Redis (10 min TTL) with instant cache bust on create/edit/delete.
        </CardDescription>
        {error ? (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </p>
        ) : null}
        <form
          onSubmit={(e) => void handleCreate(e)}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-4">
            <Label htmlFor="red-src">Legacy Source Path</Label>
            <Input
              id="red-src"
              required
              value={sourcePath}
              onChange={(e) => setSourcePath(e.target.value)}
              placeholder="/product/rudrabhishek-puja"
            />
          </div>
          <div className="sm:col-span-4">
            <Label htmlFor="red-tgt">New Target Path</Label>
            <Input
              id="red-tgt"
              required
              value={targetPath}
              onChange={(e) => setTargetPath(e.target.value)}
              placeholder="/pujas/rudrabhishek-puja"
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="red-code">HTTP Status</Label>
            <select
              id="red-code"
              value={statusCode}
              onChange={(e) => setStatusCode(Number(e.target.value) === 308 ? 308 : 301)}
              className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3 text-sm text-ink"
            >
              <option value={301}>301</option>
              <option value={308}>308</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={saving} className="w-full">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Add
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <CardTitle>Active SEO Redirect Rules ({redirects.length})</CardTitle>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-sand-border text-ink-muted">
              <tr>
                <th className="py-2 pr-3">Source Path</th>
                <th className="py-2 pr-3">Target Path</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Origin</th>
                <th className="py-2 pr-3">Hits</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand">
              {redirects.map((rule) => (
                <tr key={rule.id}>
                  <td className="py-2.5 pr-3 font-mono text-ink">{rule.sourcePath}</td>
                  <td className="py-2.5 pr-3 font-mono text-saffron">
                    <span className="inline-flex items-center gap-1">
                      <ArrowRight className="h-3 w-3" />
                      {rule.targetPath}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge variant="neutral">{rule.statusCode}</Badge>
                  </td>
                  <td className="py-2.5 pr-3">{rule.sourceOrigin}</td>
                  <td className="py-2.5 pr-3 tabular-nums">{rule.hitCount}</td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => void handleDelete(rule.id)}
                      className="text-red-600 hover:underline cursor-pointer"
                      aria-label={`Delete redirect ${rule.sourcePath}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {redirects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-ink-muted">
                    No redirect rules yet. Run the WordPress ETL script or add rules above.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
