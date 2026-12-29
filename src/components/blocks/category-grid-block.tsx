import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import type { CategoryGridBlockData } from "@/modules/cms/cms.types";

export function CategoryGridBlock({ data }: { data: CategoryGridBlockData }) {
  return (
    <section id="offerings" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-widest text-saffron">{data.eyebrow}</p>
        <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-ink">
          {data.heading}
        </h2>
        <p className="mt-3 text-base text-ink-muted">{data.subheading}</p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.items.map((item) => (
          <Card
            key={item.slug}
            className="group flex flex-col justify-between transition-all hover:border-saffron/50 hover:shadow-md"
          >
            <div>
              <Badge variant="saffron" className="mb-3">
                {item.tag}
              </Badge>
              <CardTitle className="group-hover:text-saffron transition-colors">
                {item.title}
              </CardTitle>
              <CardDescription className="mt-2 leading-relaxed">{item.subtitle}</CardDescription>
            </div>

            <div className="mt-5 pt-4 border-t border-sand">
              <Link
                href={item.href}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-saffron hover:text-saffron-hover"
              >
                Explore
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
