import { fetchHtmlResponse } from "../../../infrastructure/network/fetch-html.js";
import { resolveGamCategoryRedirect } from "./category-redirect.js";
import type { ScraperProvider } from "../../provider.js";
import { DEFAULT_CATEGORIES, DEFAULT_OPTIONS } from "./config.js";
import { buildPagedUrl, extractExpectedTotalFromListing, extractProductLinksFromListing, parseProductPage } from "./parsers.js";
import { resolveGamCondition } from "./condition.js";
import { discoverCategoryTree } from "./tree.js";

const extractReference = (url: string): string | null => {
  try {
    const last = new URL(url).pathname.split("/").filter(Boolean).at(-1);
    return last?.match(/^(\d+)-/)?.[1] ?? null;
  } catch {
    return null;
  }
};

export const gamProvider: ScraperProvider = {
  id: "gam",
  categories: DEFAULT_CATEGORIES,
  defaultOptions: DEFAULT_OPTIONS,
  buildPagedUrl,
  extractProductLinksFromListing,
  extractExpectedTotalFromListing,
  parseProductPage,
  resolveCondition: resolveGamCondition,
  extractReference,
  discoverCategoryTree,
  resolveCategoryRedirect: async (category, options) => {
    const response = await fetchHtmlResponse(category.url, { timeoutMs: options.timeoutMs, userAgent: options.userAgent });
    return resolveGamCategoryRedirect(category.url, response.url, DEFAULT_CATEGORIES);
  }
};
