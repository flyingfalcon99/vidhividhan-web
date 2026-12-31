export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface JsonLdObject {
  "@context": "https://schema.org";
  "@type": string;
  [key: string]: unknown;
}
