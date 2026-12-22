import assert from "node:assert/strict";
import test from "node:test";
import { readPortableOriginal } from "../../../infrastructure/filesystem/catalog/originals/portable-original.js";
import { recoverGamVerifiedElectricDriveSpec } from "./verified-electric-drive-evidence.js";

const original = await readPortableOriginal(process.cwd(), "gam");
const source = original.products.find((product) => product.reference === "6077");
assert.ok(source);

test("la evidencia eléctrica histórica conserva su huella al migrar exclusivamente el dominio GAM", () => {
  assert.equal(recoverGamVerifiedElectricDriveSpec(source).Motorización, "Eléctrico");
  assert.equal(recoverGamVerifiedElectricDriveSpec({ ...source, url: source.url.replace("online.gamsoluciones.com", "online.gamrentals.com") }).Motorización, "Eléctrico");
});

test("la evidencia eléctrica no admite cambios adicionales de procedencia o contenido", () => {
  for (const product of [
    { ...source, url: source.url.replace("/es/", "/en/") },
    { ...source, url: source.url.replace("online.gamsoluciones.com", "example.com") },
    { ...source, title: `${source.title} - variante` },
    { ...source, longDescription: `${source.longDescription} - variante` },
    { ...source, model: "OTRO" },
    { ...source, providerId: "gomariz" }
  ]) {
    assert.equal(recoverGamVerifiedElectricDriveSpec(product).Motorización, undefined);
  }
  assert.equal(recoverGamVerifiedElectricDriveSpec({ ...source, specs: { ...source.specs, Motorización: "Diésel" } }).Motorización, "Diésel");
});
