import { fetchHtmlResponse } from "../../../infrastructure/network/fetch-html.js";
import { isGamHostname } from "../../../shared/gam-domain.js";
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
    if (!isGamHostname(new URL(category.url).hostname)) return null;
    const response = await fetchHtmlResponse(category.url, { timeoutMs: options.timeoutMs, userAgent: options.userAgent })
      .catch((error: unknown) => {
        throw new Error(`No se pudo leer ninguna página del listado de ${category.key}: 1`, { cause: error });
      });
    return resolveGamCategoryRedirect(category.url, response.url || category.url, DEFAULT_CATEGORIES);
  }
};
