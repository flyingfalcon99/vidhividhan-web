import { and, count, desc, eq, or } from "drizzle-orm";
import { getDb } from "@/db";
import {
  astrologicalProfile,
  familyMember,
  lifeEventReminder,
  spiritualProfile,
  userAddress,
  type LifeEventType,
} from "@/db/schema/account";
import { digitalEntitlement, ritualBooking } from "@/db/schema/booking";
import { order, orderItem } from "@/db/schema/commerce";
import { billingProfile } from "@/db/schema/invoicing";
import type { AccountOverviewDto, LifeEventReminderDto } from "./account.types";

export interface CuratedVedicFestival {
  id: string;
  title: string;
  /** Recurring MM-DD anchor date used to compute next upcoming occurrence */
  mmdd: string;
  description: string;
  pujaHref: string;
}

export const CURATED_VEDIC_FESTIVALS: readonly CuratedVedicFestival[] = [
  {
    id: "fest-mahashivratri",
    title: "Mahashivratri",
    mmdd: "02-15",
    description: "Sacred night of Lord Shiva — Rudrabhishek & Maha Mrityunjaya Sankalp.",
    pujaHref: "/pujas?q=shiva",
  },
  {
    id: "fest-navratri",
    title: "Navratri",
    mmdd: "03-30",
    description: "Nine auspicious nights honoring Maa Durga, Lakshmi & Saraswati.",
    pujaHref: "/pujas?q=durga",
  },
  {
    id: "fest-akshaya-tritiya",
    title: "Akshaya Tritiya",
    mmdd: "04-19",
    description: "Imperishable Muhurat for prosperity, Kanakadhara & Lakshmi blessings.",
    pujaHref: "/pujas?q=lakshmi",
  },
  {
    id: "fest-shravan-somvar",
    title: "Shravan Somvar",
    mmdd: "07-27",
    description: "Auspicious Shravan Mondays dedicated to Shiva Abhishekam & family peace.",
    pujaHref: "/pujas?q=rudrabhishek",
  },
  {
    id: "fest-diwali-mahalakshmi",
    title: "Diwali Mahalakshmi Puja",
    mmdd: "11-08",
    description: "Shree Mahalakshmi Dhanvarsha Anushthan in Devbhoomi, Uttarakhand.",
    pujaHref: "/pujas/diwali-special-shree-mahalakshmi-dhanvarsha-anushthan",
  },
] as const;

const MONTH_SHORT_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Computes the next upcoming UTC date for an `MM-DD` annual calendar date on or after `now`.
 */
export function computeNextOccurrenceDate(
  mmdd: string | null | undefined,
  now = new Date()
): Date | null {
  if (!mmdd) return null;
  const match = /^(\d{2})-(\d{2})$/.exec(mmdd.trim());
  if (!match) return null;

  const month = Number(match[1]);
  const day = Number(match[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const thisYearCandidate = new Date(Date.UTC(now.getUTCFullYear(), month - 1, day));

  // Guard against impossible dates like 02-30 rolling into March
  if (thisYearCandidate.getUTCMonth() !== month - 1 || thisYearCandidate.getUTCDate() !== day) {
    // Allow 02-29 in non-leap years to fall cleanly to 02-28
    if (month === 2 && day === 29) {
      const feb28 = new Date(Date.UTC(now.getUTCFullYear(), 1, 28));
      if (feb28.getTime() >= todayUtc) return feb28;
      return new Date(Date.UTC(now.getUTCFullYear() + 1, 1, 28));
    }
    return null;
  }

  if (thisYearCandidate.getTime() >= todayUtc) {
    return thisYearCandidate;
  }

  return new Date(Date.UTC(now.getUTCFullYear() + 1, month - 1, day));
}

/**
 * Formats a UTC Date as a readable devotional calendar label (e.g., "15 Feb 2027").
 */
export function formatOccasionDateLabel(date: Date): string {
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = MONTH_SHORT_NAMES[date.getUTCMonth()] ?? "Jan";
  const year = date.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

function getLifeEventMeta(eventType: LifeEventType): { description: string; pujaHref: string } {
  switch (eventType) {
    case "BIRTHDAY":
      return {
        description: "Personal Janamdin — auspicious Ayushya Homam or Sankalp blessing.",
        pujaHref: "/pujas?goal=health",
      };
    case "ANNIVERSARY":
      return {
        description: "Sacred Vivah Varshgaanth — harmony & prosperity Sankalp for family.",
        pujaHref: "/pujas?goal=marriage",
      };
    case "SHRADDHA_TITHI":
      return {
        description: "Ancestral Shraddha Tithi — Pitru Tarpan & Shanti ritual remembrance.",
        pujaHref: "/pujas?goal=dosh-nivaran",
      };
    case "FESTIVAL":
      return {
        description: "Personal festival observance saved in your spiritual calendar.",
        pujaHref: "/pujas",
      };
    case "CUSTOM":
    default:
      return {
        description: "Personal spiritual milestone saved in your Vidhividhan reminders.",
        pujaHref: "/pujas",
      };
  }
}

export type UpcomingOccasionItem = AccountOverviewDto["upcomingOccasions"][number];

interface SortableOccasion {
  item: UpcomingOccasionItem;
  sortKeyMs: number;
  priority: number;
}

/**
 * Pure combiner that merges active personal life-event reminders with curated upcoming
 * Vedic festivals, sorted chronologically from `now`.
 */
export function buildUpcomingOccasions(
  activeReminders: Array<
    Pick<
      LifeEventReminderDto,
      "id" | "eventType" | "title" | "gregorianDate" | "lunarTithi" | "active"
    >
  >,
  now = new Date(),
  limit = 6
): UpcomingOccasionItem[] {
  const todayUtcMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const candidates: SortableOccasion[] = [];

  for (const reminder of activeReminders) {
    if (!reminder.active) continue;
    const nextDate = computeNextOccurrenceDate(reminder.gregorianDate, now);
    const meta = getLifeEventMeta(reminder.eventType);

    let dateLabel: string;
    let sortKeyMs: number;

    if (nextDate) {
      const formatted = formatOccasionDateLabel(nextDate);
      dateLabel = reminder.lunarTithi ? `${formatted} · ${reminder.lunarTithi}` : formatted;
      sortKeyMs = nextDate.getTime();
    } else if (reminder.lunarTithi) {
      dateLabel = reminder.lunarTithi;
      // Place tithi-only reminders near the front (14 days out) so devotees never miss them
      sortKeyMs = todayUtcMs + 14 * 86_400_000;
    } else {
      dateLabel = "Saved Reminder";
      sortKeyMs = todayUtcMs + 30 * 86_400_000;
    }

    candidates.push({
      item: {
        id: `rem-${reminder.id}`,
        title: reminder.title,
        dateLabel,
        description: meta.description,
        pujaHref: meta.pujaHref,
        source: "LIFE_EVENT",
      },
      sortKeyMs,
      priority: 0,
    });
  }

  for (const fest of CURATED_VEDIC_FESTIVALS) {
    const nextDate = computeNextOccurrenceDate(fest.mmdd, now);
    if (!nextDate) continue;
    candidates.push({
      item: {
        id: fest.id,
        title: fest.title,
        dateLabel: formatOccasionDateLabel(nextDate),
        description: fest.description,
        pujaHref: fest.pujaHref,
        source: "FESTIVAL",
      },
      sortKeyMs: nextDate.getTime(),
      priority: 1,
    });
  }

  candidates.sort((a, b) => {
    if (a.sortKeyMs !== b.sortKeyMs) return a.sortKeyMs - b.sortKeyMs;
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.item.title.localeCompare(b.item.title);
  });

  return candidates.slice(0, Math.max(1, limit)).map((c) => c.item);
}

/**
 * Queries real counts, profile completion flags, recent activity feed, and upcoming
 * spiritual occasions for the authenticated user's My Vidhividhan dashboard.
 */
export async function getAccountOverview(userId: string): Promise<AccountOverviewDto> {
  const db = getDb();

  const [
    bookingCountRows,
    reportCountRows,
    orderCountRows,
    familyCountRows,
    addressCountRows,
    billingCountRows,
    spiritualRows,
    astroRows,
    activeReminders,
    recentBookings,
    recentReports,
    recentOrders,
  ] = await Promise.all([
    db
      .select({ value: count() })
      .from(ritualBooking)
      .innerJoin(order, eq(ritualBooking.orderId, order.id))
      .where(or(eq(ritualBooking.userId, userId), eq(order.userId, userId))),
    db
      .select({ value: count() })
      .from(digitalEntitlement)
      .where(eq(digitalEntitlement.userId, userId)),
    db.select({ value: count() }).from(order).where(eq(order.userId, userId)),
    db.select({ value: count() }).from(familyMember).where(eq(familyMember.userId, userId)),
    db.select({ value: count() }).from(userAddress).where(eq(userAddress.userId, userId)),
    db.select({ value: count() }).from(billingProfile).where(eq(billingProfile.userId, userId)),
    db
      .select({
        id: spiritualProfile.id,
        gotra: spiritualProfile.gotra,
        kuldevta: spiritualProfile.kuldevta,
        ishtaDevta: spiritualProfile.ishtaDevta,
        consentRecordedAt: spiritualProfile.consentRecordedAt,
      })
      .from(spiritualProfile)
      .where(eq(spiritualProfile.userId, userId))
      .limit(1),
    db
      .select({
        id: astrologicalProfile.id,
        dob: astrologicalProfile.dob,
        pob: astrologicalProfile.pob,
        consentRecordedAt: astrologicalProfile.consentRecordedAt,
      })
      .from(astrologicalProfile)
      .where(eq(astrologicalProfile.userId, userId))
      .limit(1),
    db
      .select()
      .from(lifeEventReminder)
      .where(and(eq(lifeEventReminder.userId, userId), eq(lifeEventReminder.active, true)))
      .orderBy(desc(lifeEventReminder.createdAt)),
    db
      .select({
        id: ritualBooking.id,
        bookingCode: ritualBooking.bookingCode,
        status: ritualBooking.status,
        scheduledAt: ritualBooking.scheduledAt,
        createdAt: ritualBooking.createdAt,
        itemTitle: orderItem.title,
      })
      .from(ritualBooking)
      .innerJoin(order, eq(ritualBooking.orderId, order.id))
      .innerJoin(orderItem, eq(ritualBooking.orderItemId, orderItem.id))
      .where(or(eq(ritualBooking.userId, userId), eq(order.userId, userId)))
      .orderBy(desc(ritualBooking.createdAt))
      .limit(5),
    db
      .select({
        id: digitalEntitlement.id,
        entitlementCode: digitalEntitlement.entitlementCode,
        status: digitalEntitlement.status,
        createdAt: digitalEntitlement.createdAt,
        reportTitle: orderItem.title,
      })
      .from(digitalEntitlement)
      .innerJoin(orderItem, eq(digitalEntitlement.orderItemId, orderItem.id))
      .where(eq(digitalEntitlement.userId, userId))
      .orderBy(desc(digitalEntitlement.createdAt))
      .limit(5),
    db
      .select({
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        createdAt: order.createdAt,
      })
      .from(order)
      .where(eq(order.userId, userId))
      .orderBy(desc(order.createdAt))
      .limit(5),
  ]);

  const myPoojasCount = Number(bookingCountRows[0]?.value ?? 0);
  const astrologyReportsCount = Number(reportCountRows[0]?.value ?? 0);
  const ordersCount = Number(orderCountRows[0]?.value ?? 0);
  const familyProfilesCount = Number(familyCountRows[0]?.value ?? 0);
  const addressCount = Number(addressCountRows[0]?.value ?? 0);
  const billingProfileCount = Number(billingCountRows[0]?.value ?? 0);

  const spiritualRow = spiritualRows[0];
  const astroRow = astroRows[0];

  const spiritualConfigured = Boolean(
    spiritualRow &&
    (spiritualRow.consentRecordedAt ||
      spiritualRow.gotra ||
      spiritualRow.kuldevta ||
      spiritualRow.ishtaDevta)
  );
  const astrologicalConfigured = Boolean(
    astroRow && (astroRow.consentRecordedAt || astroRow.dob || astroRow.pob)
  );

  const activityItems: AccountOverviewDto["recentActivity"] = [
    ...recentBookings.map((b) => ({
      id: `bk-${b.id}`,
      kind: "BOOKING" as const,
      title: b.itemTitle,
      subtitle: `Booking ${b.bookingCode}`,
      status: b.status,
      href: `/bookings/${b.bookingCode}`,
      timestamp: (b.scheduledAt ?? b.createdAt).toISOString(),
    })),
    ...recentReports.map((r) => ({
      id: `rpt-${r.id}`,
      kind: "REPORT" as const,
      title: r.reportTitle,
      subtitle: `Report ${r.entitlementCode}`,
      status: r.status,
      href: "/account/reports",
      timestamp: r.createdAt.toISOString(),
    })),
    ...recentOrders.map((o) => ({
      id: `ord-${o.id}`,
      kind: "ORDER" as const,
      title: `Order #${o.orderNumber}`,
      subtitle: "Receipt & GST Invoice",
      status: o.status,
      href: `/booking/${o.id}`,
      timestamp: o.createdAt.toISOString(),
    })),
  ];

  activityItems.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const upcomingOccasions = buildUpcomingOccasions(
    activeReminders.map((r) => ({
      id: r.id,
      eventType: r.eventType,
      title: r.title,
      gregorianDate: r.gregorianDate,
      lunarTithi: r.lunarTithi,
      active: r.active,
    })),
    new Date(),
    6
  );

  return {
    kpis: {
      myPoojasCount,
      astrologyReportsCount,
      ordersCount,
      familyProfilesCount,
    },
    profileCompletion: {
      spiritualConfigured,
      astrologicalConfigured,
      familyCount: familyProfilesCount,
      addressCount,
      billingProfileCount,
    },
    recentActivity: activityItems.slice(0, 6),
    upcomingOccasions,
    activeRemindersCount: activeReminders.length,
  };
}
