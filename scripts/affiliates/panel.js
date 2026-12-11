/* global document, navigator, Blob, URL, setTimeout */
const { records, publications, columns } = JSON.parse(document.getElementById("catalog").textContent);
const titles = new Map(publications.map(pub => [pub.id, pub.title]));
const filterFields = [
  ["country", "Country"], ["city", "City"], ["provider", "Provider"], ["category", "Category"],
  ["status", "Status"], ["relevantPublications", "Guide"],
];
const filters = document.getElementById("filters");
const results = document.getElementById("results");
const feedback = document.getElementById("feedback");
const manualCopy = document.getElementById("manual-copy");
const query = document.getElementById("query");

function append(parent, tag, text) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  parent.append(element);
  return element;
}

const controls = filterFields.map(([key, title]) => {
  const field = append(filters, "div");
  append(field, "label", title).htmlFor = key;
  const select = append(field, "select");
  select.id = key;
  append(select, "option", "All").value = "";
  const values = [...new Set(records.flatMap(item => item[key] ?? []).filter(Boolean))];
  values.sort((a, b) => (titles.get(a) || a).localeCompare(titles.get(b) || b));
  for (const value of values) append(select, "option", titles.get(value) || value).value = value;
  return [key, select];
});

const normalize = value => String(value ?? "").normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase();
function selectRows() {
  const terms = normalize(query.value).trim().split(/\s+/).filter(Boolean);
  return records.filter(item => {
    const search = normalize([item.productName, item.provider, item.country, item.city, item.origin, item.destination,
      item.affiliateKey, item.subId, item.notes].join(" "));
    return terms.every(term => search.includes(term)) && controls.every(([key, select]) =>
      !select.value || (Array.isArray(item[key]) ? item[key].includes(select.value) : item[key] === select.value));
  });
}

async function copy(url) {
  manualCopy.hidden = true;
  try {
    await navigator.clipboard.writeText(url);
    feedback.textContent = "Affiliate link copied.";
  } catch {
    manualCopy.hidden = false;
    manualCopy.value = url;
    manualCopy.select();
    feedback.textContent = "Copy the selected link.";
  }
}

function render() {
  const rows = selectRows();
  results.replaceChildren();
  document.getElementById("result-count").textContent = rows.length + " of " + records.length + " records";
  for (const item of rows) {
    const row = append(results, "tr");
    const product = append(row, "td");
    append(product, "strong", item.productName);
    append(product, "small", item.provider + " · " + item.productType);
    if (item.notes) append(product, "small", item.notes);
    const location = append(row, "td", [item.city, item.country].filter(Boolean).join(", "));
    append(location, "small", [item.origin, item.destination].filter(Boolean).join(" → "));
    append(location, "small", item.category);
    const state = append(row, "td");
    append(state, "span", item.status).className = item.affiliateUrl ? "tag usable" : "tag";
    append(state, "small", item.priority);
    const timing = append(row, "td", item.subId || "—");
    append(timing, "small", item.generatedAt?.slice(0, 10));
    append(row, "td", item.relevantPublications.map(id => titles.get(id)).join(" · ") || "—");
    const actions = append(row, "td");
    if (item.affiliateUrl) {
      const button = append(actions, "button", "Copy affiliate link");
      button.type = "button";
      button.addEventListener("click", () => copy(item.affiliateUrl));
    }
    for (const [index, url] of (item.approvedAlternates || []).entries()) {
      const button = append(actions, "button", "Copy approved variant " + (index + 1));
      button.type = "button";
      button.addEventListener("click", () => copy(url));
    }
    if (item.originalUrl) {
      const original = append(actions, "a", "Open original");
      original.href = item.originalUrl;
      original.target = "_blank";
      original.rel = "noopener noreferrer";
    }
  }
}

function exportRows(format) {
  const rows = selectRows();
  let bytes = JSON.stringify(rows, null, 2);
  if (format === "csv") {
    const cell = value => {
      const raw = Array.isArray(value) ? value.join(" | ") : String(value ?? "");
      const safe = /^[\s]*[=@+\-\t\r]/.test(raw) ? "'" + raw : raw;
      return '"' + safe.replaceAll('"', '""') + '"';
    };
    bytes = "\uFEFF" + [columns.join(","), ...rows.map(item => columns.map(key => cell(item[key])).join(","))].join("\r\n");
  } else if (format === "txt") {
    bytes = rows.map(item => [
      item.productName + " (" + item.provider + ")", item.affiliateKey, item.status,
      [item.origin, item.destination].filter(Boolean).join(" → "), item.subId,
      item.originalUrl, item.affiliateUrl, item.notes, item.relevantPublications.map(id => titles.get(id)).join(" · "),
    ].filter(Boolean).join("\n")).join("\n\n");
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([bytes], { type: "application/octet-stream" }));
  link.download = "path-and-roam-affiliates." + format;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  feedback.textContent = "Exported " + rows.length + " records.";
}

filters.addEventListener("input", render);
for (const button of document.querySelectorAll("[data-export]")) {
  button.addEventListener("click", () => exportRows(button.dataset.export));
}
render();
