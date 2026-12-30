import * as React from "react";
import { Document, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { BirthDetailsSnapshot } from "@/db/schema/booking";
import type { AstrologyChartResult, DivisionalChart } from "./astrology.types";

export interface AstrologyReportPdfParams {
  entitlementCode: string;
  reportTitle: string;
  devoteeName: string;
  birthInput: BirthDetailsSnapshot;
  chart: AstrologyChartResult;
}

const COLORS = {
  maroon: "#4A1C12",
  saffron: "#C25114",
  saffronSoft: "#FFF3E8",
  cream: "#FDF8F0",
  paper: "#FFFDF9",
  gold: "#F5C27B",
  border: "#E8D8C3",
  ink: "#261611",
  muted: "#6F4A3D",
  white: "#FFFFFF",
};

const styles = StyleSheet.create({
  page: {
    backgroundColor: COLORS.paper,
    paddingTop: 28,
    paddingBottom: 56,
    paddingHorizontal: 32,
    fontFamily: "Helvetica",
    fontSize: 9.5,
    color: COLORS.ink,
  },
  coverHeader: {
    backgroundColor: COLORS.maroon,
    borderRadius: 8,
    paddingVertical: 18,
    paddingHorizontal: 20,
    marginBottom: 14,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.saffron,
  },
  brandRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  brandName: {
    fontFamily: "Times-Bold",
    fontSize: 11,
    letterSpacing: 2,
    color: COLORS.gold,
  },
  entitlementBadge: {
    backgroundColor: COLORS.saffron,
    color: COLORS.white,
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  reportTitle: {
    fontFamily: "Times-Bold",
    fontSize: 20,
    color: COLORS.white,
    marginBottom: 4,
  },
  reportSubtitle: {
    fontFamily: "Times-Italic",
    fontSize: 10.5,
    color: COLORS.gold,
  },
  summaryBox: {
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 3.5,
    borderLeftColor: COLORS.saffron,
    borderRadius: 6,
    padding: 12,
    marginBottom: 12,
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  summaryCell: {
    width: "48%",
    marginBottom: 6,
  },
  summaryCellThird: {
    width: "32%",
    marginBottom: 2,
  },
  label: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: COLORS.muted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  value: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: COLORS.ink,
  },
  valueRegular: {
    fontSize: 9.5,
    fontFamily: "Helvetica",
    color: COLORS.ink,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 4,
  },
  sectionAccentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.saffron,
    marginRight: 6,
  },
  sectionTitle: {
    fontFamily: "Times-Bold",
    fontSize: 13,
    color: COLORS.maroon,
  },
  sectionMeta: {
    fontSize: 8,
    color: COLORS.muted,
    marginLeft: "auto",
  },
  table: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 10,
  },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: COLORS.maroon,
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  tableHeaderCell: {
    color: COLORS.white,
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 5,
    paddingHorizontal: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  tableRowAlt: {
    backgroundColor: COLORS.cream,
  },
  tableRowHighlight: {
    backgroundColor: COLORS.saffronSoft,
    borderTopColor: COLORS.saffron,
  },
  tableCell: {
    fontSize: 8.5,
    color: COLORS.ink,
  },
  tableCellBold: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: COLORS.maroon,
  },
  badgeCurrent: {
    color: COLORS.saffron,
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
  },
  divisionalCard: {
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    overflow: "hidden",
  },
  divisionalCardHeader: {
    backgroundColor: COLORS.cream,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingVertical: 6,
    paddingHorizontal: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  divisionalCardTitle: {
    fontFamily: "Times-Bold",
    fontSize: 10.5,
    color: COLORS.maroon,
  },
  divisionalCardSub: {
    fontSize: 8,
    color: COLORS.muted,
  },
  divisionalGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 6,
    backgroundColor: COLORS.white,
  },
  houseBox: {
    width: "25%",
    padding: 4,
  },
  houseInner: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 4,
    padding: 5,
    minHeight: 42,
    backgroundColor: COLORS.paper,
  },
  houseHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  houseNumber: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: COLORS.saffron,
  },
  houseSign: {
    fontSize: 7,
    color: COLORS.muted,
  },
  housePlanets: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: COLORS.ink,
    marginTop: 2,
  },
  highlightItem: {
    flexDirection: "row",
    marginBottom: 5,
    paddingRight: 8,
  },
  highlightBullet: {
    width: 12,
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: COLORS.saffron,
  },
  highlightText: {
    flex: 1,
    fontSize: 9.2,
    lineHeight: 1.45,
    color: COLORS.ink,
  },
  footer: {
    position: "absolute",
    bottom: 16,
    left: 32,
    right: 32,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerBrand: {
    fontFamily: "Times-Bold",
    fontSize: 8.5,
    color: COLORS.maroon,
  },
  footerTagline: {
    fontFamily: "Times-Italic",
    fontSize: 8,
    color: COLORS.saffron,
  },
  footerMeta: {
    fontSize: 7.5,
    color: COLORS.muted,
  },
});

function formatChartStyleLabel(style: AstrologyChartResult["chartStyle"]): string {
  return style === "SOUTH_INDIAN" ? "South Indian" : "North Indian";
}

function DivisionalChartSection({ chart }: { chart: DivisionalChart }) {
  return (
    <View style={styles.divisionalCard} wrap={false}>
      <View style={styles.divisionalCardHeader}>
        <View>
          <Text style={styles.divisionalCardTitle}>
            {chart.title} ({chart.code})
          </Text>
          <Text style={styles.divisionalCardSub}>{chart.subtitle}</Text>
        </View>
        <Text style={styles.divisionalCardSub}>Lagna: {chart.ascendantSign}</Text>
      </View>
      <View style={styles.divisionalGrid}>
        {chart.houses.map((house) => (
          <View key={`${chart.code}-h-${house.houseNumber}`} style={styles.houseBox}>
            <View style={styles.houseInner}>
              <View style={styles.houseHeader}>
                <Text style={styles.houseNumber}>H{house.houseNumber}</Text>
                <Text style={styles.houseSign}>
                  {house.signName.split(" ")[0] ?? house.signName}
                </Text>
              </View>
              <Text style={styles.housePlanets}>
                {house.planets.length > 0 ? house.planets.join(", ") : "—"}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

export function AstrologyReportPdfDocument({
  entitlementCode,
  reportTitle,
  devoteeName,
  birthInput,
  chart,
}: AstrologyReportPdfParams) {
  const chartStyleLabel = formatChartStyleLabel(chart.chartStyle);
  const generatedLabel = chart.generatedAt.slice(0, 10);

  return (
    <Document
      title={`${reportTitle} — ${entitlementCode}`}
      author="Evexta Innovations Pvt. Ltd. (Vidhividhan)"
      subject="Vedic Astrology Commercial Report"
      creator="Vidhividhan Vedic Astrology Engine"
    >
      {/* Page 1: Cover Header, Birth Details, Planetary Positions & Summary Highlights */}
      <Page size="A4" style={styles.page}>
        <View style={styles.coverHeader}>
          <View style={styles.brandRow}>
            <Text style={styles.brandName}>VIDHIVIDHAN · JYOTISH SHASTRA</Text>
            <Text style={styles.entitlementBadge}>{entitlementCode}</Text>
          </View>
          <Text style={styles.reportTitle}>{reportTitle}</Text>
          <Text style={styles.reportSubtitle}>
            Prepared exclusively for {devoteeName} · {chartStyleLabel} Chart Style ·{" "}
            {chart.ayanamsa}
          </Text>
        </View>

        {/* Birth Details Box */}
        <View style={styles.summaryBox}>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryCell}>
              <Text style={styles.label}>Devotee Name</Text>
              <Text style={styles.value}>{devoteeName}</Text>
            </View>
            <View style={styles.summaryCell}>
              <Text style={styles.label}>Chart Style</Text>
              <Text style={styles.value}>{chartStyleLabel}</Text>
            </View>
            <View style={styles.summaryCell}>
              <Text style={styles.label}>Date &amp; Time of Birth</Text>
              <Text style={styles.valueRegular}>
                {birthInput.dob} at {birthInput.tob} ({birthInput.timezone})
              </Text>
            </View>
            <View style={styles.summaryCell}>
              <Text style={styles.label}>Place of Birth</Text>
              <Text style={styles.valueRegular}>{birthInput.pob}</Text>
            </View>
          </View>
        </View>

        {/* Core Panchanga / Kundli Pillars */}
        <View style={styles.summaryBox}>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryCellThird}>
              <Text style={styles.label}>Ascendant (Lagna)</Text>
              <Text style={styles.value}>{chart.ascendant}</Text>
            </View>
            <View style={styles.summaryCellThird}>
              <Text style={styles.label}>Moon Sign (Rashi)</Text>
              <Text style={styles.value}>{chart.moonSign}</Text>
            </View>
            <View style={styles.summaryCellThird}>
              <Text style={styles.label}>Janma Nakshatra</Text>
              <Text style={styles.value}>{chart.nakshatra}</Text>
            </View>
          </View>
        </View>

        {/* Planetary Positions Table */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionAccentDot} />
          <Text style={styles.sectionTitle}>Navagraha Planetary Positions</Text>
          <Text style={styles.sectionMeta}>Sidereal Longitude · {chart.ayanamsa}</Text>
        </View>
        <View style={styles.table}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.tableHeaderCell, { width: "22%" }]}>Planet</Text>
            <Text style={[styles.tableHeaderCell, { width: "24%" }]}>Rashi (Sign)</Text>
            <Text style={[styles.tableHeaderCell, { width: "12%" }]}>Degree</Text>
            <Text style={[styles.tableHeaderCell, { width: "10%" }]}>House</Text>
            <Text style={[styles.tableHeaderCell, { width: "22%" }]}>Nakshatra / Pada</Text>
            <Text style={[styles.tableHeaderCell, { width: "10%" }]}>Motion</Text>
          </View>
          {chart.planets.map((planet, index) => (
            <View
              key={planet.code}
              style={[styles.tableRow, index % 2 === 1 ? styles.tableRowAlt : {}]}
            >
              <Text style={[styles.tableCellBold, { width: "22%" }]}>{planet.name}</Text>
              <Text style={[styles.tableCell, { width: "24%" }]}>{planet.sign}</Text>
              <Text style={[styles.tableCell, { width: "12%" }]}>{planet.degree.toFixed(2)}°</Text>
              <Text style={[styles.tableCell, { width: "10%" }]}>House {planet.house}</Text>
              <Text style={[styles.tableCell, { width: "22%" }]}>
                {planet.nakshatra} (P{planet.pada})
              </Text>
              <Text style={[styles.tableCell, { width: "10%" }]}>
                {planet.retrograde ? "Retro (R)" : "Direct"}
              </Text>
            </View>
          ))}
        </View>

        {/* Vedic Summary Highlights */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionAccentDot} />
          <Text style={styles.sectionTitle}>Vedic Summary Highlights</Text>
        </View>
        <View style={styles.summaryBox}>
          {chart.summaryHighlights.map((highlight, idx) => (
            <View key={`highlight-${idx}`} style={styles.highlightItem}>
              <Text style={styles.highlightBullet}>•</Text>
              <Text style={styles.highlightText}>{highlight}</Text>
            </View>
          ))}
        </View>

        {/* Fixed Footer */}
        <View style={styles.footer} fixed>
          <View>
            <Text style={styles.footerBrand}>Evexta Innovations Pvt. Ltd. · Vidhividhan</Text>
            <Text style={styles.footerTagline}>Your Faith. Our Responsibility.</Text>
          </View>
          <Text style={styles.footerMeta}>
            Ref: {entitlementCode} · Generated {generatedLabel}
          </Text>
        </View>
      </Page>

      {/* Page 2: Divisional Charts (D1, D9, D10) & Vimshottari Mahadasha Timeline */}
      <Page size="A4" style={styles.page}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionAccentDot} />
          <Text style={styles.sectionTitle}>Divisional Charts (Varga Kundli)</Text>
          <Text style={styles.sectionMeta}>{chartStyleLabel} Style · D1 / D9 / D10</Text>
        </View>

        <DivisionalChartSection chart={chart.divisionalCharts.d1} />
        <DivisionalChartSection chart={chart.divisionalCharts.d9} />
        <DivisionalChartSection chart={chart.divisionalCharts.d10} />

        {/* Vimshottari Mahadasha Timeline */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionAccentDot} />
          <Text style={styles.sectionTitle}>Vimshottari Mahadasha Timeline</Text>
          <Text style={styles.sectionMeta}>120-Year Planetary Cycle</Text>
        </View>

        <View style={styles.table} wrap={false}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.tableHeaderCell, { width: "28%" }]}>Mahadasha Lord</Text>
            <Text style={[styles.tableHeaderCell, { width: "22%" }]}>Start Date</Text>
            <Text style={[styles.tableHeaderCell, { width: "22%" }]}>End Date</Text>
            <Text style={[styles.tableHeaderCell, { width: "14%" }]}>Duration</Text>
            <Text style={[styles.tableHeaderCell, { width: "14%" }]}>Status</Text>
          </View>
          {chart.vimshottariDasha.map((period, idx) => (
            <View
              key={`${period.mahadashaLord}-${period.startDate}`}
              style={[
                styles.tableRow,
                period.isCurrent
                  ? styles.tableRowHighlight
                  : idx % 2 === 1
                    ? styles.tableRowAlt
                    : {},
              ]}
            >
              <Text style={[styles.tableCellBold, { width: "28%" }]}>{period.mahadashaLord}</Text>
              <Text style={[styles.tableCell, { width: "22%" }]}>{period.startDate}</Text>
              <Text style={[styles.tableCell, { width: "22%" }]}>{period.endDate}</Text>
              <Text style={[styles.tableCell, { width: "14%" }]}>{period.durationYears} yrs</Text>
              <Text
                style={[
                  period.isCurrent ? styles.badgeCurrent : styles.tableCell,
                  { width: "14%" },
                ]}
              >
                {period.isCurrent ? "ACTIVE" : "Scheduled"}
              </Text>
            </View>
          ))}
        </View>

        {/* Fixed Footer */}
        <View style={styles.footer} fixed>
          <View>
            <Text style={styles.footerBrand}>Evexta Innovations Pvt. Ltd. · Vidhividhan</Text>
            <Text style={styles.footerTagline}>Your Faith. Our Responsibility.</Text>
          </View>
          <Text style={styles.footerMeta}>
            Ref: {entitlementCode} · Generated {generatedLabel}
          </Text>
        </View>
      </Page>
    </Document>
  );
}

/**
 * Renders a branded commercial Vedic Astrology PDF report into a Node Buffer.
 */
export async function renderAstrologyReportPdfBuffer(
  params: AstrologyReportPdfParams
): Promise<Buffer> {
  const buffer = await renderToBuffer(<AstrologyReportPdfDocument {...params} />);
  return Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
}
