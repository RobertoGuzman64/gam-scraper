import { isDeepStrictEqual } from "node:util";
import type { ProductRecord } from "../contracts/catalog.js";
import { accreditPublishedTechnicalPresentation } from "../preparation/provenance/accredited-technical-presentation.js";
import { prepareSourceProduct } from "../preparation/prepare-product.js";
import { editorialHasImplausibleWeight } from "../preparation/editorial/core/editorial-facts.js";
import { isEmptyTechnicalMeasure } from "../preparation/technical/technical-presentation.js";
import { normalizeManainTechnicalSpecs } from "../preparation/manain/normalization.js";
import type { ImportCandidate } from "../commercial/legacy-export/contracts.js";
import { withdrawnTechnicalSpecIdentities } from "../catalog/withdrawn-technical-specs.js";
import type { PublicationDifference } from "./publication-contracts.js";
import { isGamProductRouteMigration } from "../shared/gam-domain.js";

export type SpecificationReconciliation = {
  readonly resolved: readonly string[];
  readonly unresolved: readonly string[];
};

const caseIdentity = (product: ImportCandidate): string =>
  product.reference?.trim() ? `ref:${product.reference.trim().toLowerCase()}` : `url:${product.sourceUrl}`;

const byIdentity = (products: readonly ImportCandidate[]): ReadonlyMap<string, ImportCandidate | null> => {
  const result = new Map<string, ImportCandidate | null>();
  for (const product of products) {
    const identity = caseIdentity(product);
    result.set(identity, result.has(identity) ? null : product);
  }
  return result;
};

const verifiedCorrections: Readonly<Record<string, {
  readonly model: string;
  readonly previous: string;
  readonly replacement: Readonly<Record<string, string>>;
}>> = {
  "ref:2145:Centro de carga del modelo": { model: "P2.5", previous: "600 mm", replacement: {} },
  "ref:6688:ALFA ROMEO": { model: "SPIDE JUNIOR", previous: "ALFA ROMEO", replacement: { "Marca": "ALFA ROMEO", "Modelo": "SPIDER JUNIOR" } },
  "ref:6689:AUDI": { model: "6 CABRIO 80 2", previous: "AUDI", replacement: { "Marca": "AUDI", "Modelo": "80 2,6 CABRIO" } },
  "ref:6690:PEUGEOUT": { model: "304 S CABRIOLET", previous: "PEUGEOUT", replacement: { "Marca": "PEUGEOT" } },
  "ref:2218:Ancho promedio": { model: "ERP13VC", previous: "24V / 735-875Ah(V/Ah)", replacement: { "Voltaje batería (V)": "24 V", "Capacidad de la batería (Ah)": "735-875 Ah" } },
  "ref:2109:Capacidad de la batería": { model: "S1.5UT", previous: "24V / 240h(V/Ah)", replacement: { "Voltaje batería (V)": "24 V" } },
  "ref:2108:Capacidad de la batería": { model: "S1.5UTS", previous: "24V / 240h(V/Ah)", replacement: { "Voltaje batería (V)": "24 V" } },
  "ref:920:Capacidad de la batería": { model: "MS15UX", previous: "24V / 240h(V/Ah)", replacement: { "Voltaje batería (V)": "24 V" } },
  "ref:2134:Capacidad de carga (kg)": { model: "LO5.0T", previous: "5000 KG", replacement: { "Capacidad de arrastre": "5000 KG" } },
  "ref:2135:Capacidad de carga (kg)": { model: "LO7.0T", previous: "7000 KG", replacement: { "Capacidad de arrastre": "7000 KG" } },
  "ref:1714:Altura Plataforma": { model: "MS20XD", previous: "4.8mm metros", replacement: { "Altura": "1346 mm" } },
  "ref:2737:Potencia Motor (KW)": { model: "6K 36V BR", previous: "36", replacement: { "Modelo": "6K 36V BR" } },
  "ref:2573:Potencia Motor (CV)": { model: "15k 48v BR", previous: "48", replacement: { "Modelo": "15k 48v BR" } },
  "ref:2130:Altura de elevación (mm)": { model: "LO1.0F", previous: "#VALUE! mm", replacement: {} },
  "ref:2300:Centro de carga": { model: "MC12 (pedestrian)", previous: "5076 mm", replacement: { "Altura de elevación (mm)": "5076 mm", "Peso": "2280 kg", "Batería (V / Ah)": "24 V / 400 Ah" } },
  "ref:2300:Radio de giro": { model: "MC12 (pedestrian)", previous: "24V / 400Ah(V/Ah)", replacement: { "Altura de elevación (mm)": "5076 mm", "Peso": "2280 kg", "Batería (V / Ah)": "24 V / 400 Ah" } },
  "ref:2300:Capacidad de la batería": { model: "MC12 (pedestrian)", previous: "2280", replacement: { "Altura de elevación (mm)": "5076 mm", "Peso": "2280 kg", "Batería (V / Ah)": "24 V / 400 Ah" } },
  "ref:2301:Centro de carga": { model: "MC15 (pedestrian)", previous: "5076 mm", replacement: { "Altura de elevación (mm)": "5076 mm", "Peso": "2360 kg", "Batería (V / Ah)": "24 V / 400 Ah" } },
  "ref:2301:Radio de giro": { model: "MC15 (pedestrian)", previous: "24V / 400Ah(V/Ah)", replacement: { "Altura de elevación (mm)": "5076 mm", "Peso": "2360 kg", "Batería (V / Ah)": "24 V / 400 Ah" } },
  "ref:2301:Capacidad de la batería": { model: "MC15 (pedestrian)", previous: "2360", replacement: { "Altura de elevación (mm)": "5076 mm", "Peso": "2360 kg", "Batería (V / Ah)": "24 V / 400 Ah" } },
  "ref:2242:Capacidad de la batería": { model: "MP16", previous: "545", replacement: { "Peso": "545 KG", "Batería (V / Ah)": "24V / 150-375Ah | Li-ion 24V / 50-100Ah(V/Ah)" } },
  "ref:2242:Altura Plataforma": { model: "MP16", previous: "24V / 150-375Ah | Li-ion 24V / 50-100Ah(V/Ah) metros", replacement: { "Peso": "545 KG", "Batería (V / Ah)": "24V / 150-375Ah | Li-ion 24V / 50-100Ah(V/Ah)" } },
  "ref:2243:Capacidad de la batería": { model: "MP18", previous: "545", replacement: { "Peso": "545 KG", "Batería (V / Ah)": "24V / 150-375Ah | Li-ion 24V / 50-100Ah(V/Ah)" } },
  "ref:2243:Altura Plataforma": { model: "MP18", previous: "24V / 150-375Ah | Li-ion 24V / 50-100Ah(V/Ah) metros", replacement: { "Peso": "545 KG", "Batería (V / Ah)": "24V / 150-375Ah | Li-ion 24V / 50-100Ah(V/Ah)" } },
  "ref:2244:Capacidad de la batería": { model: "MP20", previous: "632", replacement: { "Peso": "632 KG", "Batería (V / Ah)": "24V / 150-375Ah | Li-ion 24V / 50-100Ah(V/Ah)" } },
  "ref:2244:Altura Plataforma": { model: "MP20", previous: "24V / 150-375Ah | Li-ion 24V / 50-100Ah(V/Ah) metros", replacement: { "Peso": "632 KG", "Batería (V / Ah)": "24V / 150-375Ah | Li-ion 24V / 50-100Ah(V/Ah)" } },
  "ref:2245:Capacidad de la batería": { model: "MP22", previous: "632", replacement: { "Peso": "632 KG", "Batería (V / Ah)": "24V / 150-375Ah (V/Ah)" } },
  "ref:2245:Altura Plataforma": { model: "MP22", previous: "24V / 150-375Ah (V/Ah) metros", replacement: { "Peso": "632 KG", "Batería (V / Ah)": "24V / 150-375Ah (V/Ah)" } },
  "ref:2246:Capacidad de la batería": { model: "MP20T", previous: "1010", replacement: { "Peso": "1010 KG", "Batería (V / Ah)": "24 V / 465 Ah" } },
  "ref:2246:Altura Plataforma": { model: "MP20T", previous: "24V / 465Ah(V/Ah) metros", replacement: { "Peso": "1010 KG", "Batería (V / Ah)": "24 V / 465 Ah" } },
  "ref:2247:Capacidad de la batería": { model: "MP25T", previous: "1010", replacement: { "Peso": "1010 KG", "Batería (V / Ah)": "24 V / 465 Ah" } },
  "ref:2247:Altura Plataforma": { model: "MP25T", previous: "24V / 465Ah(V/Ah) metros", replacement: { "Peso": "1010 KG", "Batería (V / Ah)": "24 V / 465 Ah" } },
  "ref:2305:Altura Plataforma": { model: "C1.5L", previous: "9225 metros", replacement: { "Altura de elevación (mm)": "16900 mm" } },
  "ref:2241:Centro de carga": { model: "MO10S", previous: "8895 mm", replacement: { "Altura de elevación (mm)": "8895 mm" } },
  "ref:73:Capacidad de la batería": { model: "T8.0HS4", previous: "1000mm", replacement: { "Tensión nominal de batería": "48 V" } },
  "ref:73:Capacidad de carga (kg)": { model: "T8.0HS4", previous: "8000 KG", replacement: { "Capacidad de arrastre": "8000 KG" } },
  "ref:72:Capacidad de carga (kg)": { model: "T7.0 HS3", previous: "8000 KG", replacement: { "Capacidad de arrastre": "7000 KG" } },
  "ref:72:Capacidad de la batería": { model: "T7.0 HS3", previous: "1000mm", replacement: { "Tensión nominal de batería": "48 V" } },
  "ref:2248:Altura Plataforma": { model: "MP20X", previous: "24V / 210 - 500Ah(V/Ah) metros", replacement: { "Capacidad de la batería": "24V / 250AH(V/Ah)" } },
  "ref:2249:Capacidad de la batería": { model: "MP25X", previous: "72/820V/Ah", replacement: { "Batería (V / Ah)": "24V / 315-500Ah(V/Ah)" } },
  "ref:2249:Altura Plataforma": { model: "MP25X", previous: "24V / 315-500Ah(V/Ah) metros", replacement: { "Batería (V / Ah)": "24V / 315-500Ah(V/Ah)" } },
  "ref:2250:Capacidad de la batería": { model: "MP30X", previous: "785", replacement: { "Batería (V / Ah)": "24V / 315-500Ah(V/Ah)" } },
  "ref:2250:Altura Plataforma": { model: "MP30X", previous: "24V / 315-500Ah(V/Ah) metros", replacement: { "Batería (V / Ah)": "24V / 315-500Ah(V/Ah)" } }
};

const verifiedMercaelevaRemovals: typeof verifiedCorrections = {
  "ref:m062-8951:Distancia del centro de gravedad": { model: "EFL303", previous: "−1 mm", replacement: {} },
  "ref:m119-9334:Horas laborales": { model: "EPL185", previous: "−1 h", replacement: {} }
};

const matchesPublishedSource = (
  providerId: string, previous: string, current: string, reference: string
): boolean => previous === current || providerId === "gam" &&
  isGamProductRouteMigration(previous, current, reference);

const reconcilesPreparedTechnicalRemoval = (
  providerId: string, field: string, old: ImportCandidate, updated: ImportCandidate,
  source: ProductRecord
): boolean => {
  const specs = source.specs;
  if (!specs || source.providerId !== providerId || old.providerId !== providerId || updated.providerId !== providerId ||
    !source.reference || source.reference !== old.reference || source.reference !== updated.reference ||
    !matchesPublishedSource(providerId, old.sourceUrl, source.url, source.reference) ||
    source.url !== updated.sourceUrl || old.externalReference !== updated.externalReference || !Object.hasOwn(specs, field) ||
    !isDeepStrictEqual(old.spec[field], specs[field]) || Object.hasOwn(updated.spec, field)) return false;
  if (!isEmptyTechnicalMeasure(field, specs[field])) {
    if (field === "Peso") {
      if (!editorialHasImplausibleWeight(source)) {
        const normalized = normalizeManainTechnicalSpecs(source, specs);
        if (Object.hasOwn(normalized, field) || !["Peso operativo", "Peso sin carga"].some((destination) =>
          Object.hasOwn(normalized, destination) && isDeepStrictEqual(normalized[destination], updated.spec[destination]) &&
          (!Object.hasOwn(old.spec, destination) || isDeepStrictEqual(old.spec[destination], normalized[destination])))) return false;
      }
    } else {
      const normalized = normalizeManainTechnicalSpecs(source, specs);
      if (Object.hasOwn(normalized, field) || normalized.Peso === undefined ||
        !isDeepStrictEqual(normalized.Peso, updated.spec.Peso) ||
        !isDeepStrictEqual(old.spec.Peso, updated.spec.Peso)) return false;
    }
  }
  const prepared = prepareSourceProduct(source);
  return prepared.status === "ready" && isDeepStrictEqual(prepared.product, updated);
};

export const reconcileRemovedSpecifications = (
  providerId: string,
  difference: PublicationDifference,
  previousProducts: readonly ImportCandidate[],
  nextProducts: readonly ImportCandidate[],
  originalProducts?: readonly ProductRecord[]
): SpecificationReconciliation => {
  const previous = byIdentity(previousProducts);
  const next = byIdentity(nextProducts);
  const originals = new Map<string, ProductRecord | null>();
  for (const item of originalProducts ?? []) {
    if (!item.reference?.trim()) continue;
    const key = `ref:${item.reference.trim().toLowerCase()}`;
    originals.set(key, originals.has(key) ? null : item);
  }
  const causal = new Map<string, ReturnType<typeof accreditPublishedTechnicalPresentation>>();
  const resolved: string[] = [];
  const unresolved: string[] = [];
  for (const key of difference.removedSpecifications) {
    const rule = providerId === "gam" ? verifiedCorrections[key] :
      providerId === "mercaeleva" ? verifiedMercaelevaRemovals[key] : undefined;
    const separator = key.indexOf(":", key.indexOf(":") + 1);
    const identity = separator < 0 ? "" : key.slice(0, separator);
    const removedKey = separator < 0 ? "" : key.slice(separator + 1);
    const old = previous.get(identity);
    const updated = next.get(identity);
    const source = originals.get(identity);
    if (source && old && updated && reconcilesPreparedTechnicalRemoval(providerId, removedKey, old, updated, source)) {
      resolved.push(key);
      continue;
    }
    const withdrawn = withdrawnTechnicalSpecIdentities.find((item) =>
      item.providerId === providerId && `ref:${item.reference.toLowerCase()}` === identity &&
      item.field === removedKey);
    if (withdrawn && old && updated && old.sourceUrl === withdrawn.sourceUrl &&
      matchesPublishedSource(providerId, withdrawn.sourceUrl, updated.sourceUrl, withdrawn.reference) &&
      old.reference === withdrawn.reference &&
      updated.reference === withdrawn.reference && (old.spec["Modelo"] ?? null) === withdrawn.model &&
      (updated.spec["Modelo"] ?? null) === withdrawn.model && old.spec[removedKey] === withdrawn.value &&
      !Object.hasOwn(updated.spec, removedKey)) {
      resolved.push(key);
      continue;
    }
    if (rule && old && updated &&
      matchesPublishedSource(providerId, old.sourceUrl, updated.sourceUrl, old.reference ?? "") &&
      old.reference === updated.reference && old.spec["Modelo"] === rule.model &&
      updated.spec["Modelo"] === (rule.replacement["Modelo"] ?? rule.model) &&
      old.spec[removedKey] === rule.previous && !Object.hasOwn(updated.spec, removedKey) &&
      Object.entries(rule.replacement).every(([name, value]) => updated.spec[name] === value)) {
      resolved.push(key);
      continue;
    }
    if (source && old && updated && source.providerId === providerId) {
      let accredited = causal.get(identity);
      if (!accredited) {
        accredited = accreditPublishedTechnicalPresentation(source, old, updated);
        causal.set(identity, accredited);
      }
      if (accredited.has(removedKey)) {
        resolved.push(key);
        continue;
      }
    }
    unresolved.push(key);
  }
  return { resolved, unresolved };
};
