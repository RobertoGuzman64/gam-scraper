import assert from "node:assert/strict";
import test from "node:test";
import { readPortableOriginalArtifacts } from "../../../../infrastructure/filesystem/catalog/originals/portable-original.js";
import type { ProductRecord, SpecsMap } from "../../../../contracts/catalog.js";
import { recoverGamDocumentedHandlingAndIndustrialSpecs } from "./documented-handling-and-industrial-specs.js";
import { recoverGamDocumentedLogitransHandlingSpecs } from "./documented-logitrans-handling-specs.js";
import { recoverGamDocumentedMobilityAndAccessSpecs } from "./documented-mobility-and-access-specs.js";
import { recoverGamDocumentedIndustrialEquipmentSpecs } from "./documented-industrial-equipment-specs.js";
import { recoverGamDocumentedWarehouseCleaningAndLiftingSpecs } from "./documented-warehouse-cleaning-and-lifting-specs.js";

const { catalog } = await readPortableOriginalArtifacts(process.cwd(), "gam");
const original = (reference: string): ProductRecord => {
  const product = catalog.products.find((item) => item.reference === reference);
  assert.ok(product, reference);
  return product;
};

type Recovery = (record: ProductRecord, specs: SpecsMap) => SpecsMap;

const examples: readonly {
  reference: string;
  field: string;
  expected: string;
  recover: Recovery;
}[] = [
  { reference: "218", field: "Propulsión", expected: "Manual", recover: recoverGamDocumentedHandlingAndIndustrialSpecs },
  { reference: "222", field: "Controlador de tracción", expected: "Curtis (CA)", recover: recoverGamDocumentedLogitransHandlingSpecs },
  { reference: "6358", field: "Sistema de frenado del KRV20", expected: "Por inercia", recover: recoverGamDocumentedMobilityAndAccessSpecs },
  { reference: "3034", field: "Elevación de las horquillas", expected: "195 mm", recover: recoverGamDocumentedIndustrialEquipmentSpecs },
  { reference: "4659", field: "Anchura en transporte", expected: "780 mm", recover: recoverGamDocumentedWarehouseCleaningAndLiftingSpecs }
];

for (const example of examples) {
  test(`GAM ${example.reference}: evidencia de fabricante vigente tras migración`, () => {
    const record = original(example.reference);
    assert.equal(example.recover(record, {})[example.field], example.expected);
    for (const tampered of [
      { ...record, providerId: "gomariz" as const },
      { ...record, model: `${record.model ?? ""}-OTRO` },
      { ...record, categoryKey: "otra-categoria" },
      { ...record, url: "https://otro-proveedor.es/es/maquinaria/" + example.reference },
      { ...record, longDescription: `${record.longDescription ?? ""} cambiado` }
    ]) {
      assert.deepEqual(example.recover(tampered, {}), {});
    }
    const existing = { [example.field]: "Valor conservado" };
    assert.deepEqual(example.recover(record, existing), existing);
  });
}

test("GAM 72: no revalidar evidencia cuando modifica un dato anterior", () => {
  assert.deepEqual(recoverGamDocumentedWarehouseCleaningAndLiftingSpecs(original("72"), {}), {});
});
