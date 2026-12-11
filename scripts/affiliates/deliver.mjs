import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { stats, work, writeAtomic, writeJson } from "./catalog.mjs";

const columns = [
  "affiliateKey", "productId", "provider", "productName", "country", "city", "origin", "destination",
  "category", "productType", "status", "priority", "subId", "generatedAt", "originalUrl", "affiliateUrl",
  "source", "researchedAt", "relevantPublications", "notes",
];

export function csv(rows) {
  function cell(value) {
    const raw = Array.isArray(value) ? value.join(" | ") : String(value ?? "");
    const text = /^[\s]*[=@+\-\t\r]/.test(raw) ? "'" + raw : raw;
    return '"' + text.replaceAll('"', '""') + '"';
  }
  return [columns.join(","), ...rows.map(row => columns.map(key => cell(row[key])).join(","))].join("\r\n") + "\r\n";
}

export function asText(rows) {
  return rows.map(item => [
    item.productName + " (" + item.provider + ")", item.affiliateKey,
    [item.origin, item.destination].filter(Boolean).join(" → "),
    item.category, item.status, item.subId, item.originalUrl, item.affiliateUrl,
    item.relevantPublications.join(", "), item.notes,
  ].filter(Boolean).join("\n")).join("\n\n") + "\n";
}

function asMarkdown(records, publications) {
  const clean = value => String(value).replaceAll("|", "\\|");
  const names = items => items.length ? items.slice(0, 3).map(item => clean(item.productName + " (" + item.provider + ")")).join("<br>") : "—";
  const lines = [
    "# Coverage for the next twenty guides", "",
    "Commercial readiness is a drafting signal based on an exact primary offer or a usable primary search where applicable. Review offers, operating hours and booking conditions before publication.",
    "",
    "| Guide | Products | Existing | Generated | Linked providers | Primary decision and available options | Alternatives | Pending links | Commercial readiness |",
    "| --- | ---: | ---: | ---: | ---: | --- | --- | ---: | --- |",
  ];
  for (const pub of publications) {
    const rows = records.filter(item => item.relevantPublications.includes(pub.id) && !["widget"].includes(item.productType));
    const usable = rows.filter(item => item.affiliateUrl);
    const primary = usable.filter(item => item.priority === "primary");
    const secondary = usable.filter(item => item.priority !== "primary");
    const counts = stats(rows);
    const available = new Set(usable.map(item => item.provider)).size;
    const ready = pub.ready ?? (primary.length ? "Yes, verify the exact offer and date" : "Needs a primary affiliate");
    lines.push("| " + [
      pub.title, counts.products, counts.byStatus.EXISTING ?? 0, counts.byStatus.GENERATED ?? 0, available,
      clean(pub.primary) + "<br>" + names(primary), clean(pub.alternative) + "<br>" + names(secondary),
      counts.pendingLinks, clean(ready),
    ].join(" | ") + " |");
  }
  return lines.join("\n") + "\n";
}

export async function makePanel(records, meta) {
  const [template, js] = await Promise.all(["panel.html", "panel.js"].map(name => readFile(new URL(name, import.meta.url), "utf8")));
  const payload = JSON.stringify({ records: records.map(({ placements, approvedAlternates, ...item }) => ({
    ...item, approvedAlternates,
  })), publications: meta.publications, columns }).replaceAll("<", "\\u003c");
  return template.replace("<!-- CATALOG_DATA -->", () => payload).replace("/* PANEL_SCRIPT */", () => js);
}

export async function deliver(command, records, meta, values) {
  const output = (name) => resolve(values.output ?? join(work, name));
  let path;
  switch (command) {
    case "panel":
      path = output("affiliate-catalog.html");
      await writeAtomic(path, await makePanel(records, meta));
      break;
    case "coverage":
      path = output("coverage.md");
      await writeAtomic(path, asMarkdown(records, meta.publications));
      break;
    case "backup":
      path = output("catalog-backup.json");
      await writeJson(path, { version: 1, ...meta, records });
      break;
    case "export": {
      const format = values.format || "json";
      if (!["json", "csv", "text"].includes(format)) throw new Error("Export format must be json, csv or text");
      path = output("affiliate-catalog." + (format === "text" ? "txt" : format));
      if (format === "json") await writeJson(path, records);
      else await writeAtomic(path, format === "csv" ? "\uFEFF" + csv(records) : asText(records));
      break;
    }
  }
  console.log(path);
}
