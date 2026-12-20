import assert from "node:assert/strict";
import test from "node:test";
import { assessCatalogQuality } from "../../../../catalog/quality.js";
import type { ProductRecord } from "../../../../contracts/catalog.js";
import type { CategoryScrapeResult } from "../../../../contracts/scraping.js";
import { scrapeCategory } from "../../../engine/scrape-category.js";
import { gamProvider } from "../adapter.js";
import { resolveGamCategoryRedirect } from "../category-redirect.js";
import { DEFAULT_CATEGORIES, DEFAULT_OPTIONS } from "../config.js";

const energy = DEFAULT_CATEGORIES.find((category) => category.key === "energia")!;
const machinery = DEFAULT_CATEGORIES.find((category) => category.key === "maquinaria")!;
const product: ProductRecord = {
  providerId: "gam", categoryKey: machinery.key, categoryName: machinery.name,
  url: `${machinery.url}/1000-maquina`, title: "Máquina", shortDescription: null,
  longDescription: null, price: null, reference: "1000", brand: null, model: null,
  year: null, location: null, country: null, horometer: null, serialNumber: null, image: null
};

const aliased: CategoryScrapeResult = {
  category: energy, redirectedTo: machinery.key, discoveredProductUrls: 0, products: [], failures: []
};
const covered: CategoryScrapeResult = {
  category: machinery, discoveredProductUrls: 1, expectedProductUrls: 1,
  products: [product], failures: []
};

test("GAM acredita la redirección de Energía a Maquinaria de ocasión", () => {
  assert.equal(resolveGamCategoryRedirect(energy.url, machinery.url, DEFAULT_CATEGORIES), machinery.key);
  assert.equal(resolveGamCategoryRedirect(energy.url, energy.url, DEFAULT_CATEGORIES), null);
  assert.equal(resolveGamCategoryRedirect(energy.url,
    energy.url.replace("online.gamsoluciones.com", "online.gamrentals.com"), DEFAULT_CATEGORIES), null);
  assert.equal(assessCatalogQuality([aliased, covered], [product], null).status, "complete");
});

test("GAM no permite redirecciones externas, inesperadas o con parámetros", () => {
  for (const url of [
    "https://example.com/es/3-maquinaria-segunda-mano",
    "https://online.gamsoluciones.com/es/999-desconocida",
    `${machinery.url}?page=2`,
    "http://online.gamsoluciones.com/es/3-maquinaria-segunda-mano"
  ]) {
    assert.throws(() => resolveGamCategoryRedirect(energy.url, url, DEFAULT_CATEGORIES));
  }
});

test("El catálogo se bloquea si falta el destino, no está completo o se crea una cadena de alias", () => {
  assert.equal(assessCatalogQuality([aliased], [product], null).status, "blocked");
  assert.equal(assessCatalogQuality([aliased, { ...covered, discoveredProductUrls: 2 }], [product], null).status, "blocked");
  assert.equal(assessCatalogQuality([aliased, { ...covered, failures: [{ url: machinery.url, error: "Fallo" }] }], [product], null).status, "blocked");
  assert.equal(assessCatalogQuality([aliased, { ...covered, redirectedTo: "elevacion" }], [product], null).status, "blocked");
  assert.equal(assessCatalogQuality([aliased, { ...covered, products: [] }], [product], null).status, "blocked");
});

test("La categoría redirigida no extrae productos ni los clasifica bajo Energía", async () => {
  let requested = false;
  const result = await scrapeCategory(energy, DEFAULT_OPTIONS, {
    ...gamProvider,
    resolveCategoryRedirect: async () => machinery.key,
    loadListingHtml: async () => { requested = true; return ""; },
    loadProductHtml: async () => { requested = true; return ""; }
  });
  assert.deepEqual(result, aliased);
  assert.equal(requested, false);
});
