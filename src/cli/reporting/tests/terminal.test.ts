import assert from "node:assert/strict";
import { mock } from "node:test";
import test from "node:test";
import { BatchConsole } from "../progress/batch-progress.js";
import type { ProviderRun } from "../../../contracts/batch-report.js";
import { formatCommandColumns, formatHeader, formatProgressBar, formatReportLine, formatStatus, supportsTerminalColor, supportsAnimation, printCommandHeader, printCommandProvider, printCommandResult, printCommandSection } from "../terminal.js";

test("estados semánticos mantienen texto legible en salidas sin color", () => {
  assert.equal(formatStatus("PASS", "Entrega verificada", false), "PASS | Entrega verificada");
  assert.equal(formatStatus("WARN", "Acreditación pendiente", false), "WARN | Acreditación pendiente");
  assert.equal(formatStatus("FAIL", "Error de integridad", false), "FAIL | Error de integridad");
  assert.equal(formatStatus("RUN", "Extrayendo", false), "RUN | Extrayendo");
  assert.equal(formatHeader("ESTADO", false), "◆ EQUIPZILLA / ESTADO");
});

test("aplica verde amarillo rojo y cian únicamente cuando está permitido", () => {
  assert.match(formatStatus("PASS", "ok", true), /\u001b\[32mPASS\u001b\[0m/);
  assert.match(formatStatus("WARN", "revisar", true), /\u001b\[33mWARN\u001b\[0m/);
  assert.match(formatStatus("FAIL", "error", true), /\u001b\[31mFAIL\u001b\[0m/);
  assert.match(formatStatus("RUN", "progreso", true), /\u001b\[36mRUN\u001b\[0m/);
  assert.doesNotMatch(formatStatus("PASS", "ok", false), /\u001b/);
});

test("respeta CI, NO_COLOR y terminal no interactiva", () => {
  const env: NodeJS.ProcessEnv = { TERM: "xterm-256color" };
  assert.equal(supportsTerminalColor({ isTTY: false }, "linux", env), false);
  assert.equal(supportsTerminalColor({ isTTY: true }, "linux", env), true);
  assert.equal(supportsTerminalColor({ isTTY: true }, "linux", { ...env, NO_COLOR: "1" }), false);
  assert.equal(supportsAnimation({ isTTY: true }, "linux", { ...env, NO_COLOR: "1" }), false);
  assert.equal(supportsTerminalColor({ isTTY: true }, "linux", { ...env, CI: "true" }), false);
  assert.equal(supportsAnimation({ isTTY: true }, "linux", { ...env, CI: "true" }), false);
  assert.equal(supportsTerminalColor({ isTTY: true }, "linux", { ...env, TERM: "dumb" }), false);
  assert.equal(supportsAnimation({ isTTY: true }, "linux", { ...env, TERM: "dumb" }), false);
});

test("solo muestra progreso con denominador real y límites válidos", () => {
  assert.equal(formatProgressBar(1, 3, 6), "[██░░░░] 1/3");
  assert.equal(formatProgressBar(3, 3, 6), "[██████] 3/3");
  assert.equal(formatProgressBar(0, 0), "");
  assert.equal(formatProgressBar(4, 3), "");
  assert.equal(formatProgressBar(-1, 3), "");
});

test("presentación individual colorea estados acreditados y rutas sin alterar el contenido", () => {
  const published = formatReportLine("ENTREGA INDIVIDUAL | GAM | PUBLISHED", true);
  assert.match(published, /\u001b\[36mENTREGA INDIVIDUAL\u001b\[0m/);
  assert.match(published, /\u001b\[32mPUBLISHED\u001b\[0m/);
  assert.equal(published.replace(/\u001b\[[0-9;]*m/g, ""), "ENTREGA INDIVIDUAL | GAM | PUBLISHED");
  const zip = formatReportLine("  ZIP verificado: C:\\Users\\Test\\Desktop\\equipzilla-gam.zip", true);
  assert.match(zip, /\u001b\[32mZIP verificado\u001b\[0m/);
  assert.match(zip, /equipzilla-gam\.zip$/);
});

test("se distinguen las incidencias reales y los ceros sin pintar rutas ni evidencias", () => {
  const metrics = formatReportLine("  Productos: 983 | Calidad ready: 981 | Calidad review: 2 | Fallos: 0", true);
  assert.match(metrics, /\u001b\[32m981\u001b\[0m/);
  assert.match(metrics, /\u001b\[33m2\u001b\[0m/);
  assert.match(metrics, /\u001b\[32m0\u001b\[0m/);
  const empty = formatReportLine("  Publicables: 0 | Excluidas: 5", true);
  assert.match(empty, /\u001b\[33m0\u001b\[0m/);
  const evidence = "  Evidencia: https://example.org/ficha?review=1&ready=0";
  assert.equal(formatReportLine(evidence, true).replace(/\u001b\[[0-9;]*m/g, ""), evidence);
  const urlWithPipes = "  Fuente: https://example.org/a | b?review=1";
  assert.equal(formatReportLine(urlWithPipes, true).replace(/\u001b\[[0-9;]*m/g, ""), urlWithPipes);
});

test("aprobación y decisiones pendientes usan colores semánticos", () => {
  assert.match(formatReportLine("ACREDITACIÓN INDIVIDUAL | GAM | PENDIENTE", true), /\u001b\[33mPENDIENTE\u001b\[0m/);
  assert.match(formatReportLine("ACREDITACIÓN INDIVIDUAL | GAM | APROBADA", true), /\u001b\[32mAPROBADA\u001b\[0m/);
  assert.match(formatReportLine("  Decisiones válidas: 5/5", true), /\u001b\[32m5\/5\u001b\[0m/);
  assert.match(formatReportLine("  Decisiones válidas: 3/5", true), /\u001b\[33m3\/5\u001b\[0m/);
  assert.match(formatReportLine("PROVEEDORES", true), /\u001b\[36mPROVEEDORES\u001b\[0m/);
});

test("sin TTY o color activo el contenido es exactamente el mismo", () => {
  const example = "ENTREGA INDIVIDUAL | GAM | VERIFIED\n  Publicables: 978 | Excluidas: 5\n  JSON: C:\\gam\\publicable.json";
  assert.equal(formatReportLine(example, false), example);
  const json = '{ "long description": "A | PENDIENTE | B", "review": 2 }';
  assert.equal(formatReportLine(json, true), json);
  assert.equal(formatReportLine(formatStatus("PASS", "Completado", true), true), formatStatus("PASS", "Completado", true));
});

test("distingue activación, candidata verificada y retención pendiente en color y sin ANSI", () => {
  assert.match(formatReportLine("PUBLICACIÓN | GAM | ACTIVADA", true), /\u001b\[32mACTIVADA\u001b\[0m/);
  assert.match(formatReportLine("PUBLICACIÓN | GAM | CANDIDATA VERIFICADA", true), /\u001b\[32mCANDIDATA VERIFICADA\u001b\[0m/);
  assert.match(formatReportLine("PUBLICACIÓN | GAM | RETENCIÓN PENDIENTE", true), /\u001b\[33mRETENCIÓN PENDIENTE\u001b\[0m/);
  assert.equal(formatReportLine("PUBLICACIÓN | GAM | RETENCIÓN PENDIENTE", false), "PUBLICACIÓN | GAM | RETENCIÓN PENDIENTE");
});

test("los bloques terminales son legibles sin TTY ni color y conservan cierre explícito", () => {
  const lines: string[] = [];
  const log = mock.method(console, "log", (message: string) => { lines.push(message); });
  const write = mock.method(process.stdout, "write", (message: string | Uint8Array) => {
    lines.push(typeof message === "string" ? message.trimEnd() : message.toString().trimEnd());
    return true;
  });
  try {
    printCommandHeader("PUBLICACIÓN", true);
    printCommandProvider("mercaeleva", "221 publicadas");
    printCommandSection("AUDITORÍA POSTERIOR");
    printCommandResult("Revisión técnica pendiente", "WARN");
  } finally {
    write.mock.restore();
    log.mock.restore();
  }
  const output = lines.join("\n").replace(/\u001b\[[0-9;]*m/g, "");
  assert.ok(output.startsWith("\n◆ EQUIPZILLA"));
  assert.match(output, /SIMULACIÓN · SIN ESCRITURAS/);
  assert.match(output, /\n\n  MERCAELEVA  221 publicadas\n\nAUDITORÍA POSTERIOR\n\nRESULTADO\nWARN \| Revisión técnica pendiente/);
});


test("Windows clásico, terminal moderna y captura no interactiva distinguen color y animación", () => {
  const env: NodeJS.ProcessEnv = { TERM: "xterm-256color" };
  assert.equal(supportsAnimation({ isTTY: true }, "win32", env), false);
  assert.equal(supportsTerminalColor({ isTTY: true }, "win32", env), true);
  assert.equal(supportsTerminalColor({ isTTY: true }, "win32", { ...env, NO_COLOR: "1" }), false);
  assert.equal(supportsTerminalColor({ isTTY: true }, "win32", { ...env, FORCE_COLOR: "0" }), false);
  assert.match(formatStatus("PASS", "correcto", supportsTerminalColor({ isTTY: true }, "win32", env)), /\u001b\[32mPASS\u001b\[0m/);
  assert.equal(supportsAnimation({ isTTY: true }, "win32", { ...env, WT_SESSION: "terminal" }), true);
  assert.equal(supportsAnimation({ isTTY: true }, "win32", { ...env, TERM_PROGRAM: "vscode" }), true);
  assert.equal(supportsAnimation({ isTTY: true }, "win32", { ...env, ConEmuANSI: "ON" }), true);
  assert.equal(supportsAnimation({ isTTY: true }, "linux", env), true);
  assert.equal(supportsAnimation({ isTTY: false }, "win32", { ...env, WT_SESSION: "terminal" }), false);
  assert.equal(supportsTerminalColor({ isTTY: true }, "linux", { ...env, NO_COLOR: "1" }), false);
  assert.equal(supportsAnimation({ isTTY: true }, "linux", { ...env, FORCE_COLOR: "0" }), false);
});


test("el lote muestra el contador de proveedores sin barras ni anuncios duplicados", () => {
  const lines: string[] = [];
  const log = mock.method(console, "log", (message: string) => { lines.push(message); });
  const write = mock.method(process.stdout, "write", (message: string | Uint8Array) => {
    lines.push(typeof message === "string" ? message : message.toString());
    return true;
  });
  try {
    const batch = new BatchConsole();
    batch.start("salida", 3);
    batch.begin("gam", 1, 3);
    const result: ProviderRun = {
      providerId: "gam", status: "complete", startedAt: "2026-01-01T00:00:00Z",
      endedAt: "2026-01-01T00:00:04Z", durationMs: 4000, outputDir: "salida",
      outputPrefix: "gam", logFile: "log", summaryFile: "resumen", changesFile: "cambios", products: 983
    };
    batch.end(result);
  } finally {
    write.mock.restore();
    log.mock.restore();
  }
  const output = lines.join("\n").replace(/\u001b\[[0-9;]*m/g, "");
  assert.match(output, /GAM \| 1\/3 proveedores \| iniciando scraper/);
  assert.match(output, /PASS \| GAM \| 983 productos \| 4s \| 1\/3/);
  assert.doesNotMatch(output, /█|░/);
  assert.equal((output.match(/iniciando scraper/g) ?? []).length, 1);
});


test("las columnas se ajustan al contenido sin truncar cifras ni introducir códigos ANSI", () => {
  const rows = [["976 publicables", "1 excluida", "cambios 225"], ["12000 publicables", "10 excluidas", "cambios 0"]];
  const aligned = formatCommandColumns(rows);
  assert.deepEqual(aligned, ["  976 publicables ·   1 excluida · cambios 225", "12000 publicables · 10 excluidas ·   cambios 0"]);
  assert.equal(aligned[0]?.indexOf(" · "), aligned[1]?.indexOf(" · "));
  assert.deepEqual(formatCommandColumns([]), []);
  assert.deepEqual(formatCommandColumns([[], ["1 ready"]]), ["", "1 ready"]);
  assert.doesNotMatch(aligned.join("\n"), /\u001b/);
});


test("lote anuncia una vez las etapas de listado y procesamiento sin barras en salida redirigida", () => {
  const lines: string[] = [];
  const log = mock.method(console, "log", (value: string) => { lines.push(value); });
  const write = mock.method(process.stdout, "write", (value: string | Uint8Array) => {
    lines.push(typeof value === "string" ? value : value.toString());
    return true;
  });
  try {
    const batch = new BatchConsole();
    batch.begin("gam", 1, 1);
    batch.progress("gam", { type: "progress", progress: {
      categoryName: "Elevación", position: 1, count: 15, phase: "listing",
      pagesScanned: 2, found: 30, processed: 0, totalProducts: 0,
      elapsedSeconds: 8, idleSeconds: 0
    } });
    batch.progress("gam", { type: "progress", progress: {
      categoryName: "Elevación", position: 1, count: 15, phase: "listing",
      pagesScanned: 3, found: 45, processed: 0, totalProducts: 0,
      elapsedSeconds: 9, idleSeconds: 0
    } });
    batch.progress("gam", { type: "progress", progress: {
      categoryName: "Elevación", position: 1, count: 15, phase: "products",
      pagesScanned: 3, found: 45, processed: 0, totalProducts: 45,
      elapsedSeconds: 10, phaseElapsedSeconds: 0, idleSeconds: 0
    } });
    batch.stop();
  } finally {
    write.mock.restore();
    log.mock.restore();
  }
  const output = lines.join("\n").replace(/\u001b\[[0-9;]*m/g, "");
  assert.equal((output.match(/2 págs\./g) ?? []).length, 1);
  assert.equal((output.match(/0\/45 fichas procesadas/g) ?? []).length, 1);
  assert.doesNotMatch(output, /3 págs\.|█|░|ETA/);
});
