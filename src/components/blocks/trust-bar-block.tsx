import { ShieldCheck } from "lucide-react";
import type { TrustBarBlockData } from "@/modules/cms/cms.types";

export function TrustBarBlock({ data }: { data: TrustBarBlockData }) {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6">
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-sand-border bg-surface p-5 shadow-xs sm:grid-cols-2 lg:grid-cols-4 lg:gap-6 lg:p-6">
        {data.items.map((item) => (
          <div key={item.title} className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-soft text-teal-trust">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-sans text-sm font-bold text-ink">{item.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">{item.description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
