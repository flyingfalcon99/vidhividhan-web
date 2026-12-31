import { JsonLdScript } from "@/components/seo/json-ld-script";
import { Footer } from "@/components/shared/footer";
import { Navbar } from "@/components/shared/navbar";
import { WhatsAppSupportWidget } from "@/components/shared/whatsapp-support-widget";
import { buildOrganizationJsonLd } from "@/modules/seo/json-ld";

export default function StorefrontLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col">
      <JsonLdScript data={buildOrganizationJsonLd()} />
      <Navbar />
      <main className="flex-1">{children}</main>
      <WhatsAppSupportWidget />
      <Footer />
    </div>
  );
}
