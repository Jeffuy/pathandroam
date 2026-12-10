import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { readJson } from "./data.mjs";

const escape = value => String(value ?? "Sin datos").replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const decimal = new Intl.NumberFormat("es", { maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("es", { style: "percent", maximumFractionDigits: 2 });
const number = value => value == null ? null : decimal.format(value);
const rate = value => value == null ? null : percent.format(value);
const covered = metric => metric?.value != null ? number(metric.value)
  : metric?.observed != null ? number(metric.observed) + " parciales (" + metric.coveredDays + "/" + metric.expectedDays + " días)" : null;
const table = (caption, columns, rows) => '<div class="scroll" tabindex="0" role="region" aria-label="' + escape(caption) +
  '"><table><caption>' + escape(caption) + '</caption><thead><tr>' + columns.map(label =>
    '<th scope="col">' + escape(label) + '</th>').join("") + '</tr></thead><tbody>' +
  (rows.length ? rows.map(row => '<tr>' + row.map((cell, index) => {
    const tag = index ? "td" : "th";
    return "<" + tag + (index ? "" : ' scope="row"') + (cell == null ? ' class="missing"' : '') + ">" +
      escape(cell) + "</" + tag + ">";
  }).join("") + '</tr>').join("") : '<tr><td class="missing" colspan="' + columns.length + '">Sin datos</td></tr>') + '</tbody></table></div>';

const seoCells = metrics => [covered(metrics.clicks), covered(metrics.impressions), rate(metrics.ctr), number(metrics.position)];
const trafficCells = metrics => [covered(metrics.sessions), covered(metrics.users), covered(metrics.pageviews), rate(metrics.engagementRate)];
const affiliateCells = metrics => [covered(metrics.affiliateClicks), covered(metrics.ctaImpressions),
  rate(metrics.commercialCtr), covered(metrics.widgetImpressions)];
const seoHeaders = ["Clics", "Impresiones", "CTR", "Posición ponderada"];
const trafficHeaders = ["Sesiones", "Usuarios activos", "Vistas", "Interacción"];
const affiliateHeaders = ["Clics afiliados", "Impresiones CTA", "Clics / exposición", "Impresiones widget"];

export function dashboard(report, { health, index, revenue } = {}) {
  if (revenue) assert.equal(report.synthetic, revenue.synthetic, "Fixture and production reports are separate");
  const section = (id, heading, content) => '<section id="' + id + '"><h2>' + heading + '</h2>' + content + '</section>';
  const names = [["seo", "SEO"], ["analytics", "Analytics"], ["commerce", "Monetización"], ["publications", "Publicaciones"]];
  const indexFor = url => index?.results?.[url];
  const publicationRows = report.pages.map(page => [
    page.title, new URL(page.url).pathname, page.country, page.city, page.clusters.join(", "),
    page.publishedAt, page.updatedAt, page.ageDays,
    page.firstImpression?.date ? page.firstImpression.date + (page.firstImpression.exactWithinArchive ? "" : " · observada") : null,
    page.firstClick?.date ? page.firstClick.date + (page.firstClick.exactWithinArchive ? "" : " · observado") : null,
    indexFor(page.url)?.status, indexFor(page.url)?.checkedAt,
  ]);
  const periods = report.periods.flatMap(period => [
    [period.days + " días · actual", ...seoCells(period.current)],
    [period.days + " días · anterior", ...seoCells(period.previous)],
  ]);
  const signalRows = [
    ...(report.signals.growingImpressions || []).map(x => ["Impresiones en crecimiento", x.url, number(x.absolute) + " más"]),
    ...(report.signals.nearPageOne || []).map(x => ["Cerca de primera página", x.url, x.query + " · posición " + number(x.position)]),
    ...(report.signals.lowCtr || []).map(x => ["CTR por revisar", x.url, x.query + " · referencia " + rate(x.expected)]),
    ...(report.signals.overlappingQueries || []).map(x => ["Solapamiento de consulta", x.urls.join(", "), x.query]),
    ...(report.signals.exposedWithoutClicks || []).map(url => ["Exposiciones sin clics registrados", url, "Al menos 100 vistas y 100 impresiones de CTA"]),
  ];
  const seo = table("Comparación con el día anterior y con períodos equivalentes", ["Período", ...seoHeaders], periods) +
    table("Señales por revisar", ["Señal", "Página", "Evidencia"], signalRows) +
    table("Sitemap y HTML", ["Estado", "Ruta", "Hallazgo"], health?.findings.map(issue =>
      [issue.severity, issue.route, issue.code]) || []) +
    (health ? '<p>' + escape(health.coverage.pagesChecked) + ' páginas comprobadas. Sitemap ' +
      (health.sitemapComplete ? 'verificado' : 'incompleto') + '.</p>' : '');
  const analytics = table("Tráfico del sitio", ["Período", ...trafficHeaders],
    report.periods.map(period => [period.days + " días", ...trafficCells(period.analytics)])) +
    Object.entries(report.analyticsBreakdowns).map(([field, entries]) => table(
      { channels: "Canales", sources: "Fuentes y medios", countries: "Países de visitantes", landings: "Páginas de entrada" }[field],
      ["Segmento", ...trafficHeaders], entries.map(row => [row.key, ...trafficCells(row.metrics)]))).join("");
  const commerce = table("Eventos afiliados, 28 días", ["Período", ...affiliateHeaders],
    [["Total", ...affiliateCells(report.affiliateTotals)]]) +
    table("Detalle por página, oferta, dispositivo y canal", ["Página", "Proveedor", "Producto", "Servicio", "Ubicación", "Posición",
      "Dispositivo", "Canal", ...affiliateHeaders], report.affiliateBreakdowns.map(row => [
      row.url, row.provider, row.productKey, row.service, row.placement, row.position, row.device, row.channel, ...affiliateCells(row.metrics),
    ])) +
    '<p>La relación clics / exposición compara eventos del mismo segmento. Una reserva y un pago necesitan evidencia del proveedor.</p>' +
    table("Reservas observadas por programa", ["Campaña", "Moneda", "Reservas", "Pendientes", "Confirmadas", "Canceladas",
      "Comisión pendiente", "Comisión confirmada", "Comisión pagada"], (revenue?.byProgram || []).map(row => [
      row.campaignId, row.currency, row.bookingsObserved, row.pendingObserved, row.confirmedObserved,
      row.cancelledObserved, row.pendingCommission, row.confirmedCommission, row.disbursedCommission,
    ])) +
    table("Reservas con atribución verificable", ["Página", "Producto", "Campaña", "Moneda", "Confirmadas"],
      (revenue?.byAttributedPage || []).map(row => [row.url, row.productKey, row.campaignId, row.currency, row.confirmedObserved]));
  const publications = table("Inventario editorial", ["Guía", "Ruta", "País", "Ciudad", "Clústeres", "Publicada", "Última edición",
    "Días", "Primera impresión", "Primer clic", "Índice de Google", "Consultado"], publicationRows) +
    table("Cohortes de 7, 14, 30, 60 y 90 días", ["Guía", "Ventana", "Estado", ...seoHeaders, "Sesiones de entrada", "Vistas",
      ...affiliateHeaders], report.pages.flatMap(page => page.windows.map(window => [
      page.title, window.days, window.elapsed ? "Transcurrida" : "En curso", ...seoCells(window.search),
      covered(window.landing.sessions), covered(window.views.pageviews), ...affiliateCells(window.affiliates),
    ]))) +
    table("Clústeres, 28 días", ["Clúster", "Guías", ...seoHeaders, ...affiliateHeaders], report.clusters.map(row =>
      [row.cluster, row.pages, ...seoCells(row.search), ...affiliateCells(row.affiliate)]));
  return '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>Path &amp; Roam | Seguimiento de crecimiento</title><style>' +
    ':root{color-scheme:light;font:17px/1.5 system-ui;color:#222a24;background:#f4f2eb}body{max-width:1280px;margin:auto;padding:2rem 1rem}' +
    'h1,h2{font-family:Georgia,serif;color:#203b30;line-height:1.13}h1{font-size:clamp(2rem,4vw,4rem);margin:.4em 0}' +
    'section{margin:2.5rem 0}nav{display:flex;gap:1rem;flex-wrap:wrap}a{color:#254c3d}a:focus-visible,.scroll:focus-visible{outline:2px solid #995132}' +
    '.scroll{overflow:auto;background:#fff;border:1px solid #dad8cc;border-radius:.6rem;margin:1rem 0}table{border-collapse:collapse;width:100%;font-size:.875rem}' +
    'caption{text-align:left;font-weight:700;padding:.75rem 1rem}th,td{text-align:left;padding:.6rem 1rem;border-top:1px solid #e6e3da;vertical-align:top}' +
    'thead{background:#e8eee8}.missing{color:#5d645e;font-style:italic}tbody th{font-weight:550;min-width:9rem;overflow-wrap:anywhere}' +
    '</style><body><header><p>Path &amp; Roam</p><h1>Seguimiento de crecimiento</h1><p>Corte ' + escape(report.asOf) +
    (report.synthetic ? ' · Datos sintéticos de prueba' : '') + '</p><nav aria-label="Secciones">' +
    names.map(([id, label]) => '<a href="#' + id + '">' + label + '</a>').join("") +
    '</nav></header><main><p>Un cero requiere datos completos. Los valores ausentes y parciales se indican en cada tabla.</p>' +
    section("seo", "SEO", seo) + section("analytics", "Analytics", analytics) +
    section("commerce", "Monetización", commerce) + section("publications", "Publicaciones", publications) +
    '</main></body></html>';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({ options: {
    report: { type: "string" }, revenue: { type: "string" }, http: { type: "string" }, index: { type: "string" },
    output: { type: "string" },
  } });
  assert.ok(values.report && values.output, "Use --report FILE --output FILE [--revenue FILE] [--http FILE] [--index FILE]");
  const optional = file => file ? readJson(file) : null;
  const [report, revenue, health, index] = await Promise.all([
    readJson(values.report), optional(values.revenue), optional(values.http), optional(values.index),
  ]);
  await mkdir(path.dirname(values.output), { recursive: true });
  await writeFile(values.output, dashboard(report, { revenue, health, index }));
}
