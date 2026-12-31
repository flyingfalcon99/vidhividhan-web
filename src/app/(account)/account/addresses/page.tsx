import { AddressBillingManager } from "@/components/account/address-billing-manager";
import { listBillingProfiles, listUserAddresses } from "@/modules/account/address-billing.service";
import { requireAuth } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

export default async function AddressBookPage() {
  const session = await requireAuth("/login");
  const [addresses, billingProfiles] = await Promise.all([
    listUserAddresses(session.user.id),
    listBillingProfiles(session.user.id),
  ]);

  return (
    <AddressBillingManager initialAddresses={addresses} initialBillingProfiles={billingProfiles} />
  );
}
