import { getDb, getPool } from "@/db";
import { coupon, type CouponDiscountType } from "@/db/schema/commerce";
import { getEnv } from "@/lib/env";

interface SeedCoupon {
  id: string;
  code: string;
  description: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minSubtotalInrPaise: number;
  maxDiscountInrPaise: number | null;
  maxUses: number | null;
  active: boolean;
}

const SEED_COUPONS: SeedCoupon[] = [
  {
    id: "cpn_shubh10",
    code: "SHUBH10",
    description: "10% off on bookings & sacred essentials (orders ₹1,000+, up to ₹1,500 off)",
    discountType: "PERCENTAGE",
    discountValue: 10,
    minSubtotalInrPaise: 100_000, // ₹1,000
    maxDiscountInrPaise: 150_000, // ₹1,500
    maxUses: null,
    active: true,
  },
  {
    id: "cpn_welcome250",
    code: "WELCOME250",
    description: "Flat ₹250 off your first Vidhividhan offering (orders ₹1,500+)",
    discountType: "FLAT_MINOR",
    discountValue: 25_000, // ₹250
    minSubtotalInrPaise: 150_000, // ₹1,500
    maxDiscountInrPaise: null,
    maxUses: null,
    active: true,
  },
  {
    id: "cpn_festival15",
    code: "FESTIVAL15",
    description: "15% festival blessing discount (orders ₹3,500+, up to ₹2,500 off)",
    discountType: "PERCENTAGE",
    discountValue: 15,
    minSubtotalInrPaise: 350_000, // ₹3,500
    maxDiscountInrPaise: 250_000, // ₹2,500
    maxUses: null,
    active: true,
  },
];

export async function seedCoupons(): Promise<void> {
  if (!getEnv().DATABASE_URL) {
    throw new Error("DATABASE_URL is required to seed coupons.");
  }

  const db = getDb();
  const now = new Date();

  for (const item of SEED_COUPONS) {
    await db
      .insert(coupon)
      .values({
        id: item.id,
        code: item.code,
        description: item.description,
        discountType: item.discountType,
        discountValue: item.discountValue,
        minSubtotalInrPaise: item.minSubtotalInrPaise,
        maxDiscountInrPaise: item.maxDiscountInrPaise,
        maxUses: item.maxUses,
        usedCount: 0,
        startsAt: null,
        expiresAt: null,
        active: item.active,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: coupon.code,
        set: {
          description: item.description,
          discountType: item.discountType,
          discountValue: item.discountValue,
          minSubtotalInrPaise: item.minSubtotalInrPaise,
          maxDiscountInrPaise: item.maxDiscountInrPaise,
          maxUses: item.maxUses,
          active: item.active,
          updatedAt: now,
        },
      });
  }

  console.log(`Coupons seed complete: ${SEED_COUPONS.length} coupons upserted.`);
}

async function main(): Promise<void> {
  try {
    await seedCoupons();
  } finally {
    await getPool().end();
  }
}

main().catch((error) => {
  console.error("Failed to seed coupons:", error);
  process.exitCode = 1;
});
