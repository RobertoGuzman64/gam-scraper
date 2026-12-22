import assert from "node:assert/strict";
import test from "node:test";
import {
  GAM_CANONICAL_HOSTNAME,
  GAM_HOSTNAMES,
  GAM_LEGACY_HOSTNAME,
  gamUrl,
  isGamDomainMigration,
  matchesGamSourceUrl,
  legacyGamSourceUrl,
  isGamProductRouteMigration,
  isGamHostname,
  isGamHttpsUrl,
  isGamSpanishUrl,
  isGamUrlPathPrefix
} from "./gam-domain.js";

test("GAM: reconoce el dominio vigente y el legado sin aceptar hosts ajenos", () => {
  assert.deepEqual(GAM_HOSTNAMES, [GAM_CANONICAL_HOSTNAME, GAM_LEGACY_HOSTNAME]);
  assert.equal(isGamHostname("online.gamsoluciones.com"), true);
  assert.equal(isGamHostname("online.gamrentals.com"), true);
  assert.equal(isGamHostname("example.com"), false);
  assert.equal(isGamHostname("online.gamsoluciones.com.example.com"), false);
});

test("GAM: las utilidades de URL mantienen HTTPS y la ruta como condiciones independientes", () => {
  const current = "https://online.gamsoluciones.com/es/yale/6746-preparapedidos-yale-mo10e";
  const legacy = "https://online.gamrentals.com/es/yale/6746-preparapedidos-yale-mo10e";
  assert.equal(gamUrl(current)?.hostname, GAM_CANONICAL_HOSTNAME);
  assert.equal(gamUrl(legacy)?.hostname, GAM_LEGACY_HOSTNAME);
  assert.equal(isGamHttpsUrl(current), true);
  assert.equal(isGamHttpsUrl(legacy), true);
  assert.equal(isGamSpanishUrl(current), true);
  assert.equal(isGamUrlPathPrefix(current, "/es/yale/6746-"), true);
  assert.equal(isGamHttpsUrl(current.replace("https:", "http:")), false);
  assert.equal(isGamHttpsUrl(current.replace("online.gamsoluciones.com", "example.com")), false);
  assert.equal(isGamHttpsUrl(current.replace("https://", "https://user@")), false);
  assert.equal(isGamHttpsUrl(current.replace("online.gamsoluciones.com", "online.gamsoluciones.com:444")), false);
});

test("GAM: acredita el cambio de host y separa una migración de ruta de un origen distinto", () => {
  const old = "https://online.gamrentals.com/es/carretillas-nuevas/6746-yale-mo10e";
  const current = "https://online.gamsoluciones.com/es/carretillas-nuevas/6746-yale-mo10e";
  const moved = "https://online.gamsoluciones.com/es/yale/6746-yale-mo10e";
  assert.equal(isGamDomainMigration(old, current), true);
  assert.equal(isGamDomainMigration(old, moved), false);
  assert.equal(isGamProductRouteMigration(old, current, "6746"), true);
  assert.equal(isGamProductRouteMigration(old, moved, "6746"), true);
  assert.equal(isGamProductRouteMigration(old, moved, "6747"), false);
  assert.equal(isGamProductRouteMigration(old, "https://online.gamsoluciones.com/es/yale/6746-otro-modelo", "6746"), true);
  assert.equal(isGamProductRouteMigration(old, "https://example.com/es/yale/6746-yale-mo10e", "6746"), false);
  assert.equal(isGamProductRouteMigration(old, "http://online.gamsoluciones.com/es/yale/6746-yale-mo10e", "6746"), false);
  assert.equal(isGamProductRouteMigration(old, "https://online.gamsoluciones.com/es/yale/9999-yale-mo10e", "6746"), false);
  assert.equal(isGamDomainMigration(current, old), false);
  assert.equal(isGamDomainMigration(old, `${current}?variant=other`), false);
  assert.equal(isGamProductRouteMigration(old, `${current}?variant=other`, "6746"), false);
});

test("GAM: las evidencias históricas solo se reutilizan con cambio exclusivo de dominio", () => {
  const legacy = "https://online.gamrentals.com/es/tennant/4023-bca-s7";
  const current = "https://online.gamsoluciones.com/es/tennant/4023-bca-s7";
  assert.equal(matchesGamSourceUrl(legacy, legacy), true);
  assert.equal(matchesGamSourceUrl(current, legacy), true);
  assert.equal(matchesGamSourceUrl(legacy, current), false);
  assert.equal(matchesGamSourceUrl(current.replace("/tennant/", "/barredoras/"), legacy), false);
  assert.equal(matchesGamSourceUrl(`${current}?edition=2`, legacy), false);
  assert.equal(matchesGamSourceUrl(current.replace("online.gamsoluciones.com", "example.com"), legacy), false);
  assert.equal(matchesGamSourceUrl(current.replace("https:", "http:"), legacy), false);
  assert.equal(legacyGamSourceUrl(current), legacy);
  assert.equal(legacyGamSourceUrl(legacy), null);
  assert.equal(legacyGamSourceUrl(current.replace("https:", "http:")), null);
});
