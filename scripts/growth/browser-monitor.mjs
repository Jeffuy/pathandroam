import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { origin, readJson, writeJson } from "./data.mjs";
import { siteConfig } from "../../lib/site-config.js";

const [monitorFile, output] = process.argv.slice(2);
assert.ok(monitorFile && output, "Usage: browser-monitor.mjs HTTP-REPORT OUTPUT");
const monitor = await readJson(monitorFile);
const site = new URL(monitor.site);
assert.ok(site.origin === origin || /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(site.origin), "Unexpected origin");
const routes = Object.entries(monitor.pages).filter(([, page]) => page.status === 200 && page.mainContent);
const articles = routes.filter(([route, page]) => route.split("/").length === 4 && page.article);
const sample = [...routes.filter(([route]) => route === "/"),
  ...articles.toSorted((a, b) => Number(Boolean(b[1].widgets)) - Number(Boolean(a[1].widgets)))].slice(0, 3);
assert.ok(sample.length, "No HTML pages to test");
const root = path.resolve(tmpdir());
const profile = await mkdtemp(path.join(root, "pnr-browser-"));
const executable = process.env.BROWSER_EXECUTABLE ||
  (process.platform === "win32" ? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" : "chromium");
const browser = spawn(executable, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + profile,
  "--no-first-run", "--disable-background-networking", "--disable-component-update", "--disable-sync", "--no-proxy-server",
  "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE " + site.hostname, "about:blank"],
{ windowsHide: true, stdio: "ignore" });
let socket, browserError;
let blocked = 0, pagePath = "/", pageExceptions = [], networkChecks = new Set();
browser.on("error", error => { browserError = error; });
const jobs = new Map();
let commandId = 0;
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++commandId;
    jobs.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function waitFor(getValue, description) {
  for (let attempt = 0; attempt < 80; attempt++) {
    if (browserError) throw browserError;
    const value = await getValue();
    if (value) return value;
    await delay(250);
  }
  throw new Error(description);
}
async function evaluate(fn, value) {
  const expression = "(" + fn.toString() + ")(" + (JSON.stringify(value) ?? "") + ")";
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  assert.ok(!result.exceptionDetails, "Browser DOM probe failed");
  return result.result.value;
}
try {
  const devtools = await waitFor(() => readFile(path.join(profile, "DevToolsActivePort"), "utf8").catch(() => null),
    "Chromium debugger unavailable");
  const [port] = devtools.trim().split(/\r?\n/);
  const targets = await (await fetch("http://127.0.0.1:" + port + "/json/list", { signal: AbortSignal.timeout(5000) })).json();
  socket = new WebSocket(targets.find(tab => tab.type === "page").webSocketDebuggerUrl);
  await once(socket, "open");
  socket.addEventListener("close", () => {
    for (const job of jobs.values()) job.reject(new Error("Chromium connection closed"));
  });
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === "Fetch.requestPaused") {
      const { request, requestId, resourceType } = message.params;
      const url = new URL(request.url);
      const localRead = url.origin === site.origin && request.method === "GET" && !url.search &&
        (url.pathname === pagePath || /^\/(?:_next\/static\/|images\/|(?:apple-)?icon\.)/.test(url.pathname));
      if (localRead) void send("Fetch.continueRequest", { requestId });
      else {
        blocked++;
        if (url.hostname === "www.googletagmanager.com" && url.pathname === "/gtag/js" && url.searchParams.get("id") === siteConfig.gaId) {
          networkChecks.add("google-analytics");
        }
        if (url.hostname === "emrld.ltd" && url.pathname === "/NTU5ODY5.js") networkChecks.add("travelpayouts-drive");
        // Skip network access while letting the page finish its script-loading lifecycle.
        if (resourceType === "Script" && url.origin !== site.origin) {
          void send("Fetch.fulfillRequest", { requestId, responseCode: 200,
            responseHeaders: [{ name: "Content-Type", value: "application/javascript" }], body: "" });
        } else {
          void send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" });
        }
      }
    }
    if (message.method === "Runtime.exceptionThrown") {
      const detail = message.params.exceptionDetails;
      pageExceptions.push({ message: detail.text, kind: detail.exception?.className ?? null });
    }
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") {
      const first = message.params.args[0];
      const messageText = (typeof first?.value === "string" ? first.value : first?.description || "Application console error")
        .split("\n", 1)[0].replace(/https?:\/\/\S+/gi, "[URL]").slice(0, 250);
      pageExceptions.push({ message: messageText, kind: first?.subtype ?? null });
    }
    const job = jobs.get(message.id);
    if (!job) return;
    jobs.delete(message.id);
    if (message.error) job.reject(new Error(message.error.message));
    else job.resolve(message.result);
  });
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });

  const pages = [];
  for (const [route] of sample) {
    assert.match(route, /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/|$))*$/);
    pagePath = route;
    pageExceptions = [];
    networkChecks = new Set();
    await send("Page.navigate", { url: new URL(route, site).href });
    await waitFor(() => evaluate(expected => location.pathname === expected && document.readyState === "complete" &&
      Boolean(document.querySelector("main h1")), route).catch(() => false), "Page did not render " + route);
    const before = blocked;
    await evaluate(() => fetch("https://pnr-monitor-probe.invalid/", { mode: "no-cors" }).catch(() => null));
    assert.ok(blocked > before, "External request blocking could not be verified");
    await delay(600);
    const registrations = await evaluate(id => ({
      drive: document.querySelectorAll('script[id="travelpayouts-drive"]').length,
      analytics: [...document.scripts].filter(script => script.src && new URL(script.src).hostname === "www.googletagmanager.com" &&
        new URL(script.src).searchParams.get("id") === id).length,
    }), siteConfig.gaId);
    pages.push({ route, registrations, interceptedIntegrations: [...networkChecks], exceptions: pageExceptions });
  }
  await writeJson(output, { site: site.origin, checkedAt: new Date().toISOString(), blockedRequests: blocked, pages });
  console.log(JSON.stringify({ checked: pages.length, blockedRequests: blocked, errors: pages.reduce((n, p) => n + p.exceptions.length, 0) }));
  if (pages.some(page => page.exceptions.length || page.registrations.drive > 0 || page.interceptedIntegrations.includes("travelpayouts-drive") || page.registrations.analytics > 1)) process.exitCode = 1;
} finally {
  if (socket?.readyState === WebSocket.OPEN) {
    await Promise.race([send("Browser.close").catch(() => {}), delay(1200)]);
  }
  socket?.close();
  if (browser.pid && browser.exitCode === null && browser.signalCode === null) {
    const closed = once(browser, "exit");
    browser.kill();
    await Promise.race([closed, delay(2500)]);
  }
  browser.unref();
  assert.equal(path.dirname(profile), root);
  await Promise.race([rm(profile, { recursive: true, force: true, maxRetries: 3 }).catch(() => {}), delay(2500)]);
  // Some Chromium builds leave the debugger transport in CLOSE_WAIT after shutdown.
  const deadline = setTimeout(() => process.exit(process.exitCode ?? 0), 2500);
  deadline.unref();
}
