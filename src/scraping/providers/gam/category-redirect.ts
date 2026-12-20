import type { CategoryConfig } from "../../../contracts/scraping.js";
import { isGamHostname } from "../../../shared/gam-domain.js";

export const resolveGamCategoryRedirect = (
  requestedUrl: string,
  effectiveUrl: string,
  categories: readonly CategoryConfig[]
): string | null => {
  const requested = new URL(requestedUrl);
  const effective = new URL(effectiveUrl);
  if (effective.protocol !== "https:" || !isGamHostname(effective.hostname) ||
    effective.search || effective.hash) {
    throw new Error(`Redirección GAM no acreditada: ${requestedUrl} → ${effectiveUrl}`);
  }
  if (requested.pathname.replace(/\/$/u, "") === effective.pathname.replace(/\/$/u, "")) return null;
  const target = categories.find((category) => {
    const configured = new URL(category.url);
    return configured.pathname.replace(/\/$/u, "") === effective.pathname.replace(/\/$/u, "");
  });
  if (!target || target.url === requestedUrl) {
    throw new Error(`Redirección GAM a categoría no configurada: ${requestedUrl} → ${effectiveUrl}`);
  }
  return target.key;
};
