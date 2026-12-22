import assert from "node:assert/strict";
import { test } from "node:test";
import { readPortableOriginal } from "../../../infrastructure/filesystem/catalog/originals/portable-original.js";
import { prepareSourceProduct } from "../../prepare-product.js";
import { recoverGamReviewedUnitDescriptionSpecs, reviewedUnitDescriptionEvidence } from "./reviewed-unit-description-claims.js";
import { classifyPublishedTechnicalSpec } from "../../provenance/technical-spec-classification.js";
import { reviewedGamMigrationHandlingClaims } from "./reviewed-gam-migration-handling-claims.js";
import { reviewedGamMigrationOtherClaims } from "./reviewed-gam-migration-other-claims.js";

const original = await readPortableOriginal(process.cwd(), "gam");
const unit = (reference: string) => {
  const product = original.products.find((candidate) => candidate.reference === reference);
  assert.ok(product);
  return product;
};

test("recupera afirmaciones revisadas que permanecen literalmente en el original de GAM", () => {
  const xcmg = unit("4814");
  const recovered = recoverGamReviewedUnitDescriptionSpecs(xcmg, {});
  assert.equal(recovered.Tracción, "4×4");
  assert.equal(recovered["Capacidad a máxima altura de elevación"], "3000 kg");
  assert.equal(recovered["Potencia nominal del motor"], "90 kW");
  assert.equal(recoverGamReviewedUnitDescriptionSpecs(unit("4015"), {})["Presión máxima de fregado (kg)"], 250);
  assert.equal(recoverGamReviewedUnitDescriptionSpecs(unit("6953"), {})["Bomba manual de emergencia"], true);
  assert.equal(recoverGamReviewedUnitDescriptionSpecs(unit("3425"), {}).Tracción, undefined);
});

test("admite el cambio de categoría solo con el slug de producto intacto", () => {
  const source = unit("6186");
  const recovered = recoverGamReviewedUnitDescriptionSpecs(source, {});
  assert.equal(recovered["Rotación de cesta"], "90° a cada lado");
  assert.equal(recovered["Número de estabilizadores hidráulicos"], "4");
  assert.equal(recoverGamReviewedUnitDescriptionSpecs(unit("4717"), {})["Sistema de estabilización"], "HN (High Narrow)");
  assert.deepEqual(recoverGamReviewedUnitDescriptionSpecs({ ...source, url: source.url.replace("-fib", "-otro") }, {}), {});
});

test("rechaza identidades, procedencias, textos alterados y valores preexistentes", () => {
  const source = unit("4814");
  const excerpt = "su sistema de tracción en las cuatro ruedas";
  assert.ok(source.longDescription?.includes(excerpt));
  for (const changed of [
    { ...source, reference: "4817" },
    { ...source, model: "XT4014KH" },
    { ...source, providerId: "gomariz" },
    { ...source, url: source.url.replace("online.gamsoluciones.com", "example.com") },
    { ...source, url: source.url.replace("/es/", "/en/") },
    { ...source, url: source.url.replace("-xt3207k", "-otro") },
    { ...source, longDescription: source.longDescription?.replaceAll(excerpt, "sin tracción acreditada") ?? null }
  ]) {
    assert.equal(recoverGamReviewedUnitDescriptionSpecs(changed, {}).Tracción, undefined);
  }
  const present = { Tracción: "4×2" };
  assert.equal(recoverGamReviewedUnitDescriptionSpecs(source, present).Tracción, "4×2");
});

test("acredita procedencia propia al restaurar la evidencia literal de la descripción", () => {
  const source = unit("4814");
  const prepared = prepareSourceProduct(source);
  const field = "Capacidad a máxima altura de elevación";
  const value = "3000 kg";
  const entry = prepared.technicalProvenance?.entries.find((candidate) => candidate.field === field);
  assert.ok(entry);
  assert.equal(entry.value, value);
  assert.equal(entry.scope, "unit");
  assert.equal(entry.sourceField, "longDescription");
  assert.deepEqual(reviewedUnitDescriptionEvidence(source, field, value), {
    scope: "unit", sourceField: "longDescription", sourceValue: source.longDescription
  });
  assert.ok(prepared.technicalProvenance);
  assert.equal(classifyPublishedTechnicalSpec(source, prepared.technicalProvenance, field, value), "own");
});

test("recupera únicamente las afirmaciones de GAM respaldadas por la descripción vigente", () => {
  const claims = [...reviewedGamMigrationHandlingClaims, ...reviewedGamMigrationOtherClaims];
  const references = new Set(claims.map((claim) => claim.reference));
  assert.equal(claims.length, 68);
  assert.equal(references.size, 68);
  assert.equal(claims.reduce((sum, claim) => sum + claim.facts.length, 0), 100);
  for (const claim of claims) {
    const source = unit(claim.reference);
    assert.equal(source.providerId, "gam");
    assert.equal(source.brand, claim.brand);
    assert.equal(source.model, claim.model);
    assert.equal(source.url, claim.sourceUrl);
    assert.ok(source.longDescription);
    const restored = recoverGamReviewedUnitDescriptionSpecs(source, {});
    for (const fact of claim.facts) {
      assert.ok(source.longDescription.includes(fact.excerpt), `${claim.reference}:${fact.field}`);
      assert.equal(restored[fact.field], fact.value, `${claim.reference}:${fact.field}`);
      assert.deepEqual(reviewedUnitDescriptionEvidence(source, fact.field, String(fact.value)), {
        scope: "unit", sourceField: "longDescription", sourceValue: source.longDescription
      });
    }
  }
});

test("mantiene procedencia estricta y no sustituye especificaciones originales", () => {
  const source = unit("4028");
  const original = recoverGamReviewedUnitDescriptionSpecs(source, { "Longitud del cepillo principal": "600 mm" });
  assert.equal(original["Longitud del cepillo principal"], "600 mm");
  assert.equal(original["Tensión de alimentación de batería"], "36 V");
  const changes = [
    { ...source, providerId: "gomariz" },
    { ...source, reference: "4029" },
    { ...source, model: "BCS 7100" },
    { ...source, url: source.url.replace("online.gamsoluciones.com", "example.com") },
    { ...source, url: source.url.replace("4028-bcs-6100", "4028-bcs-6200") },
    { ...source, longDescription: source.longDescription?.replace("cepillo principal de 560 mm", "cepillo principal de 600 mm") ?? null }
  ];
  for (const changed of changes) {
    assert.equal(recoverGamReviewedUnitDescriptionSpecs(changed, {})["Longitud del cepillo principal"], undefined);
  }
  assert.equal(recoverGamReviewedUnitDescriptionSpecs(unit("6186"), {})["Altura máxima de cesta"], "21,60 m");
  assert.equal(recoverGamReviewedUnitDescriptionSpecs(unit("6186"), {})["Rotación de cesta"], "90° a cada lado");
});
