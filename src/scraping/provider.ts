import type { CategoryConfig, ScrapeOptions } from "../contracts/scraping.js";

import type { ProductRecord } from "../contracts/catalog.js";

export type ParsedProduct = Omit<ProductRecord, "providerId" | "categoryKey" | "categoryName" | "url" | "reference"> & { readonly reference?: string | null };

export interface ScraperProvider {
  readonly id: string;
  readonly categories: readonly CategoryConfig[];
  readonly defaultOptions: ScrapeOptions;
  buildPagedUrl(categoryUrl: string, page: number): string;
  extractProductLinksFromListing(listingUrl: string, html: string): readonly string[];
  extractExpectedTotalFromListing?(html: string): number | null;
  extractLastPageFromListing?(html: string): number | null;
  parseProductPage(html: string, pageUrl: string): ParsedProduct;
  excludeProductPage?(html: string, pageUrl: string): string | null;
  resolveCondition?(category: CategoryConfig, condition: ParsedProduct["condition"], providerId: string): ProductRecord["condition"];
  extractReference(url: string): string | null;
  loadListingHtml?(url: string, options: ScrapeOptions): Promise<string>;
  loadProductHtml?(url: string, options: ScrapeOptions): Promise<string>;
  discoverListing?(category: CategoryConfig, options: ScrapeOptions, onProgress?: (pages: number, found: number, stage?: string) => void): Promise<{ readonly urls: readonly string[]; readonly expectedTotal: number }>;
  resolveCategoryRedirect?(category: CategoryConfig, options: ScrapeOptions): Promise<string | null>;
  discoverCategoryTree(rootUrl: string, options: ScrapeOptions): Promise<readonly CategoryConfig[]>;
}
