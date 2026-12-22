import assert from "node:assert/strict";
import test from "node:test";
import type { ProductRecord } from "../../../contracts/catalog.js";
import { editorialLegacyGamSource, editorialSourceDigest } from "../../../infrastructure/filesystem/editorial-knowledge.js";
import { selectIdentityOverrideKnowledge, selectUnitKnowledge } from "./editorial-knowledge.js";
import type { EditorialKnowledge, EditorialUnitIdentity } from "./editorial-knowledge.js";

const source: ProductRecord = {
  providerId: "gam", reference: "6746", externalReference: "MO10E",
  categoryKey: "carretillas-nuevas", categoryName: "Carretillas nuevas",
  url: "https://online.gamsoluciones.com/es/yale/6746-preparapedidos-yale-mo10e",
  title: "Yale MO10E", shortDescription: null, longDescription: "Equipo con carga de 1000 kg",
  price: null, brand: "YALE", model: "MO10E", year: null, location: null, country: null,
  horometer: null, serialNumber: null, image: null, condition: "Nuevo",
  specs: { Marca: "YALE", Modelo: "MO10E" }
};

const migrated = editorialLegacyGamSource(source);
const identity: EditorialUnitIdentity = {
  key: "gam:6746", sourceUrl: source.url, brand: "YALE", model: "MO10E"
};

const knowledge: EditorialKnowledge = {
  units: new Map([["gam:6746", [{
    key: "gam:6746", brand: "YALE", model: "MO10E",
    sourceUrl: migrated?.sourceUrl ?? "", sourceDigest: migrated?.sourceDigest ?? "",
    short: "Preparapedidos Yale MO10E", general: null, title: null,
    priority: 1, identityOverride: true
  }]]]),
  models: new Map(), families: {}, modelRules: new Map(), technicalReferences: new Map()
};

test("el conocimiento unitario GAM exige el digest histórico íntegro y el dominio correcto", () => {
  assert.ok(migrated);
  const currentDigest = editorialSourceDigest(source);
  assert.equal(selectUnitKnowledge(identity, knowledge, currentDigest).short, null);
  assert.equal(selectUnitKnowledge(identity, knowledge, currentDigest, migrated).short, "Preparapedidos Yale MO10E");
  assert.equal(selectIdentityOverrideKnowledge(identity, knowledge, currentDigest, migrated)?.short,
    "Preparapedidos Yale MO10E");
  const historical = knowledge.units.get(identity.key)?.[0];
  assert.ok(historical);
  const withCurrent: EditorialKnowledge = {
    ...knowledge, units: new Map([[identity.key, [{ ...historical, sourceUrl: identity.sourceUrl,
      sourceDigest: currentDigest, short: "Conocimiento actual", priority: 2 }, historical]]])
  };
  assert.equal(selectUnitKnowledge(identity, withCurrent, currentDigest, migrated).short, "Conocimiento actual");
  const modified = editorialLegacyGamSource({ ...source, longDescription: "Otro equipo" });
  assert.equal(selectUnitKnowledge(identity, knowledge, currentDigest, modified).short, null);
  const anotherPath = editorialLegacyGamSource({ ...source,
    url: "https://online.gamsoluciones.com/es/yale/6746-otro-producto" });
  assert.equal(selectUnitKnowledge(identity, knowledge, currentDigest, anotherPath).short, null);
  assert.equal(editorialLegacyGamSource({ ...source, providerId: "gomariz" }), null);
});
