import type { Metadata } from "next";
import { BlockRenderer } from "@/components/blocks/block-renderer";
import { getHomePageContent } from "@/modules/cms/cms.service";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getHomePageContent();
  return {
    title: page.metaTitle,
    description: page.metaDescription,
  };
}

export default async function HomePage() {
  const page = await getHomePageContent();
  return <BlockRenderer blocks={page.blocks} />;
}
