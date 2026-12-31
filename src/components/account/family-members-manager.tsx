"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Loader2, Pencil, Plus, Trash2, Users, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import type { FamilyMemberDto } from "@/modules/account/account.types";

export interface FamilyMembersManagerProps {
  initialMembers: FamilyMemberDto[];
}

const RELATION_OPTIONS = [
  "Spouse",
  "Father",
  "Mother",
  "Son",
  "Daughter",
  "Brother",
  "Sister",
  "Grandparent",
  "In-Law",
  "Relative",
  "Other",
] as const;

interface FamilyFormState {
  fullName: string;
  relation: string;
  gotra: string;
  nakshatra: string;
  rashi: string;
  dob: string;
  includeInSankalp: boolean;
  notes: string;
  consentGranted: boolean;
}

const EMPTY_FORM: FamilyFormState = {
  fullName: "",
  relation: "Spouse",
  gotra: "",
  nakshatra: "",
  rashi: "",
  dob: "",
  includeInSankalp: true,
  notes: "",
  consentGranted: false,
};

export function FamilyMembersManager({ initialMembers }: FamilyMembersManagerProps) {
  const [members, setMembers] = React.useState<FamilyMemberDto[]>(initialMembers);
  const [showForm, setShowForm] = React.useState(initialMembers.length === 0);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState<FamilyFormState>(EMPTY_FORM);

  const [submitting, setSubmitting] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  function startAdd() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setSuccess(null);
    setShowForm(true);
  }

  function startEdit(member: FamilyMemberDto) {
    setEditingId(member.id);
    setForm({
      fullName: member.fullName,
      relation: member.relation,
      gotra: member.gotra ?? "",
      nakshatra: member.nakshatra ?? "",
      rashi: member.rashi ?? "",
      dob: member.dob ?? "",
      includeInSankalp: member.includeInSankalp,
      notes: member.notes ?? "",
      consentGranted: true,
    });
    setError(null);
    setSuccess(null);
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.fullName.trim()) {
      setError("Please enter the family member's full name.");
      return;
    }

    if (!editingId && !form.consentGranted) {
      setError("Please confirm consent before saving a family member's spiritual details.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        relation: form.relation.trim(),
        gotra: form.gotra.trim() || null,
        nakshatra: form.nakshatra.trim() || null,
        rashi: form.rashi.trim() || null,
        dob: form.dob.trim() || null,
        includeInSankalp: form.includeInSankalp,
        notes: form.notes.trim() || null,
        consentGranted: true,
      };

      const url = editingId
        ? `/api/account/family/${encodeURIComponent(editingId)}`
        : "/api/account/family";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => null)) as {
        member?: FamilyMemberDto;
        error?: string;
      } | null;

      if (!res.ok || !data?.member) {
        throw new Error(data?.error ?? "Could not save family member.");
      }

      if (editingId) {
        setMembers((prev) => prev.map((m) => (m.id === editingId ? data.member! : m)));
        setSuccess(`Updated ${data.member.fullName}.`);
      } else {
        setMembers((prev) => [...prev, data.member!]);
        setSuccess(`Added ${data.member.fullName} to your family circle.`);
      }

      setEditingId(null);
      setForm(EMPTY_FORM);
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save family member.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(member: FamilyMemberDto) {
    setError(null);
    setSuccess(null);
    setDeletingId(member.id);
    try {
      const res = await fetch(`/api/account/family/${encodeURIComponent(member.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Could not remove family member.");
      }
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      setSuccess(`Removed ${member.fullName} from your family profiles.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove family member.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-saffron-soft text-saffron">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>Family Circle ({members.length})</CardTitle>
              <CardDescription className="mt-0.5">
                Save loved ones with their Gotra and Nakshatra to include them in family Sankalp
                rituals with one click.
              </CardDescription>
            </div>
          </div>

          <Button type="button" size="sm" onClick={startAdd}>
            <Plus className="h-4 w-4" />
            Add Family Member
          </Button>
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {success ? (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 rounded-xl border border-teal-trust/30 bg-teal-soft px-4 py-3 text-xs font-medium text-teal-trust"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        ) : null}

        {/* Add / Edit Form */}
        {showForm ? (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="mt-5 space-y-4 rounded-2xl border border-saffron/30 bg-canvas/85 p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-serif text-base font-bold text-ink">
                {editingId ? "Edit Family Member" : "Add New Family Member"}
              </h4>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-ink-muted hover:bg-sand hover:text-ink"
                aria-label="Close form"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="fam-name">Full Name *</Label>
                <Input
                  id="fam-name"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  placeholder="e.g., Sunita Sharma"
                  maxLength={120}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fam-relation">Relation *</Label>
                <select
                  id="fam-relation"
                  value={form.relation}
                  onChange={(e) => setForm((f) => ({ ...f, relation: e.target.value }))}
                  className="flex h-10 w-full rounded-lg border border-sand-border bg-surface px-3.5 py-2 text-sm text-ink focus-visible:border-saffron focus-visible:ring-2 focus-visible:ring-saffron/35 focus-visible:outline-none"
                >
                  {RELATION_OPTIONS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fam-gotra">Gotra</Label>
                <Input
                  id="fam-gotra"
                  value={form.gotra}
                  onChange={(e) => setForm((f) => ({ ...f, gotra: e.target.value }))}
                  placeholder="e.g., Kashyap"
                  maxLength={120}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fam-nakshatra">Nakshatra</Label>
                <Input
                  id="fam-nakshatra"
                  value={form.nakshatra}
                  onChange={(e) => setForm((f) => ({ ...f, nakshatra: e.target.value }))}
                  placeholder="e.g., Rohini"
                  maxLength={80}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fam-rashi">Rashi</Label>
                <Input
                  id="fam-rashi"
                  value={form.rashi}
                  onChange={(e) => setForm((f) => ({ ...f, rashi: e.target.value }))}
                  placeholder="e.g., Vrishabha"
                  maxLength={80}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fam-dob">Date of Birth</Label>
                <Input
                  id="fam-dob"
                  type="date"
                  value={form.dob}
                  onChange={(e) => setForm((f) => ({ ...f, dob: e.target.value }))}
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
              <input
                type="checkbox"
                checked={form.includeInSankalp}
                onChange={(e) => setForm((f) => ({ ...f, includeInSankalp: e.target.checked }))}
                className="h-4 w-4 rounded border-sand-border accent-saffron"
              />
              Include automatically in family Pooja Sankalp
            </label>

            {!editingId ? (
              <div className="rounded-xl border border-saffron/25 bg-saffron-soft/45 p-3">
                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-ink">
                  <input
                    type="checkbox"
                    checked={form.consentGranted}
                    onChange={(e) => setForm((f) => ({ ...f, consentGranted: e.target.checked }))}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-sand-border accent-saffron"
                  />
                  <span>
                    I confirm I have permission to store this family member&apos;s name, Gotra, and
                    birth details with Vidhividhan for Sankalp rituals and auspicious reminders.
                  </span>
                </label>
              </div>
            ) : null}

            <div className="flex items-center justify-end gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : editingId ? (
                  "Save Changes"
                ) : (
                  "Add Member"
                )}
              </Button>
            </div>
          </form>
        ) : null}

        {/* Family Members List */}
        {members.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-sand-border bg-canvas/60 p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-serif text-base font-bold text-ink">
                        {member.fullName}
                      </p>
                      <p className="text-xs font-medium text-saffron">{member.relation}</p>
                    </div>
                    {member.includeInSankalp ? (
                      <Badge variant="trust" className="shrink-0 text-[10px]">
                        In Sankalp
                      </Badge>
                    ) : (
                      <Badge variant="neutral" className="shrink-0 text-[10px]">
                        Optional
                      </Badge>
                    )}
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-ink-muted">
                    {member.gotra ? (
                      <div>
                        <dt className="inline font-semibold text-ink">Gotra:</dt>{" "}
                        <dd className="inline">{member.gotra}</dd>
                      </div>
                    ) : null}
                    {member.nakshatra ? (
                      <div>
                        <dt className="inline font-semibold text-ink">Nakshatra:</dt>{" "}
                        <dd className="inline">{member.nakshatra}</dd>
                      </div>
                    ) : null}
                    {member.rashi ? (
                      <div>
                        <dt className="inline font-semibold text-ink">Rashi:</dt>{" "}
                        <dd className="inline">{member.rashi}</dd>
                      </div>
                    ) : null}
                    {member.dob ? (
                      <div>
                        <dt className="inline font-semibold text-ink">DOB:</dt>{" "}
                        <dd className="inline">{member.dob}</dd>
                      </div>
                    ) : null}
                  </dl>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-sand pt-2.5">
                  <Button type="button" variant="ghost" size="sm" onClick={() => startEdit(member)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={deletingId === member.id}
                    onClick={() => void handleDelete(member)}
                    className="text-red-700 hover:bg-red-50 hover:text-red-800"
                  >
                    {deletingId === member.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : !showForm ? (
          <div className="mt-5 rounded-xl border border-dashed border-sand-border bg-canvas/50 p-6 text-center">
            <p className="text-sm font-semibold text-ink">No family profiles added yet</p>
            <p className="mt-1 text-xs text-ink-muted">
              Add your spouse, parents, or children so their Gotra &amp; Nakshatra are always ready
              for Sankalp.
            </p>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
