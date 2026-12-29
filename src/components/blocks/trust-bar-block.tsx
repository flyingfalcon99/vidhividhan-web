import { ShieldCheck } from "lucide-react";
import type { TrustBarBlockData } from "@/modules/cms/cms.types";

export function TrustBarBlock({ data }: { data: TrustBarBlockData }) {
  return (
    <section className="border-b border-sand-border bg-surface">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {data.items.map((item) => (
          <div key={item.title} className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-soft text-teal-trust">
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
