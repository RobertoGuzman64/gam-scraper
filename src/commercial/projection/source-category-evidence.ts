import { isGamHostname } from "../../shared/gam-domain.js";
import type { ProductRecord } from "../../contracts/catalog.js";
import type { ImportCandidate } from "../legacy-export/contracts.js";
import { fold } from "../../preparation/classification/category-utils.js";
import { isGamVerifiedHysterSGlp, reconcileGamVerifiedHysterSGlp } from "./gam-category-evidence.js";
import { documentedManainCommercialSlug } from "./manain-category-evidence.js";

const sourceRoute = (source: ProductRecord): string | null => {
  try {
    const url = new URL(source.url);
    const segments = url.pathname.split("/").filter(Boolean);
    if (source.providerId === "gam" && isGamHostname(url.hostname) && segments[0] === "es") {
      return segments.at(-2) ?? null;
    }
    if (source.providerId === "gomariz" && ["www.gomarizrent.com", "gomarizrent.com"].includes(url.hostname) &&
      segments[0] === "venta") return segments.slice(1, -1).join("/");
    if (source.providerId === "mercaeleva" && url.hostname === "sales.mercaeleva.com" &&
      segments[0] === "es" && segments[1] === "for-sale" && segments[2] === "machine") return "for-sale/machine";
  } catch {
    return null;
  }
  return null;
};

const verified = (source: ProductRecord, model: RegExp, brand: string): boolean => {
  const sourceBrand = fold(source.brand ?? "");
  const specBrand = fold(typeof source.specs?.["Marca"] === "string" ? source.specs["Marca"] : "");
  const modelName = fold(source.model ?? "");
  const specModel = fold(typeof source.specs?.["Modelo"] === "string" ? source.specs["Modelo"] : "");
  return sourceBrand === fold(brand) && specBrand === fold(brand) &&
    model.test(modelName) && model.test(specModel);
};

export const documentedSourceCommercialSlug = (source: ProductRecord, condition: ImportCandidate["condition"]): string | null => {
  if (!condition) return null;
  if (source.providerId === "manain") return documentedManainCommercialSlug(source, condition);
  source = reconcileGamVerifiedHysterSGlp(source);
  const route = sourceRoute(source);
  if (!route) return null;
  const title = fold(source.title ?? "");
  const short = fold(source.shortDescription ?? "");
  const general = fold(source.longDescription ?? "");
  if (source.providerId === "gam") {
    if (condition === "Nuevo" && source.categoryKey === "carretillas-nuevas" &&
      route === "carretillas-elevadoras-diesel-hyster" && isGamVerifiedHysterSGlp(source)) {
      return "carretilla-elevadora-glp";
    }
    if (condition === "Nuevo" && source.categoryKey === "elevacion-nueva" &&
      route === "plataformas-elevadoras-bravi" && verified(source, /^lui 460$/, "bravi") &&
      /^plataforma elevadora\b/.test(title) && title.includes("bravi lui 460") &&
      fold(String(source.specs?.["Tipo motor"] ?? "")) === "electrico") return "plataforma-elevadora";
    if (condition === "Nuevo" && source.categoryKey === "apiladores-nuevos" &&
      route === "apiladores-logitrans" && verified(source, /^ehsi$/, "logitrans") &&
      /^apilador manual de acero inoxidable\b/.test(title) &&
      /\b1000\s?kg\b/.test(title) &&
      /\b1000\s?kg\b/i.test(String(source.specs?.["Capacidad de carga (kg)"] ?? ""))) {
      return "apilador-electrico";
    }
    if (condition === "Nuevo" && ["marcas-nuevas", "otros-nuevos"].includes(source.categoryKey) && route === "packmat" &&
      /^compactador(?:a)?\b/.test(title) && verified(source, /^pk\d+(?:rc|c)?$/, "packmat") &&
      source.model && fold(source.model) === fold(String(source.specs?.["Modelo"] ?? "")) &&
      title.includes(fold(source.model)) && /\bcompactacion\b/.test(general)) return "compactador";
    if (condition === "Nuevo" && source.categoryKey === "carretillas-nuevas" &&
      route === "carretillas-elevadoras-diesel-hyster" && verified(source, /^h3\.5ft$/, "hyster") &&
      fold(String(source.specs?.["Tipo máquina"] ?? "")) === "carretillas elevadoras diesel" &&
      fold(String(source.specs?.["Tipo motor"] ?? "")) === "diesel o glp" &&
      fold(String(source.specs?.["Capacidad de carga (kg)"] ?? "")) === "3500 kg") {
      return "carretilla-elevadora";
    }
    if (condition === "Nuevo" && source.categoryKey === "marcas-nuevas" &&
      route === "tractores-arrastre-hyster" && verified(source, /^lo[57]\.0t$/, "hyster") &&
      /^tractor de arrastre\b/.test(title) && source.model && title.includes(fold(source.model)) &&
      fold(String(source.specs?.["Capacidad de carga (kg)"] ?? "")) ===
        (fold(source.model) === "lo5.0t" ? "5000 kg" : "7000 kg") &&
      /^24v\s*\//.test(fold(String(source.specs?.["Capacidad de la batería"] ?? "")))) {
      return "manipulacion-elevacion-cargas";
    }
    if (condition === "Nuevo" && source.categoryKey === "carretillas-nuevas" &&
      route === "carretillas-elevadoras-diesel-hyster" && /\bcarretilla\b/.test(title) &&
      /\bhyster\b/.test(title) && source.model &&
      fold(String(source.specs?.["Modelo"] ?? "")) === fold(source.model) &&
      title.includes(fold(source.model)) &&
      /\b(?:diesel|glp|lpg)\b/.test(fold(String(source.specs?.["Tipo motor"] ?? "") + " " +
        String(source.specs?.["Motorización"] ?? ""))) &&
      !/\belectric[oa]\b/.test(`${title} ${short}`)) return "carretilla-elevadora";
    if (condition === "Nuevo" && source.categoryKey === "marcas-nuevas" && route === "bts" &&
      /^arrastrador a pie trailercaddy\b/.test(title) && source.model &&
      title.includes(fold(source.model)) &&
      fold(String(source.specs?.["Modelo"] ?? "")) === fold(source.model)) {
      return "manipulacion-elevacion-cargas";
    }
    if (condition === "Nuevo" && source.categoryKey === "marcas-nuevas" &&
      route === "trenes-logisticos-tecnacar" && /^tren logistico tecnacar\b/.test(title) &&
      verified(source, /^(?:e-frame simple|e-frame doble|r-portal)$/, "tecna")) {
      return "manipulacion-elevacion-cargas";
    }
    if (condition === "Nuevo" && source.categoryKey === "apiladores-nuevos" && route === "apiladores-logitrans" &&
      verified(source, /^logiflex se(?:-articuladas)?$/, "logitrans") &&
      /^apilador semi electrico\b/.test(title) && /\blogitrans\b/.test(title) &&
      fold(String(source.specs?.["Motorización"] ?? "")) === "electrico" &&
      !/\b(?:diesel|glp|gasolina)\b/.test(`${title} ${short}`)) return "apilador-electrico";
    if (condition === "Nuevo" && source.categoryKey === "limpieza-barredoras" &&
      ["tennant", "fregadoras-industriales-nuevas"].includes(route) &&
      /^barredora fregadora\b/.test(title) && /\btennant\b/.test(title) &&
      (fold(source.brand ?? String(source.specs?.["Marca"] ?? "")) === "tennant" ||
        (route === "fregadoras-industriales-nuevas" && /\btennant\b/.test(general) &&
          fold(String(source.specs?.["Modelo"] ?? "")) === fold(source.model ?? ""))) &&
      /\bbarrid[oa]\b/.test(`${short} ${general}`) && /\bfregad[oa]\b/.test(`${short} ${general}`)) {
      return "fregadora-industrial";
    }
    if (condition === "Nuevo" && source.categoryKey === "elevacion-nueva" && route === "cte" &&
      verified(source, /^vj1[25](?: fib)?$/, "cte") &&
      /^plataforma sobre furgon\b/.test(title) && /\bplataforma sobre furgon\b/.test(general)) {
      return "plataforma-sobre-camion";
    }
    if (condition === "Nuevo" && source.categoryKey === "elevacion-nueva" &&
      route === "plataforma-articulada-hibrida-xcmg" && verified(source, /^xga(?:16|18|20)h$/, "xcmg") &&
      /^plataforma articulada hibrida\b/.test(title) &&
      fold(String(source.specs?.["Tipo motor"] ?? "")) === "hibrida" &&
      /\bpropulsion hibrid[ao]\b|\bsistema hibrido\b/.test(general)) return "plataforma-articulada";
    if (condition === "Nuevo" && source.categoryKey === "marcas-nuevas" && route === "modula" &&
      (/^almacen automatico vertical\b/.test(title) || /\balmacen automatico\b/.test(title)) &&
      /\balmacen automatico vertical\b/.test(general) &&
      verified(source, /^(?:mc|mx|ml|msl)\d{2}(?:d)?$/, "modula")) return "manipulacion-elevacion-cargas";
    if (condition === "Nuevo" && source.categoryKey === "otros-nuevos" && route === "ormig" &&
      /^grua electrica\b/.test(title) && /\bgrua\b/.test(general) &&
      fold(source.brand ?? "") === "ormig" && fold(String(source.specs?.["Marca"] ?? "")) === "ormig" &&
      !!source.model && fold(source.model) === fold(String(source.specs?.["Modelo"] ?? ""))) {
      return "manipulacion-elevacion-cargas";
    }
    if (condition === "Segunda_Mano" && source.categoryKey === "movilidad" && route === "vehiculos-segunda-mano" &&
      source.model &&
      (title.includes(fold(source.model)) ||
        (/\b(?:alfa romeo|audi|land rover|peugeot)\b/.test(title) &&
          /\bmatricula\b/i.test(Object.keys(source.specs ?? {}).map(fold).join(" ")))) &&
      /\b(?:vehiculo|coche|automovil|cabriolet|cabrio|land rover)\b/.test(`${title} ${short} ${general}`)) {
      return "vehiculos-segunda-mano";
    }
    if (condition === "Segunda_Mano" && source.categoryKey === "otros" &&
      route === "resto-maquinaria-segunda-mano" &&
      fold(source.brand ?? "") === "nooteboom" &&
      fold(String(source.specs?.["Marca"] ?? "")) === "nooteboom" &&
      source.model && fold(source.model) === fold(String(source.specs?.["Modelo"] ?? "")) &&
      /\b(?:platafora|plataforma|semiremolque)\b/.test(title) &&
      Object.keys(source.specs ?? {}).some((key) => fold(key) === "matricula") &&
      /\b(?:matriculado|itv)\b/.test(general)) return "vehiculos-segunda-mano";
    if (condition === "Segunda_Mano" && source.categoryKey === "maquinaria" &&
      route === "furgonetas-electricas-de-ocasion" &&
      /\bcuatriciclo electrico\b/.test(`${short} ${general}`)) return "vehiculos-segunda-mano";
    if (condition === "Segunda_Mano" && source.categoryKey === "manutencion" && route === "barredoras" &&
      source.reference === "6653" && source.externalReference === "EG-00032" &&
      verified(source, /^magnum$/, "eureka") && title === "barredora eureka magnum" &&
      /\beureka magnum de segunda mano\b/.test(short) && /\bventa barredora\b/.test(short) &&
      fold(String(source.specs?.["Nº de serie"] ?? "")) === "90000126/a1006z") {
      return "maquinaria-construccion-segunda-mano";
    }
    if (condition === "Segunda_Mano" && source.categoryKey === "otros" &&
      route === "carro-de-equipaje" && /^carro de arrastre 2000kg knott krv20$/.test(title) &&
      fold(source.brand ?? "") === "knott" && fold(source.model ?? "") === "krv20" &&
      fold(String(source.specs?.["Marca"] ?? "")) === "knott" &&
      fold(String(source.specs?.["Modelo"] ?? "")) === "krv20" &&
      /^carro de arrastre knott krv20\b/.test(short) &&
      typeof source.specs?.["Nº de serie"] === "string") {
      return "manipulacion-elevacion-cargas-segunda-mano";
    }
    if (condition === "Segunda_Mano" && source.categoryKey === "otros" &&
      route === "estructuras" && /^modulo bano (?:unitario|doble wc)$/.test(title) &&
      fold(source.shortDescription ?? "") === title &&
      fold(source.longDescription ?? "") === title) {
      return "casetas-contenedores-vallas-segunda-mano";
    }
  }
  if (source.providerId === "gomariz" && condition === "Segunda_Mano") {
    if (source.categoryKey === "venta" &&
      route === "movimiento-de-tierras-demolicion-y-compactacion/rodillo" &&
      fold(source.brand ?? "") === "dynapac" && fold(source.model ?? "") === "lp6500" &&
      title === "dynapac lp6500" && /\brodillo duplex\b/.test(general) &&
      /\bcompactacion de tierra y asfalto\b/.test(general) &&
      fold(String(source.specs?.Motor ?? "")) === "diesel" &&
      fold(String(source.specs?.Peso ?? "")) === "696 kg") {
      return "rodillo-tandem-segunda-mano";
    }
    if (route === "camion/camion-porta-maquinaria" &&
      /\bcamion\b|\b(?:renault|scania)\b/.test(title) && /\bcamion\b/.test(`${short} ${general}`)) {
      return "vehiculos-segunda-mano";
    }
    if (route === "movimiento-de-tierras-demolicion-y-compactacion/retroexcavadora" &&
      /\bjcb 1cx\b/.test(title) && /\bretroexcavadora\b/.test(general)) {
      return "maquinaria-construccion-segunda-mano";
    }
    if (route === "elevacion-y-trabajos-en-altura/elevador-mastil-vertical" &&
      /\bgenie sla15\b/.test(title) && fold(source.model ?? "") === "sla15" &&
      (/\bmaterial(?:es)?\b/.test(general) || /\balmacenaje\b/.test(general)) &&
      /\b363\s?kg\b/i.test(String(source.specs?.["Capacidad"] ?? ""))) {
      return "manipulacion-elevacion-cargas-segunda-mano";
    }
  }
  if (source.providerId === "mercaeleva" && condition === "Segunda_Mano" && route === "for-sale/machine") {
    if (/\bcamion porta-vehiculos\b/.test(title) &&
      /\bcamion porta-vehiculos\b/.test(general) &&
      fold(source.brand ?? "") === "iveco") return "vehiculos-segunda-mano";
    if (source.reference === "M294-4678" && source.categoryKey === "venta" &&
      title === "modulo caseta diafana con aire 6m x 2,35m" &&
      /\bpuerta en lateral \(lado corto\) cbox - caseta6$/.test(general) &&
      fold(String(source.specs?.["Título adicional"] ?? "")) === title &&
      source.image?.startsWith("https://files2.machineric.com/clients/mercaeleva/machines/M294-4678/public/") === true) {
      return "casetas-contenedores-vallas-segunda-mano";
    }
  }
  return null;
};

export const contradictsGamGlpCategory = (
  source: ProductRecord, categorySource: ProductRecord, categorySlug: string,
  categoryId: number, sourceCategoryId: number | undefined
): boolean =>
  categorySlug === "carretilla-elevadora-glp" && source.providerId === "gam" &&
  source.categoryKey === "carretillas-nuevas" && sourceRoute(source) === "carretillas-elevadoras-diesel-hyster" &&
  !isGamVerifiedHysterSGlp(categorySource) &&
  fold(String(categorySource.specs?.["Tipo motor"] ?? "")) !== "glp" && sourceCategoryId !== categoryId;
