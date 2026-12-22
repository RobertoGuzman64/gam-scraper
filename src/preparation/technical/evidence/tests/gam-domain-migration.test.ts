import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import type { ProductRecord } from "../../../../contracts/catalog.js";
import { applyDocumentedTechnicalEvidence } from "../documented-technical-evidence.js";
import type { DocumentedTechnicalUnit } from "../documented-technical-evidence.js";

const legacy = "https://online.gamrentals.com/es/yale/6746-preparapedidos-yale-mo10e";
const current = "https://online.gamsoluciones.com/es/yale/6746-preparapedidos-yale-mo10e";
const record: ProductRecord = {
  providerId: "gam", reference: "6746", externalReference: "MO10E",
  categoryKey: "carretillas-nuevas", categoryName: "Carretillas nuevas",
  url: current, title: "Yale MO10E", shortDescription: null,
  longDescription: "Equipo con carga de 1000 kg", price: null, brand: "YALE", model: "MO10E",
  year: null, location: null, country: null, horometer: null, serialNumber: null,
  image: null, condition: "Nuevo", specs: { Marca: "YALE", Modelo: "MO10E" }
};

const unit: DocumentedTechnicalUnit = {
  fingerprint: createHash("sha256").update(JSON.stringify({ ...record, url: legacy })).digest("hex"),
  brand: "YALE", model: "MO10E", categoryKey: "carretillas-nuevas", title: "Yale MO10E",
  url: legacy, specifications: { "Carga adicional": "1000 kg" }
};

const evidence = { providerId: "gam", exactTitleAndUrl: true, isEligible: (_: ProductRecord) => true };
const originals = { "6746": unit };

test("la evidencia documental se recupera solo si la huella histórica coincide tras migrar el host", () => {
  const result = applyDocumentedTechnicalEvidence(record, record.specs ?? {}, originals, evidence);
  assert.equal(result["Carga adicional"], "1000 kg");
  assert.equal(applyDocumentedTechnicalEvidence({ ...record, title: "Otro producto" }, record.specs ?? {},
    originals, evidence)["Carga adicional"], undefined);
  assert.equal(applyDocumentedTechnicalEvidence({ ...record, specs: { Marca: "YALE" } },
    { Marca: "YALE" }, originals, evidence)["Carga adicional"], undefined);
  assert.equal(applyDocumentedTechnicalEvidence({ ...record, url: current + "-variante" },
    record.specs ?? {}, originals, evidence)["Carga adicional"], undefined);
  assert.equal(applyDocumentedTechnicalEvidence({ ...record, providerId: "gomariz" },
    record.specs ?? {}, originals, evidence)["Carga adicional"], undefined);
});

test("la evidencia documental sin URL unitaria se reutiliza solo con huella histórica completa", () => {
  const documented: Readonly<Record<string, DocumentedTechnicalUnit>> = {
    "6746": {
      fingerprint: unit.fingerprint, brand: unit.brand, model: unit.model,
      categoryKey: unit.categoryKey, title: "Yale MO10E",
      source: "https://example.com/modelo.pdf", specifications: unit.specifications
    }
  };
  const options = { ...evidence, exactTitleAndUrl: false };
  assert.equal(applyDocumentedTechnicalEvidence(record, record.specs ?? {}, documented, options)["Carga adicional"], "1000 kg");
  assert.equal(applyDocumentedTechnicalEvidence({ ...record, longDescription: "Otro contenido" },
    record.specs ?? {}, documented, options)["Carga adicional"], undefined);
  assert.equal(applyDocumentedTechnicalEvidence({ ...record, url: current.replace("/yale/", "/otras/") },
    record.specs ?? {}, documented, options)["Carga adicional"], undefined);
  assert.equal(applyDocumentedTechnicalEvidence({ ...record, brand: "OTRA" },
    record.specs ?? {}, documented, options)["Carga adicional"], undefined);
});
