"use client";

import * as React from "react";
import { AstrologyBirthForm } from "@/components/astrology/astrology-birth-form";
import { DivisionalChartViewer } from "@/components/astrology/divisional-chart-viewer";
import type { AstrologyChartResult } from "@/modules/astrology/astrology.types";

export function AstrologyPreviewStudio() {
  const [result, setResult] = React.useState<AstrologyChartResult | null>(null);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      <div className="lg:col-span-5">
        <AstrologyBirthForm
          submitLabel="Generate Vedic Chart Preview"
          onResult={(chart) => setResult(chart)}
        />
      </div>
      <div className="lg:col-span-7">
        {result ? (
          <DivisionalChartViewer chart={result} />
        ) : (
          <div className="flex min-h-[380px] flex-col items-center justify-center rounded-2xl border border-dashed border-sand-border bg-surface/70 p-8 text-center">
            <p className="font-serif text-xl font-bold text-ink">
              Interactive D1 · D9 · D10 Vedic Kundli Preview
            </p>
            <p className="mt-2 max-w-md text-sm text-ink-muted">
              Enter your date, time, and place of birth on the left to preview your Lagna (D1),
              Navamsha (D9), Dashamsha (D10), planetary degrees, and Vimshottari Mahadasha in North
              or South Indian chart style.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
