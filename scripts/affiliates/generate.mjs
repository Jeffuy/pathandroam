import { readFile, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  catalogIndex, deduplicate, filter, makeProduct, metadata, readCatalog, readJson,
  root, saveSegments, secureUrl, slug, stats, validate, withLock, work, writeAtomic, writeJson,
} from "./catalog.mjs";
import { credentials, generate } from "./travelpayouts.mjs";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    country: { type: "string" }, city: { type: "string" }, provider: { type: "string" },
    category: { type: "string" }, status: { type: "string" }, publication: { type: "string" },
    query: { type: "string" }, file: { type: "string" }, output: { type: "string" },
    format: { type: "string" }, limit: { type: "string" },
    "dry-run": { type: "boolean" }, "retry-errors": { type: "boolean" },
    "retry-approval": { type: "boolean" }, "confirm-project": { type: "boolean" },
    "token-stdin": { type: "boolean" }, json: { type: "boolean" },
  },
});

function eligible(item, programs) {
  const rule = programs[item.provider];
  return rule.api === "check" && ["documented", "legacy", "directory"].includes(rule.platform) &&
    (item.status === "PENDING_GENERATION" ||
      (values["retry-errors"] && item.status === "FAILED") ||
      (values["retry-approval"] && item.status === "PENDING_APPROVAL"));
}

async function hiddenToken() {
  const input = process.stdin;
  if (!input.isTTY) throw new Error("Hidden input requires a local terminal");
  input.setRawMode(true);
  try {
    process.stdout.write("Travelpayouts token (hidden): ");
    return await new Promise((resolve, reject) => {
      let token = "";
      function receive(chunk) {
        for (const char of chunk.toString("utf8")) {
          if (char === "\r" || char === "\n" || char === "\x03") {
            input.off("data", receive);
            input.pause();
            process.stdout.write("\n");
            if (char === "\x03") reject(new Error("Cancelled"));
            else resolve(token);
            return;
          }
          if (char === "\x08" || char === "\x7f") token = token.slice(0, -1);
          else if (/^[!-~]$/.test(char)) token += char;
        }
      }
      input.on("data", receive);
      input.resume();
    });
  } finally {
    input.setRawMode(false);
  }
}

async function verifiedCredentials() {
  if (!values["confirm-project"]) throw new Error("Verify Path & Roam in My Projects and pass --confirm-project");
  if (values["token-stdin"]) process.env.TRAVELPAYOUTS_API_TOKEN = await hiddenToken();
  const auth = credentials();
  delete process.env.TRAVELPAYOUTS_API_TOKEN;
  const layout = await readFile(new URL("../../app/layout.js", import.meta.url), "utf8");
  const project = layout.match(/id="travelpayouts-drive"\s+src="https:\/\/[^"]+?[?&]t=(\d+)"/)?.[1];
  if (auth.trs !== Number(project)) throw new Error("Project ID differs from the Path & Roam Drive configuration");
  return auth;
}

function report(value) {
  console.log(JSON.stringify(value, null, 2));
}

async function selected() {
  return filter(await readCatalog(root, values), values);
}

const recoveryFile = join(work, "generation-checkpoint.json");

async function recoverGeneration(all, meta) {
  const rows = await readJson(recoveryFile).catch(error => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  if (!rows.length) return;
  const parts = new Map(all.map(item => [item.affiliateKey, item]));
  const restored = [];
  for (const row of rows) {
    const item = parts.get(row.affiliateKey);
    if (!item || item.originalUrl !== row.originalUrl || item.subId !== row.subId ||
        item.status === "EXISTING" || (item.affiliateUrl && item.affiliateUrl !== row.affiliateUrl)) {
      throw new Error("The unmerged generation checkpoint conflicts with the catalog");
    }
    const { status, affiliateUrl, generationResult, generatedAt, attemptedAt } = row;
    Object.assign(item, { status, affiliateUrl, generationResult, generatedAt, attemptedAt });
    restored.push(item);
  }
  validate(all, meta);
  await saveSegments(root, all, restored);
  await rm(recoveryFile);
}

async function main() {
  const [command] = positionals;
  const meta = await metadata();
  if (command === "list") {
    const rows = await selected();
    if (values.json) report(rows);
    else console.table(rows.map(({ affiliateKey, productName, provider, city, status }) => ({ affiliateKey, productName, provider, city, status })));
    return;
  }
  if (command === "stats") return report(stats(await selected()));
  if (command === "verify") {
    const records = await readCatalog();
    validate(records, meta);
    const { verifyLegacy } = await import("./legacy.mjs");
    await verifyLegacy(records);
    return report(stats(records));
  }
  if (command === "export" || command === "panel" || command === "coverage" || command === "backup") {
    const { deliver } = await import("./deliver.mjs");
    return deliver(command, await selected(), meta, values);
  }
  if (command === "record-manual") {
    if (!values["confirm-project"]) throw new Error("Verify the link in the official Path & Roam generator and pass --confirm-project");
    return withLock(root, async () => {
      const current = await readCatalog();
      const updates = await readJson(resolve(values.file || ""));
      if (!Array.isArray(updates)) throw new Error("Expected an array of official generator results");
      const index = new Map(current.map(item => [item.affiliateKey, item]));
      const updated = [];
      for (const result of updates) {
        const item = index.get(result.affiliateKey);
        if (!item || item.affiliateUrl || !item.originalUrl || result.originalUrl !== item.originalUrl ||
            result.subId !== item.subId || !secureUrl(result.partnerUrl) || !meta.programs[item.provider] ||
            meta.programs[item.provider].api === "operator") {
          throw new Error("Manual result does not match an unlinked catalog record and its SubID");
        }
        Object.assign(item, {
          affiliateUrl: result.partnerUrl, status: "GENERATED", generationResult: "official-generator",
          generatedAt: new Date().toISOString(),
        });
        updated.push(item);
      }
      validate(current, meta);
      if (!values["dry-run"]) {
        await writeJson(join(work, "latest-backup.json"), { version: 1, ...meta, records: await readCatalog() });
        await saveSegments(root, current, updated);
        await catalogIndex(root, current);
      }
      return report({ recorded: updated.length, dryRun: Boolean(values["dry-run"]) });
    });
  }
  if (command === "import" || command === "sync-existing") {
    return withLock(root, async () => {
      const current = await readCatalog();
      let incoming;
      if (command === "sync-existing") {
        const { legacyRecords } = await import("./legacy.mjs");
        const generatedKeys = new Set(current.filter(row => row.status === "GENERATED").map(row => row.affiliateKey));
        incoming = await legacyRecords({ excludeKeys: generatedKeys });
        const legacy = new Map(current.filter(row => row.status === "EXISTING").map(row => [row.affiliateKey, row]));
        for (const item of incoming) {
          const prior = legacy.get(item.affiliateKey);
          if (prior) {
            item.relevantPublications = [...new Set([...item.relevantPublications, ...prior.relevantPublications])].sort();
            const latestPlacements = item.placements;
            Object.assign(item, prior, { relevantPublications: item.relevantPublications });
            item.placements = [...new Map([...prior.placements, ...latestPlacements]
              .map(placement => [JSON.stringify(placement), placement])).values()];
          }
        }
        // Keep historical products even when removed from public editorial placements.
      } else {
        const source = await readJson(resolve(values.file || ""));
        if (!Array.isArray(source)) throw new Error("Import expects an array of researched public products");
        if (source.some(item => item.affiliateUrl || item.generatedAt || item.status ||
            item.placements || item.approvedAlternates || item.generationResult || item.legacyKeys)) {
          throw new Error("Import only accepts original public products");
        }
        incoming = source.map(item => makeProduct(item, meta.programs));
      }
      const refreshed = new Set(incoming.map(row => row.affiliateKey));
      const base = command === "sync-existing" ? current.filter(row => !refreshed.has(row.affiliateKey)) : current;
      const { result, added, reused } = deduplicate(base, incoming);
      validate(result, meta);
      if (!values["dry-run"]) {
        await saveSegments(root, result);
        await catalogIndex(root, result);
      }
      return report({ added, reused, dryRun: Boolean(values["dry-run"]) });
    });
  }
  if (command === "duplicates") {
    const records = await readCatalog();
    if (!values.file) {
      validate(records, meta);
      return report({ catalogDuplicates: records.filter(item => item.status === "DUPLICATE").length });
    }
    const incoming = (await readJson(resolve(values.file))).map(item => makeProduct(item, meta.programs));
    const { added, reused } = deduplicate(records, incoming);
    return report({ added, reused });
  }
  if (command === "generate") {
    const makeQueue = all => {
      const priority = { primary: 0, secondary: 1, future: 2 };
      const limit = Number(values.limit ?? Number.MAX_SAFE_INTEGER);
      if (!Number.isSafeInteger(limit) || limit < 1) throw new Error("--limit must be a positive integer");
      return filter(all, values).filter(item =>
        (!values.country || slug(item.country) === slug(values.country)) &&
        (!values.city || slug(item.city) === slug(values.city)) && eligible(item, meta.programs))
        .sort((a, b) => priority[a.priority] - priority[b.priority]).slice(0, limit);
    };
    if (values["dry-run"]) {
      const queue = makeQueue(await readCatalog());
      return report({ dryRun: true, queued: queue.length, byProvider: stats(queue).byProvider });
    }
    const auth = await verifiedCredentials();
    return withLock(root, async () => {
      const all = await readCatalog();
      await recoverGeneration(all, meta);
      validate(all, meta);
      const queue = makeQueue(all);
      if (!queue.length) return report({ queued: 0 });
      await writeJson(join(work, "latest-backup.json"), { version: 1, ...meta, records: all });
      let paused = false;
      const pause = () => { paused = true; };
      process.on("SIGINT", pause);
      process.on("SIGTERM", pause);
      try {
        const result = await generate(queue, {
          auth, paused: () => paused,
          checkpoint: async batch => {
            await writeJson(recoveryFile, batch);
            await saveSegments(root, all, batch);
            await rm(recoveryFile);
          },
          onBatch: report,
        });
        validate(all, meta);
        await catalogIndex(root, all);
        await writeAtomic(join(work, "latest-generation.json"), JSON.stringify(result, null, 2) + "\n");
        report({ queued: queue.length, ...result });
        if (result.stopped && result.stopped !== "paused") process.exitCode = 1;
      } finally {
        process.off("SIGINT", pause);
        process.off("SIGTERM", pause);
      }
    });
  }
  console.log("Usage: node scripts/affiliates/generate.mjs <list|stats|verify|import|sync-existing|duplicates|generate|record-manual|export|backup|panel|coverage> [options]");
}

main().catch(error => {
  // Avoid unreviewed parser, API, and system diagnostics that can contain credentials or URLs.
  const secrets = [process.env.TRAVELPAYOUTS_API_TOKEN, process.env.TRAVELPAYOUTS_MARKER, process.env.TRAVELPAYOUTS_PROJECT_ID].filter(Boolean);
  let message = error instanceof SyntaxError ? "Invalid JSON input" : String(error.message);
  for (const secret of secrets) message = message.replaceAll(secret, "[redacted]");
  console.error(message.slice(0, 250));
  process.exitCode = 1;
});
