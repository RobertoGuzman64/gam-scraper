import assert from "node:assert/strict";
import { test } from "node:test";
import { readPortableOriginal } from "../../../../infrastructure/filesystem/catalog/originals/portable-original.js";
import { prepareSourceProduct } from "../../../prepare-product.js";
import { modulaDocuments } from "../models/modula.js";
import { classifyPublishedTechnicalSpec } from "../../../provenance/technical-spec-classification.js";

const original = await readPortableOriginal(process.cwd(), "gam");
const references = ["3425", "3426", "3427", "3428", "3429", "3430", "3431", "3432", "3433"] as const;
const fields = ["Anchura de bandeja", "Profundidad de bandeja", "Carga neta por bandeja", "Anchura exterior del almacén"] as const;

const source = (reference: string) => {
  const product = original.products.find((candidate) => candidate.reference === reference);
  assert.ok(product);
  return product;
};

test("recupera solo características de fabricantes MODULA respaldadas por documento revisado", () => {
  for (const reference of references) {
    const record = source(reference);
    const documents = modulaDocuments.filter((entry) => entry.model === record.model && entry.brand === record.brand);
    const prepared = prepareSourceProduct(record);
    assert.ok(prepared.technicalProvenance);
    for (const field of fields) {
      const facts = documents.flatMap((entry) => entry.facts.filter((fact) => fact.field === field)
        .map((fact) => ({ document: entry, fact })));
      assert.equal(facts.length, 1, `${reference}:${field}`);
      const expected = facts[0];
      assert.ok(expected);
      assert.equal(prepared.product.spec[field], expected.fact.value, `${reference}:${field}`);
      const matchedEntry: (typeof prepared.technicalProvenance.entries)[number] | undefined = prepared.technicalProvenance.entries.find((entry) => entry.field === field);
      assert.ok(matchedEntry);
      assert.equal(matchedEntry.scope, "model-document");
      assert.equal(matchedEntry.document.url, expected.document.url);
      assert.equal(classifyPublishedTechnicalSpec(record, prepared.technicalProvenance, field, expected.fact.value), "reused");
    }
  }
});

test("rechaza la reutilización MODULA si cambian las condiciones o los anclajes del producto", () => {
  const product = source("3425");
  for (const changed of [
    { ...product, brand: "OTRA MARCA" },
    { ...product, model: "MC50D" },
    { ...product, condition: "Segunda mano" },
    { ...product, specs: { ...product.specs, Altura: "3100 mm" } },
    { ...product, url: product.url.replace("3425-modula-mc25d", "3425-modula-mc50d") }
  ] satisfies ReadonlyArray<typeof product>) {
    const prepared = prepareSourceProduct(changed);
    assert.equal(prepared.product.spec["Anchura de bandeja"], undefined);
  }
  assert.equal(prepareSourceProduct(source("3436")).product.spec["Anchura de bandeja"], undefined);
});
