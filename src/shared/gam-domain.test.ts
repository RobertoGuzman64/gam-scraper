import assert from "node:assert/strict";
import test from "node:test";
import {
  GAM_CANONICAL_HOSTNAME,
  GAM_HOSTNAMES,
  GAM_LEGACY_HOSTNAME,
  gamUrl,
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
