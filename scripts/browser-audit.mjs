import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { getAllContent, getContentRoute } from "../lib/content.js";
import { siteConfig } from "../lib/site-config.js";

const origin = new URL(process.argv[2] || "http://127.0.0.1:3100");
assert.ok(["http:", "https:"].includes(origin.protocol) && ["localhost", "127.0.0.1"].includes(origin.hostname),
  "Browser audit accepts a loopback server only");
const executable = process.env.BROWSER_EXECUTABLE ||
  (process.platform === "win32" ? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" : "chromium");
const output = path.resolve(process.argv[3] || ".tmp-visual/current");
await mkdir(output, { recursive: true });
const profile = await mkdtemp(path.join(output, "profile-"));
const browser = spawn(executable, [
  "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
  "--no-first-run", "--disable-background-networking", "--disable-component-update", "--disable-sync",
  "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1",
  "about:blank",
], { stdio: "ignore", windowsHide: true });
let launchError;
browser.on("error", error => { launchError = error; });

async function waitFor(getValue, description) {
  for (let attempt = 0; attempt < 120; attempt++) {
    if (launchError) throw launchError;
    const value = await getValue();
    if (value) return value;
    await delay(250);
  }
  throw new Error(description);
}

let connection;
try {
  assert.ok((await fetch(origin, { signal: AbortSignal.timeout(30_000) })).ok, "Start the requested local server");
  const devTools = await waitFor(
    () => readFile(path.join(profile, "DevToolsActivePort"), "utf8").catch(() => null),
    "Chromium debugger did not start",
  );
  const [port] = devTools.trim().split(/\r?\n/);
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  connection = new WebSocket(tabs.find(tab => tab.type === "page").webSocketDebuggerUrl);
  await once(connection, "open");
  const pending = new Map();
  let nextId = 0;
  let externalBlocked = 0;
  const intercepted = new Set();
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++nextId;
      pending.set(id, { resolve, reject });
      connection.send(JSON.stringify({ id, method, params }));
    });
  }

  connection.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === "Fetch.requestPaused") {
      const { requestId, request } = message.params;
      const local = new URL(request.url).origin === origin.origin;
      if (!local) {
        externalBlocked++;
        intercepted.add(request.url);
      }
      const interception = local
        ? send("Fetch.continueRequest", { requestId })
        : send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" });
      void interception.catch((error) => {
        // Navigation can cancel the request before Chromium receives our reply.
        if (!/^Invalid InterceptionId\.?$/.test(error.message)) launchError ??= error;
      });
    }
    const job = pending.get(message.id);
    if (!job) return;
    pending.delete(message.id);
    if (message.error) job.reject(new Error(message.error.message));
    else job.resolve(message.result);
  });
  connection.addEventListener("close", () => {
    for (const job of pending.values()) job.reject(new Error("Chromium connection closed"));
  });

  async function evaluate(callback, args) {
    const expression = `(${callback})(${JSON.stringify(args) ?? ""})`;
    const reply = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.exception?.description || reply.exceptionDetails.text);
    return reply.result.value;
  }

  async function saveScreenshot(name) {
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    await writeFile(path.join(output, name + ".png"), Buffer.from(data, "base64"));
  }

  async function toggleWithKeyboard(selector) {
    const focused = await evaluate(value => {
      const element = document.querySelector(value);
      element.focus();
      return element === document.activeElement;
    }, selector);
    assert.ok(focused, `${selector}: summary is keyboard focusable`);
    for (const type of ["rawKeyDown", "keyUp"]) {
      await send("Input.dispatchKeyEvent", { type, key: " ", code: "Space", windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32 });
    }
  }

  await send("Page.enable");
  await send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
  await send("Page.navigate", { url: origin.href });
  await waitFor(() => evaluate(() => document.readyState === "complete" && Boolean(document.querySelector("main h1")))
    .catch(() => false), "Homepage did not load");
  const blockedBeforeProbe = externalBlocked;
  await evaluate(() => fetch("https://external-network-probe.invalid/", { mode: "no-cors" }).catch(() => null));
  assert.ok(externalBlocked > blockedBeforeProbe, "Chromium third-party request interception is active");

  const entries = (await getAllContent()).filter(entry => !entry.draft);
  const staticRoutes = ["/", "/about", "/authors/mara-vale", "/editorial-policy", "/affiliate-disclosure",
    "/cookies", "/privacy", "/terms", ...(siteConfig.contactEmail ? ["/contact"] : [])];
  const pages = [...staticRoutes.map(route => ({ route })), ...entries.map(entry => ({ route: getContentRoute(entry), entry }))];
  const requested = process.argv.slice(4);
  const selected = requested.length ? pages.filter(page => requested.includes(page.route)) : pages;
  assert.ok(selected.length && requested.every(route => selected.some(page => page.route === route)), "Unknown audit route");

  const results = [];
  for (const width of [390, 1440]) {
    const height = width === 390 ? 844 : 900;
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    for (const { route, entry } of selected) {
      intercepted.clear();
      await send("Page.navigate", { url: new URL(route, origin).href });
      await waitFor(() => evaluate(value => location.pathname === value && document.readyState === "complete" &&
        Boolean(document.querySelector("main h1")), route).catch(() => false), `${route} did not render`);

      const metrics = await evaluate(async () => {
        await document.fonts.ready;
        for (const image of document.images) {
          if (!image.complete) image.scrollIntoView({ behavior: "instant", block: "center" });
          await image.decode().catch(() => null);
        }
        window.scrollTo({ top: 0, behavior: "instant" });
        const all = selector => [...document.querySelectorAll(selector)];
        const firstVisible = selector => all(selector).find(element => element.getBoundingClientRect().width);
        const top = element => element ? Math.round(element.getBoundingClientRect().top + scrollY) : null;
        const firstCta = firstVisible('main a[data-affiliate-key]');
        const firstWidget = firstVisible('main [data-affiliate-widget]');
        const heading = document.querySelector('main h1');
        const tables = all("main table");
        return {
          title: heading.innerText,
          cta: top(firstCta),
          key: firstCta?.dataset.affiliateKey,
          widget: top(firstWidget),
          disclosure: top(firstVisible("main .affiliate-disclosure")),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          images: document.images.length,
          brokenImages: all("img").filter(image => !image.complete || !image.naturalWidth).map(image => image.src),
          tables: tables.length,
          inaccessibleTables: tables.filter(table => {
            const region = table.closest(".table-scroll");
            return !region || region.tabIndex < 0 || !["auto", "scroll"].includes(getComputedStyle(region).overflowX);
          }).length,
          details: all("main .article-booking-summary details").length,
        };
      });
      const name = `${route.slice(1).replaceAll("/", "__") || "home"}-${width}`;
      for (const widget of entry?.affiliateWidgets || []) {
        await waitFor(() => intercepted.has(new URL(widget.scriptSrc).href),
          `${name}: expected widget script request was not intercepted`);
      }
      assert.ok(![...intercepted].some(url => /emrld\.ltd/i.test(url)), `${name}: Travelpayouts Drive must not be requested`);
      assert.equal(metrics.overflow, 0, `${name}: document overflow`);
      assert.deepEqual(metrics.brokenImages, [], `${name}: images failed to render`);
      assert.equal(metrics.inaccessibleTables, 0, `${name}: tables need a focusable scroll region`);
      if (metrics.cta !== null || metrics.widget !== null) {
        assert.ok(metrics.disclosure !== null && metrics.disclosure <= Math.min(metrics.cta ?? Infinity, metrics.widget ?? Infinity),
          `${name}: disclosure should precede the first offer`);
      }
      if (width === 390 && entry?.commercialIntent === "commercial") {
        assert.ok((metrics.cta !== null && metrics.cta <= 1688) || entry.commercialCtaException,
          `${name}: first CTA needs review and a documented placement exception`);
        if (metrics.cta === null || metrics.cta > 1200) {
          console.warn(`${route}: review first CTA (${metrics.cta ?? "widget-only"}); preferred maximum is 1200 px`);
        }
      }

      await saveScreenshot(name);
      if (width === 390) {
        const renderedText = await evaluate(() => {
          const main = document.querySelector("main");
          const closed = [...main.querySelectorAll("details:not([open])")];
          for (const element of closed) element.open = true;
          const text = main.innerText;
          for (const element of closed) element.open = false;
          return text;
        });
        await writeFile(path.join(output, name + ".txt"), renderedText);

        if (route === "/") {
          const menu = ".mobile-nav";
          await toggleWithKeyboard(menu + " > summary");
          assert.equal(await evaluate(selector => document.querySelector(selector).open, menu), true, "Keyboard opens mobile navigation");
          assert.ok(await evaluate(selector => [...document.querySelectorAll(selector + " a[href]")].every(a => a.origin === location.origin), menu),
            "Mobile navigation links stay on the site");
          await toggleWithKeyboard(menu + " > summary");
          assert.equal(await evaluate(selector => document.querySelector(selector).open, menu), false, "Keyboard closes mobile navigation");
        }
      }

      const disclosures = await evaluate(() => [...document.querySelectorAll(".article-booking-summary__actions > div")]
        .flatMap((card, index) => card.querySelector("details") ? [index + 1] : []));
      for (const index of disclosures) {
        const details = `.article-booking-summary__actions > div:nth-child(${index}) details`;
        const closed = await evaluate(selector => {
          const disclosure = document.querySelector(selector);
          return disclosure && !disclosure.open && disclosure.querySelector("p").textContent.trim() &&
            disclosure.parentElement.querySelector("a[data-affiliate-key]").getBoundingClientRect().width > 0;
        }, details);
        assert.ok(closed, `${name}: secondary copy in closed disclosure and CTA visible`);
        await toggleWithKeyboard(details + " > summary");
        assert.ok(await evaluate(selector => document.querySelector(selector).open, details), `${name}: can open disclosure`);
        if (index === disclosures[0]) {
          await evaluate(selector => document.querySelector(selector).scrollIntoView({ behavior: "instant", block: "center" }), details);
          await saveScreenshot(name + "-expanded");
        }
        await toggleWithKeyboard(details + " > summary");
        assert.equal(await evaluate(selector => document.querySelector(selector).open, details), false, `${name}: can close disclosure`);
      }

      if (entry?.stickyAffiliate) {
        const barVisible = () => evaluate(() => {
          const bar = document.querySelector(".mobile-affiliate-bar");
          return !!bar?.getBoundingClientRect().height;
        });
        await evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
        await delay(150);
        assert.equal(await barVisible(), false, `${name}: sticky hidden before primary CTA`);
        await evaluate(() => document.querySelector(".article-booking-summary-wrap").nextElementSibling.scrollIntoView({ behavior: "instant" }));
        if (width === 390) {
          await waitFor(barVisible, `${name}: sticky activates after primary CTA`);
          await saveScreenshot(name + "-sticky");
          const clear = await evaluate(() => {
            const control = document.querySelector(".article-main a[href]");
            const bar = document.querySelector(".mobile-affiliate-bar");
            control.scrollIntoView({ behavior: "instant", block: "end" });
            return control.getBoundingClientRect().bottom <= bar.getBoundingClientRect().top + 1;
          });
          assert.ok(clear, `${name}: focused-region links can scroll clear of the sticky control`);
        } else {
          assert.equal(await barVisible(), false, `${name}: sticky absent on desktop`);
        }
        await evaluate(() => document.querySelector(".mobile-affiliate-end-sentinel").scrollIntoView({ behavior: "instant" }));
        await waitFor(async () => !await barVisible(), `${name}: sticky hides near article end`);
        await evaluate(() => document.querySelector('.article-booking-summary a[data-affiliate-key]').scrollIntoView({ behavior: "instant", block: "center" }));
        await waitFor(async () => !await barVisible(), `${name}: sticky stays hidden with primary CTA visible`);
      } else {
        assert.equal(await evaluate(() => document.querySelectorAll(".mobile-affiliate-bar").length), 0, `${name}: sticky opt-in`);
      }

      results.push({ route, width, ...metrics });
      console.log(`${name}: CTA ${metrics.cta ?? "none"}, widget ${metrics.widget ?? "none"}, ${metrics.images} images, ${metrics.tables} tables`);
    }
  }
  if (launchError) throw launchError;
  await writeFile(path.join(output, "results.json"), JSON.stringify({ externalBlocked, results }, null, 2));
  console.log(`Browser audit passed (${results.length} views, ${externalBlocked} third-party requests intercepted).`);
} finally {
  connection?.close();
  browser.kill();
}
