import { isGamHostname } from "../../../shared/gam-domain.js";
import { createHash } from "node:crypto";
import type { ProductRecord, SpecsMap } from "../../../contracts/catalog.js";
import { identifiedGamMachineModel } from "../measurements/evidence/measured-machine-specs.js";
import { gamCleaningCorrectedWidth } from "./cleaning-width.js";

const cleaningCategories = new Set(["limpieza-fregadoras", "limpieza-barredoras"]);
const squareMetresPerHour = /\b(\d{1,2}(?:\.\d{3}){1,2}|\d{3,5})\s*m(?:²|2)\s*(?:\/\s*h\b|por\s+hora\b)/giu;
const coverageContext = /\b(?:cobertura|productividad|rendimiento|capacidad\s+de\s+fregado|cubrir\s+hasta)\b/iu;
const existingCoverage = /\b(?:cobertura|productividad|rendimiento)\b/iu;
const modeSpecificCoverage = /\bmodo\s+(?:de\s+)?(?:barrido|fregado)\b/iu;
const alternativeWorkingWidths = /\b\d{3,4}\s*mm\s+o\s+\d{3,4}\s*mm\b/iu;
const normalize = (value: string): string => value.toLowerCase().normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");

const hasOwnIdentity = (record: ProductRecord): boolean => {
  if (record.providerId !== "gam" || record.condition !== "Nuevo" ||
    !cleaningCategories.has(record.categoryKey) || !identifiedGamMachineModel(record)) return false;
  const brand = record.brand?.trim();
  if (!brand || typeof record.specs?.["Marca"] !== "string" ||
    normalize(brand) !== normalize(record.specs["Marca"]) ||
    !normalize(record.title ?? "").includes(normalize(brand)) ||
    !normalize(record.longDescription ?? "").includes(normalize(brand))) return false;
  try {
    const url = new URL(record.url);
    const parts = url.pathname.split("/").filter(Boolean);
    return isGamHostname(url.hostname) && !url.search && !url.hash &&
      parts.length === 3 && parts[0] === "es" &&
      parts[2]?.startsWith(`${record.reference}-`) === true &&
      normalize(parts[2]).includes(normalize(record.model ?? ""));
  } catch {
    return false;
  }
};

const measuredCoverage = (description: string): number | null => {
  if (alternativeWorkingWidths.test(description)) return null;
  const measures = [...description.matchAll(squareMetresPerHour)];
  if (measures.length === 0 || measures.some((match) =>
    !coverageContext.test(description.slice(Math.max(0, match.index - 110), match.index)) ||
    modeSpecificCoverage.test(description.slice(Math.max(0, match.index - 60), match.index)))) return null;
  const values = measures.map((match) => Number((match[1] ?? "").replace(/\./g, "")));
  const first = values[0];
  return first !== undefined && Number.isInteger(first) && first >= 200 && first <= 30000 &&
    values.every((value) => value === first) ? first : null;
};

const verifiedT600eSourceHashes: Readonly<Record<string, string>> = {
  "4003": "56a8170b3eec3b13cdfae2e88c5052e954a168cee63fc3fe2ad98f3b078dd914",
  "4004": "b175733863ea3deae6416e9feca620e4a2b6bc827b5434b09c4b3bb53970aa19"
};

const t600eVariantProductivity = (record: ProductRecord, original: ProductRecord): number | null => {
  const variant = record.reference === "4003" && record.model === "FCA T600e D70"
    ? { width: 700, productivity: 3434 }
    : record.reference === "4004" && record.model === "FCA T600e D80"
      ? { width: 800, productivity: 3924 }
      : null;
  if (!variant || record.providerId !== "gam" || record.brand !== "Tennant" ||
    original.reference !== record.reference || original.providerId !== record.providerId ||
    original.url !== record.url || original.model !== record.model ||
    original.brand !== record.brand || original.title !== record.title ||
    original.shortDescription !== record.shortDescription ||
    original.longDescription !== record.longDescription ||
    original.categoryKey !== record.categoryKey || original.condition !== record.condition ||
    measuredCoverage(original.longDescription ?? "") !== 4415 ||
    gamCleaningCorrectedWidth(original) !== variant.width) return null;
  const originalDigest = createHash("sha256").update(JSON.stringify([
    original.providerId, original.reference, original.url, original.title, original.brand,
    original.model, original.condition, original.categoryKey, original.categoryName,
    original.shortDescription, original.longDescription, original.specs
  ])).digest("hex");
  return originalDigest === verifiedT600eSourceHashes[record.reference ?? ""] ? variant.productivity : null;
};

export const recoverGamCleaningProductivitySpec = (record: ProductRecord, original: ProductRecord = record): SpecsMap => {
  const source = record.specs ?? {};
  if (!hasOwnIdentity(record) || Object.keys(source).some((key) => existingCoverage.test(key))) return source;
  if (record.reference === "4003" || record.reference === "4004") {
    const productivity = t600eVariantProductivity(record, original);
    return productivity === null ? source : { ...source, "Rendimiento de limpieza (m²/h)": productivity };
  }
  const value = measuredCoverage(record.longDescription ?? "");
  return value === null ? source : { ...source, "Rendimiento de limpieza (m²/h)": value };
};

const definiteWorkingWidth = [
  /\bfranja\s+de\s+limpieza\s+de\s+(\d{1,2}(?:\.\d{3})|\d{3,4})\s*mm\b/giu,
  /\btrayectoria\s+de\s+limpieza\s+total\s+de\s+(\d{1,2}(?:\.\d{3})|\d{3,4})\s*mm\b/giu,
  /\bancho\s+de\s+fregado\s+de\s+(\d{1,2}(?:\.\d{3})|\d{3,4})\s*mm\b/giu
] as const;

export const recoverGamCleaningWorkingWidthSpec = (record: ProductRecord): SpecsMap => {
  const source = record.specs ?? {};
  if (!hasOwnIdentity(record) || Object.keys(source).some((key) =>
    /\b(?:anchura|ancho)\s*(?:de\s+)?(?:trabajo|fregado|barrido)\b/iu.test(key))) return source;
  const description = record.longDescription ?? "";
  if (/\b(?:anchura|ancho|trayectoria|franja)\b[^.!?]{0,65}\b(?:mm\s+o\s+\d|mm\s+a\s+\d|versi[oó]n|opci[oó]n)\b/iu.test(description)) return source;
  const values = definiteWorkingWidth.flatMap((pattern) => [...description.matchAll(pattern)]
    .map((match) => Number((match[1] ?? "").replace(/\./g, ""))));
  const width = values[0];
  return width !== undefined && Number.isInteger(width) && width >= 300 && width <= 3000 &&
    values.every((value) => value === width) ? { ...source, "Anchura trabajo (mm)": width } : source;
};
