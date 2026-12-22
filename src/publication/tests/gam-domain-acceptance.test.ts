import assert from "node:assert/strict";
import test from "node:test";
import type { ProductRecord } from "../../contracts/catalog.js";
import type { ImportCandidate } from "../../commercial/legacy-export/contracts.js";

test("la aceptación de GAM reconcilia rutas migradas solo con identidad y origen verificados", async () => {
  const { differenceBetween } = await import("../active-publication.js");
  const { evaluateIndividualPublicationDifference } = await import("../publication-acceptance.js");
  const legacy = "https://online.gamrentals.com/es/cte/6186-cte-dz24-auto";
  const current = "https://online.gamsoluciones.com/es/plataformas-camion/6186-cte-dz24-auto";
  const previous: ImportCandidate = {
    providerId: "gam", sourceUrl: legacy, reference: "6186", externalReference: "DZ 24 AUTO FIB",
    title: "Plataforma CTE DZ24", categorySellID: null, category: null, condition: "Nuevo",
    price: null, description_title: null, description: null, description_general: null,
    image: null, images: [], spec: { Marca: "CTE", Modelo: "DZ 24 AUTO FIB" }, attributes: []
  };
  const next = { ...previous, sourceUrl: current };
  const original: ProductRecord = {
    providerId: "gam", reference: "6186", externalReference: "DZ 24 AUTO FIB",
    categoryKey: "elevacion", categoryName: "Elevación", url: current,
    title: "Plataforma CTE DZ24", condition: "Nuevo", shortDescription: null,
    longDescription: null, price: null, brand: "CTE", model: "DZ 24 AUTO FIB",
    year: null, location: null, country: null, horometer: null, serialNumber: null,
    image: null, specs: { Marca: "CTE", Modelo: "DZ 24 AUTO FIB" }
  };
  const assess = (candidate: ImportCandidate, sources: readonly ProductRecord[] | undefined) =>
    evaluateIndividualPublicationDifference("gam", differenceBetween("before", "after", [previous], [candidate]),
      [previous], [candidate], null, sources);
  assert.deepEqual(assess(next, [original]), { accepted: true, blockers: [] });
  assert.equal(assess(next, undefined).accepted, false);
  assert.equal(assess(next, [original, original]).accepted, false);
  assert.equal(assess(next, [{ ...original, url: "https://example.com/otro" }]).accepted, false);
  assert.equal(assess({ ...next, spec: { ...next.spec, Modelo: "OTRO" } }, [original]).accepted, false);
  assert.equal(assess({ ...next, externalReference: "OTRA UNIDAD" }, [original]).accepted, false);
  assert.equal(assess({ ...next, sourceUrl: "https://online.gamsoluciones.com/es/otras/9999-cte" }, [original]).accepted, false);
  assert.equal(assess({ ...next, sourceUrl: legacy + "-distinto" }, [original]).accepted, false);
});

test("las exclusiones individuales GAM permiten la migración verificada, no una ausencia de origen", async () => {
  const { differenceBetween } = await import("../active-publication.js");
  const { evaluateIndividualPublicationDifference } = await import("../publication-acceptance.js");
  const legacy = "https://online.gamrentals.com/es/cte/6186-cte-dz24-auto";
  const current = "https://online.gamsoluciones.com/es/cte/6186-cte-dz24-auto";
  const previous: ImportCandidate = {
    providerId: "gam", sourceUrl: legacy, reference: "6186", externalReference: "DZ 24 AUTO FIB",
    title: "Plataforma CTE DZ24", categorySellID: null, category: null, condition: "Nuevo",
    price: null, description_title: null, description: null, description_general: null,
    image: null, images: [], spec: { Marca: "CTE", Modelo: "DZ 24 AUTO FIB" }, attributes: []
  };
  const original: ProductRecord = {
    providerId: "gam", reference: "6186", externalReference: "DZ 24 AUTO FIB",
    categoryKey: "elevacion", categoryName: "Elevación", url: current,
    title: "Plataforma CTE DZ24", condition: "Nuevo", shortDescription: null,
    longDescription: null, price: null, brand: "CTE", model: "DZ 24 AUTO FIB",
    year: null, location: null, country: null, horometer: null, serialNumber: null,
    image: null, specs: { Marca: "CTE", Modelo: "DZ 24 AUTO FIB" }
  };
  const approval = {
    version: 1, runId: `individual-gam-${"a".repeat(32)}`, approved: true,
    approvalReason: "Exclusión de unidad revisada y comprobada",
    sources: [{ providerId: "gam", catalogSha256: "a".repeat(64), preparationSha256: "b".repeat(64) }],
    exclusions: [{ providerId: "gam", reference: "6186", sourceUrl: current, status: "review",
      decision: "excluir", reason: "Identidad documental incompleta de esta unidad",
      evidenceUrls: [current], issues: ["Identidad sin acreditar"] }]
  };
  const diff = differenceBetween("before", "after", [previous], []);
  assert.equal(evaluateIndividualPublicationDifference("gam", diff, [previous], [], approval, [original]).accepted, true);
  assert.equal(evaluateIndividualPublicationDifference("gam", diff, [previous], [], approval).accepted, false);
  assert.equal(evaluateIndividualPublicationDifference("gam", diff, [previous], [], approval,
    [{ ...original, reference: "6187" }]).accepted, false);
});
