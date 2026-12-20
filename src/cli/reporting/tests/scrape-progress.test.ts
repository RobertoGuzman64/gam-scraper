import assert from "node:assert/strict";
import { mock } from "node:test";
import test from "node:test";
import { formatCategoryProgress, formatRunSummary, ScrapeConsole } from "../progress/scrape-progress.js";
import { isScrapeMessage } from "../../../contracts/progress.js";
import { LiveStatus } from "../live-status.js";
import type { Summary } from "../../../contracts/scraping.js";

const summary: Summary = {
  startedAt: "2026-10-20T12:00:00.000Z",
  endedAt: "2026-10-20T12:01:25.000Z",
  quality: { status: "complete", reasons: [], published: true },
  totals: {
    categories: 3,
    discoveredProductUrls: 50,
    scrapedProductsRaw: 42,
    scrapedProductsByCategorySum: 42,
    scrapedProducts: 30,
    failures: 0,
    dedupe: {
      withinCategories: { kept: 42, removed: 0, byReason: { reference: 0, serialNumber: 0, canonicalUrl: 0 } },
      globalAll: { kept: 30, removed: 12, byReason: { reference: 12, serialNumber: 0, canonicalUrl: 0 } }
    }
  },
  categories: []
};

test("resumen compacto muestra productos únicos y tiempo de ejecución", () => {
  const lines = formatRunSummary("gam", "storage/scraped/gam", "gam-completo", summary, false);
  assert.match(lines.join("\n"), /GAM \| COMPLETA \| 1m 25s/);
  assert.match(lines.join("\n"), /Fichas leídas: 42 \| Productos únicos: 30/);
  assert.match(lines.join("\n"), /gam-completo-all\.csv/);
});

test("errores extensos se muestran completos junto al diagnóstico", () => {
  const reason = `Paginación fallida: ${"x".repeat(300)} con causa determinante`;
  const blocked: Summary = {
    ...summary,
    quality: { status: "blocked", published: false, reasons: [reason] }
  };
  const lines = formatRunSummary("gam", "storage/scraped/gam", "gam-completo", blocked, true);
  assert.match(lines.join("\n"), /con causa determinante/);
  assert.match(lines.join("\n"), /gam-completo-errors\.json/);
  assert.doesNotMatch(lines.join("\n"), /gam-completo-all\.csv/);
});

test("spinner informa páginas, fichas y tiempo durante el descubrimiento", () => {
  const line = formatCategoryProgress({
    categoryName: "Maquinaria nueva por marcas", position: 15, count: 15, phase: "listing",
    pagesScanned: 28, found: 336, processed: 0, totalProducts: 0, elapsedSeconds: 74, idleSeconds: 2
  }, "/");
  assert.match(line, /\[15\/15\] Maquinaria nueva por marcas \| \/ buscando fichas/);
  assert.match(line, /28 págs\. \| 336 encontradas \| 1m 14s/);
  assert.doesNotMatch(line, /sin novedades/);
});

test("avisa si pasan más de 25 segundos sin novedades", () => {
  const line = formatCategoryProgress({
    categoryName: "Mercaeleva", position: 1, count: 1, phase: "listing",
    pagesScanned: 0, found: 0, processed: 0, totalProducts: 0, elapsedSeconds: 60, idleSeconds: 40
  }, "|");
  assert.match(line, /sin novedades 40s/);
});

test("mantiene contador durante el procesamiento de fichas", () => {
  const line = formatCategoryProgress({
    categoryName: "Elevación", position: 1, count: 15, phase: "products",
    pagesScanned: 10, found: 101, processed: 80, totalProducts: 101, elapsedSeconds: 85, idleSeconds: 0
  }, "-");
  assert.match(line, /80\/101 fichas procesadas \| 1m 25s/);
});


test("el listado muestra la etapa del navegador sin ocultar las páginas encontradas", () => {
  const line = formatCategoryProgress({
    categoryName: "Mercaeleva", position: 1, count: 1, phase: "listing",
    pagesScanned: 2, listingStage: "recorriendo páginas", found: 40,
    processed: 0, totalProducts: 0, elapsedSeconds: 14, idleSeconds: 1
  }, "|");
  assert.match(line, /recorriendo páginas \| 2 págs\. \| 40 encontradas/);
});


test("la velocidad y ETA se calculan solo con duración real de la etapa de fichas", () => {
  const progress = {
    categoryName: "Elevación", position: 1, count: 15, phase: "products" as const,
    pagesScanned: 10, found: 100, processed: 50, totalProducts: 100,
    elapsedSeconds: 240, phaseElapsedSeconds: 60, idleSeconds: 0
  };
  const line = formatCategoryProgress(progress, "", false);
  assert.match(line, /50\/100 fichas procesadas/);
  assert.match(line, /50\.0 fichas\/min/);
  assert.match(line, /ETA aprox\. 1m 0s/);
  assert.doesNotMatch(line, /█|░/);
  assert.doesNotMatch(formatCategoryProgress({ ...progress, phaseElapsedSeconds: 0 }, "", false), /ETA|fichas\/min/);
  assert.doesNotMatch(formatCategoryProgress({ ...progress, processed: 100 }, "", false), /ETA/);
  const { phaseElapsedSeconds: _elapsed, ...withoutPhaseTime } = progress;
  assert.doesNotMatch(formatCategoryProgress(withoutPhaseTime, "", false), /ETA|fichas\/min/);
  assert.doesNotMatch(formatCategoryProgress({ ...progress, phase: "listing" }, "", false), /ETA|fichas\/min/);
});

test("contrato IPC acepta el reloj opcional de etapa y rechaza valores inválidos", () => {
  const progress = {
    categoryName: "Elevación", position: 1, count: 15, phase: "products", pagesScanned: 10,
    found: 100, processed: 50, totalProducts: 100, elapsedSeconds: 240, idleSeconds: 0
  };
  const event = { channel: "equipzilla:scrape", event: { type: "progress", progress } };
  assert.equal(isScrapeMessage(event), true);
  assert.equal(isScrapeMessage({ ...event, event: { type: "progress", progress: { ...progress, phaseElapsedSeconds: 60 } } }), true);
  assert.equal(isScrapeMessage({ ...event, event: { type: "progress", progress: { ...progress, phaseElapsedSeconds: -1 } } }), false);
  assert.equal(isScrapeMessage({ ...event, event: { type: "progress", progress: { ...progress, phaseElapsedSeconds: 1.5 } } }), false);
});

test("paginación Mercaeleva no borra el número descubierto al recibir un evento vacío", () => {
  const lines: string[] = [];
  let now = 1_000_000;
  const date = mock.method(Date, "now", () => now);
  const log = mock.method(console, "log", (value: string) => { lines.push(value); });
  const write = mock.method(process.stdout, "write", (value: string | Uint8Array) => {
    lines.push(typeof value === "string" ? value : value.toString());
    return true;
  });
  try {
    const reporter = new ScrapeConsole("mercaeleva", "storage/scraped/mercaeleva", "mercaeleva", true);
    reporter.beginCategory({ key: "venta", name: "Mercaeleva", url: "https://example.org" }, 1, 1);
    now += 16_000;
    reporter.listingProgress(2, 40, "recorriendo páginas");
    now += 16_000;
    reporter.listingProgress(0, 0, "esperando página");
    reporter.categoriesSaved(1);
  } finally {
    write.mock.restore();
    log.mock.restore();
    date.mock.restore();
  }
  const last = lines.find((line) => line.includes("esperando página"));
  assert.ok(last);
  assert.match(last, /2 págs\. \| 40 encontradas/);
  assert.doesNotMatch(last, /\| 0 encontradas/);
  assert.doesNotMatch(last, /32s \| 32s/);
});

test("la consola no interactiva reduce refrescos y anuncia transiciones sin ANSI", () => {
  const lines: string[] = [];
  let now = 1_000_000;
  const date = mock.method(Date, "now", () => now);
  const log = mock.method(console, "log", (value: string) => { lines.push(value); });
  try {
    const status = new LiveStatus(true);
    status.update("GAM | listado", true, true);
    for (let i = 0; i < 20; i += 1) {
      now += 500;
      status.update(`GAM | ${i} fichas`);
    }
    assert.equal(lines.length, 1);
    status.update("GAM | procesando fichas", true, true);
    assert.equal(lines.length, 2);
    now += 16_000;
    status.update("GAM | 30 fichas");
    assert.equal(lines.length, 3);
    status.stop();
  } finally {
    log.mock.restore();
    date.mock.restore();
  }
  assert.doesNotMatch(lines.join("\n"), /\u001b\[/);
});
