import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { getEnv, isRazorpayConfigured } from "@/lib/env";
import { listBillingProfiles } from "@/modules/account/address-billing.service";
import { getServerSession } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your Vidhividhan ritual booking, consultation, or sacred store order.",
};

export default async function CheckoutPage() {
  const session = await getServerSession();
  const env = getEnv();
  const savedBillingProfiles = session ? await listBillingProfiles(session.user.id) : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 border-b border-sand-border pb-6">
        <p className="text-xs font-bold uppercase tracking-widest text-saffron">Secure Checkout</p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-ink">Complete Your Booking</h1>
      </div>

      <CheckoutForm
        initialName={session?.user.name ?? ""}
        initialEmail={session?.user.email ?? ""}
        sellerStateCode={env.SELLER_STATE_CODE}
        isRazorpayLive={isRazorpayConfigured()}
        savedBillingProfiles={savedBillingProfiles}
      />
    </div>
  );
}
