"use client";

import * as React from "react";
import { Compass, Moon, Sparkles, Star, Sun } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type {
  AstrologyChartResult,
  ChartStyle,
  DivisionalChart,
  DivisionalHouse,
} from "@/modules/astrology/astrology.types";

export interface DivisionalChartViewerProps {
  chart: AstrologyChartResult;
  initialStyle?: ChartStyle;
  className?: string;
}

type ViewerTabId = "d1" | "d9" | "d10" | "planets" | "dasha";

const TABS: ReadonlyArray<{ id: ViewerTabId; label: string }> = [
  { id: "d1", label: "Rashi (D1)" },
  { id: "d9", label: "Navamsha (D9)" },
  { id: "d10", label: "Dashamsha (D10)" },
  { id: "planets", label: "Planetary Positions" },
  { id: "dasha", label: "Vimshottari Dasha" },
];

const SIGN_ABBR = [
  "Ari",
  "Tau",
  "Gem",
  "Can",
  "Leo",
  "Vir",
  "Lib",
  "Sco",
  "Sag",
  "Cap",
  "Aqu",
  "Pis",
] as const;

/**
 * Canonical North Indian 12-house anchor coordinates in a 400×400 SVG canvas.
 * House 1 sits in the top center diamond and proceeds counter-clockwise.
 */
const NORTH_HOUSE_LAYOUT: Record<
  number,
  { signX: number; signY: number; planetX: number; planetY: number }
> = {
  1: { signX: 200, signY: 162, planetX: 200, planetY: 96 },
  2: { signX: 105, signY: 74, planetX: 105, planetY: 42 },
  3: { signX: 74, signY: 108, planetX: 44, planetY: 104 },
  4: { signX: 162, signY: 204, planetX: 102, planetY: 196 },
  5: { signX: 74, signY: 298, planetX: 44, planetY: 294 },
  6: { signX: 105, signY: 332, planetX: 105, planetY: 358 },
  7: { signX: 200, signY: 244, planetX: 200, planetY: 300 },
  8: { signX: 295, signY: 332, planetX: 295, planetY: 358 },
  9: { signX: 326, signY: 298, planetX: 356, planetY: 294 },
  10: { signX: 238, signY: 204, planetX: 298, planetY: 196 },
  11: { signX: 326, signY: 108, planetX: 356, planetY: 104 },
  12: { signX: 295, signY: 74, planetX: 295, planetY: 42 },
};

/**
 * Canonical South Indian fixed-zodiac 4×4 perimeter grid positions (0=Aries .. 11=Pisces).
 */
const SOUTH_SIGN_CELL: Record<number, { col: number; row: number }> = {
  11: { col: 0, row: 0 }, // Pisces
  0: { col: 1, row: 0 }, // Aries
  1: { col: 2, row: 0 }, // Taurus
  2: { col: 3, row: 0 }, // Gemini
  3: { col: 3, row: 1 }, // Cancer
  4: { col: 3, row: 2 }, // Leo
  5: { col: 3, row: 3 }, // Virgo
  6: { col: 2, row: 3 }, // Libra
  7: { col: 1, row: 3 }, // Scorpio
  8: { col: 0, row: 3 }, // Sagittarius
  9: { col: 0, row: 2 }, // Capricorn
  10: { col: 0, row: 1 }, // Aquarius
};

function chunkPlanets(planets: string[], perLine = 2): string[] {
  if (planets.length === 0) return [];
  const lines: string[] = [];
  for (let i = 0; i < planets.length; i += perLine) {
    lines.push(planets.slice(i, i + perLine).join(" "));
  }
  return lines;
}

function formatDegree(degree: number): string {
  const whole = Math.floor(degree);
  const mins = Math.round((degree - whole) * 60);
  return `${whole}° ${String(mins).padStart(2, "0")}'`;
}

function NorthIndianChartSvg({ divisional }: { divisional: DivisionalChart }) {
  const houseMap = React.useMemo(() => {
    const map = new Map<number, DivisionalHouse>();
    for (const h of divisional.houses) {
      map.set(h.houseNumber, h);
    }
    return map;
  }, [divisional.houses]);

  return (
    <svg
      viewBox="0 0 400 400"
      role="img"
      aria-label={`${divisional.title} (${divisional.code}) North Indian Diamond Chart`}
      className="mx-auto aspect-square w-full max-w-[380px] select-none"
    >
      {/* Warm Temple Parchment Backdrop */}
      <rect
        x="10"
        y="10"
        width="380"
        height="380"
        rx="8"
        fill="#fffdf9"
        stroke="#c25114"
        strokeWidth="2.2"
      />

      {/* Highlight Ascendant (House 1 Top Diamond) */}
      <polygon points="200,10 295,105 200,200 105,105" fill="#fef2e2" fillOpacity="0.85" />

      {/* Diagonals */}
      <line x1="10" y1="10" x2="390" y2="390" stroke="#c98a1c" strokeWidth="1.4" />
      <line x1="390" y1="10" x2="10" y2="390" stroke="#c98a1c" strokeWidth="1.4" />

      {/* Inner Diamond */}
      <polygon
        points="200,10 390,200 200,390 10,200"
        fill="none"
        stroke="#c25114"
        strokeWidth="1.8"
      />

      {/* Houses 1..12 */}
      {Array.from({ length: 12 }, (_, idx) => {
        const houseNum = idx + 1;
        const house = houseMap.get(houseNum);
        const pos = NORTH_HOUSE_LAYOUT[houseNum];
        if (!pos) return null;
        const signNumber = house
          ? house.signIndex + 1
          : ((divisional.ascendantSignIndex + idx) % 12) + 1;
        const lines = chunkPlanets(
          house?.planets ?? [],
          houseNum === 1 || houseNum === 4 || houseNum === 7 || houseNum === 10 ? 3 : 2
        );
        const startY = pos.planetY - ((lines.length - 1) * 14) / 2;

        return (
          <g key={houseNum}>
            {/* Rashi Number */}
            <text
              x={pos.signX}
              y={pos.signY}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill={houseNum === 1 ? "#c25114" : "#9c6b4e"}
            >
              {signNumber}
            </text>

            {/* Lagna Label in House 1 */}
            {houseNum === 1 ? (
              <text
                x={200}
                y={34}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                letterSpacing="0.08em"
                fill="#c25114"
              >
                LAGNA
              </text>
            ) : null}

            {/* Planets */}
            {lines.map((line, lineIdx) => (
              <text
                key={lineIdx}
                x={pos.planetX}
                y={startY + lineIdx * 15}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill="#4a1c12"
              >
                {line}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

function SouthIndianChartSvg({ divisional }: { divisional: DivisionalChart }) {
  const bySignIndex = React.useMemo(() => {
    const map = new Map<number, DivisionalHouse>();
    for (const h of divisional.houses) {
      map.set(h.signIndex, h);
    }
    return map;
  }, [divisional.houses]);

  const origin = 10;
  const cell = 95;

  return (
    <svg
      viewBox="0 0 400 400"
      role="img"
      aria-label={`${divisional.title} (${divisional.code}) South Indian Square Chart`}
      className="mx-auto aspect-square w-full max-w-[380px] select-none"
    >
      {/* Outer Frame */}
      <rect
        x={origin}
        y={origin}
        width={cell * 4}
        height={cell * 4}
        rx="8"
        fill="#fffdf9"
        stroke="#c25114"
        strokeWidth="2.2"
      />

      {/* 12 Perimeter Zodiac Sign Cells */}
      {Object.entries(SOUTH_SIGN_CELL).map(([signStr, { col, row }]) => {
        const signIndex = Number(signStr);
        const x = origin + col * cell;
        const y = origin + row * cell;
        const house = bySignIndex.get(signIndex);
        const isAsc = signIndex === divisional.ascendantSignIndex;
        const lines = chunkPlanets(house?.planets ?? [], 2);
        const startY = y + 52 - ((lines.length - 1) * 14) / 2;

        return (
          <g key={signIndex}>
            <rect
              x={x}
              y={y}
              width={cell}
              height={cell}
              fill={isAsc ? "#fef2e2" : "#fffdf9"}
              stroke="#c98a1c"
              strokeWidth="1.3"
            />
            {/* Traditional diagonal corner lines for Lagna */}
            {isAsc ? (
              <>
                <line x1={x} y1={y + 20} x2={x + 20} y2={y} stroke="#c25114" strokeWidth="1.5" />
                <line x1={x} y1={y + 26} x2={x + 26} y2={y} stroke="#c25114" strokeWidth="1" />
              </>
            ) : null}

            {/* Sign Abbreviation */}
            <text
              x={x + cell - 8}
              y={y + 16}
              textAnchor="end"
              fontSize="10"
              fontWeight="600"
              fill={isAsc ? "#c25114" : "#9c6b4e"}
            >
              {SIGN_ABBR[signIndex]}
            </text>

            {/* Lagna Marker */}
            {isAsc ? (
              <text x={x + 8} y={y + cell - 8} fontSize="9.5" fontWeight="700" fill="#c25114">
                ASC
              </text>
            ) : null}

            {/* Planets */}
            {lines.map((line, lineIdx) => (
              <text
                key={lineIdx}
                x={x + cell / 2}
                y={startY + lineIdx * 15}
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill="#4a1c12"
              >
                {line}
              </text>
            ))}
          </g>
        );
      })}

      {/* Center 2×2 Sacred Title Panel */}
      <rect
        x={origin + cell}
        y={origin + cell}
        width={cell * 2}
        height={cell * 2}
        fill="#fdf8f0"
        stroke="#c25114"
        strokeWidth="1.6"
      />
      <text
        x="200"
        y="178"
        textAnchor="middle"
        fontSize="12"
        fontWeight="700"
        letterSpacing="0.12em"
        fill="#c25114"
      >
        {divisional.code}
      </text>
      <text x="200" y="204" textAnchor="middle" fontSize="18" fontWeight="700" fill="#4a1c12">
        {divisional.title}
      </text>
      <text x="200" y="228" textAnchor="middle" fontSize="11" fill="#6f4a3d">
        Lagna: {divisional.ascendantSign}
      </text>
    </svg>
  );
}

export function DivisionalChartViewer({
  chart,
  initialStyle,
  className,
}: DivisionalChartViewerProps) {
  const [activeTab, setActiveTab] = React.useState<ViewerTabId>("d1");
  const [style, setStyle] = React.useState<ChartStyle>(initialStyle ?? chart.chartStyle);

  React.useEffect(() => {
    if (!initialStyle) {
      setStyle(chart.chartStyle);
    }
  }, [chart.chartStyle, initialStyle]);

  const activeDivisional: DivisionalChart | null =
    activeTab === "d1"
      ? chart.divisionalCharts.d1
      : activeTab === "d9"
        ? chart.divisionalCharts.d9
        : activeTab === "d10"
          ? chart.divisionalCharts.d10
          : null;

  return (
    <Card className={cn("overflow-hidden p-0", className)}>
      {/* Top Vedic Summary Bar */}
      <div className="border-b border-sand-border bg-sand/40 px-6 py-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={chart.mode === "production" ? "trust" : "saffron"}>
                <Sparkles className="h-3 w-3" />
                {chart.mode === "production" ? "Live Engine" : "Sandbox Engine"}
              </Badge>
              <Badge variant="neutral">{chart.ayanamsa}</Badge>
            </div>
            <h3 className="font-serif text-xl font-bold text-ink">
              Vedic Janam Kundli &amp; Divisional Charts
            </h3>
          </div>

          {/* North / South Indian SVG Chart Style Toggle */}
          <div
            role="group"
            aria-label="Chart visual layout"
            className="inline-flex rounded-lg border border-sand-border bg-surface p-1 shadow-xs"
          >
            <button
              type="button"
              onClick={() => setStyle("NORTH_INDIAN")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                style === "NORTH_INDIAN" ? "bg-saffron text-white" : "text-ink-muted hover:text-ink"
              )}
            >
              North Indian
            </button>
            <button
              type="button"
              onClick={() => setStyle("SOUTH_INDIAN")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                style === "SOUTH_INDIAN" ? "bg-saffron text-white" : "text-ink-muted hover:text-ink"
              )}
            >
              South Indian
            </button>
          </div>
        </div>

        {/* Ascendant, Moon Sign, Nakshatra Badges */}
        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-sand-border bg-surface px-3.5 py-2.5">
            <Compass className="h-4 w-4 shrink-0 text-saffron" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Ascendant (Lagna)
              </p>
              <p className="truncate text-sm font-bold text-ink">{chart.ascendant}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl border border-sand-border bg-surface px-3.5 py-2.5">
            <Moon className="h-4 w-4 shrink-0 text-gold" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Moon Sign (Rashi)
              </p>
              <p className="truncate text-sm font-bold text-ink">{chart.moonSign}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl border border-sand-border bg-surface px-3.5 py-2.5">
            <Star className="h-4 w-4 shrink-0 text-teal-trust" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Janma Nakshatra
              </p>
              <p className="truncate text-sm font-bold text-ink">{chart.nakshatra}</p>
            </div>
          </div>
        </div>

        {/* Interactive Tabs */}
        <div
          role="tablist"
          aria-label="Kundli chart sections"
          className="mt-5 flex gap-1.5 overflow-x-auto pb-0.5"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                  isActive
                    ? "bg-ink text-white shadow-xs"
                    : "bg-surface/80 text-ink-muted hover:bg-surface hover:text-ink border border-sand-border"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab Content */}
      <div className="p-6">
        {activeDivisional ? (
          <div className="grid items-start gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-serif text-lg font-bold text-ink">
                    {activeDivisional.title}{" "}
                    <span className="text-saffron">({activeDivisional.code})</span>
                  </h4>
                  <p className="text-xs text-ink-muted">{activeDivisional.subtitle}</p>
                </div>
                <Badge variant="saffron">Lagna: {activeDivisional.ascendantSign}</Badge>
              </div>

              <div className="rounded-2xl border border-sand-border bg-canvas/70 p-4">
                {style === "NORTH_INDIAN" ? (
                  <NorthIndianChartSvg divisional={activeDivisional} />
                ) : (
                  <SouthIndianChartSvg divisional={activeDivisional} />
                )}
              </div>
            </div>

            {/* Right Sidebar: House Breakdown & Highlights */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-xl border border-sand-border bg-sand/30 p-4">
                <h5 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  House Placements ({activeDivisional.code})
                </h5>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  {activeDivisional.houses.map((house) => (
                    <div
                      key={house.houseNumber}
                      className="rounded-lg border border-sand-border/80 bg-surface px-2.5 py-2"
                    >
                      <div className="flex items-center justify-between text-[11px] text-ink-muted">
                        <span className="font-semibold text-ink">H{house.houseNumber}</span>
                        <span>{house.signName}</span>
                      </div>
                      <p className="mt-1 font-semibold text-saffron">
                        {house.planets.length > 0 ? house.planets.join(", ") : "—"}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {chart.summaryHighlights.length > 0 ? (
                <div className="rounded-xl border border-saffron/20 bg-saffron-soft/60 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-saffron">
                    <Sun className="h-3.5 w-3.5" />
                    <span>Key Jyotish Highlights</span>
                  </div>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-ink">
                    {chart.summaryHighlights.map((highlight, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-saffron" />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {activeTab === "planets" ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-sand-border text-xs uppercase tracking-wider text-ink-muted">
                  <th className="py-2.5 pr-4 font-semibold">Graha (Planet)</th>
                  <th className="py-2.5 pr-4 font-semibold">Rashi (Sign)</th>
                  <th className="py-2.5 pr-4 font-semibold">Degree</th>
                  <th className="py-2.5 pr-4 font-semibold">House</th>
                  <th className="py-2.5 pr-4 font-semibold">Nakshatra</th>
                  <th className="py-2.5 font-semibold">Pada</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-border/70">
                {chart.planets.map((planet) => (
                  <tr key={planet.code} className="hover:bg-sand/25">
                    <td className="py-3 pr-4 font-semibold text-ink">
                      <div className="flex items-center gap-2">
                        <span>{planet.name}</span>
                        <span className="rounded bg-sand px-1.5 py-0.5 font-mono text-[11px] font-bold text-ink-muted">
                          {planet.code}
                        </span>
                        {planet.retrograde ? (
                          <Badge variant="saffron" className="px-1.5 py-0 text-[10px]">
                            Retro (R)
                          </Badge>
                        ) : null}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-ink">{planet.sign}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-ink-muted">
                      {formatDegree(planet.degree)}
                    </td>
                    <td className="py-3 pr-4 text-ink">House {planet.house}</td>
                    <td className="py-3 pr-4 text-ink">{planet.nakshatra}</td>
                    <td className="py-3 text-ink-muted">Pada {planet.pada}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {activeTab === "dasha" ? (
          <div className="space-y-3">
            <p className="text-xs text-ink-muted">
              120-year Vimshottari Mahadasha sequence computed from Moon&apos;s exact Janma
              Nakshatra degree.
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {chart.vimshottariDasha.map((period, idx) => (
                <div
                  key={`${period.mahadashaLord}-${idx}`}
                  className={cn(
                    "rounded-xl border p-4 transition-colors",
                    period.isCurrent
                      ? "border-saffron bg-saffron-soft/80 ring-1 ring-saffron/25"
                      : "border-sand-border bg-surface"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-serif text-base font-bold text-ink">
                      {period.mahadashaLord} Mahadasha
                    </h4>
                    {period.isCurrent ? (
                      <Badge variant="saffron">Active Now</Badge>
                    ) : (
                      <Badge variant="neutral">{period.durationYears} yrs</Badge>
                    )}
                  </div>
                  <p className="mt-2 font-mono text-xs text-ink-muted">
                    {period.startDate} → {period.endDate}
                  </p>
                  {period.isCurrent ? (
                    <p className="mt-1 text-[11px] font-semibold text-saffron">
                      Duration: {period.durationYears} years
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
