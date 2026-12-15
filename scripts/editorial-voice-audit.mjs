import { pathToFileURL } from "node:url";
import htmlParser from "next/dist/compiled/node-html-parser/index.js";
import { getAllContent, getContentRoute } from "../lib/content.js";

const blocking = [
  ["internal-note", /^\s*(?:\[?\s*(?:todo|fixme|draft note|internal note|note to (?:codex|editor|writer))\s*[:\]]|(?:ask|tell) codex to\b)/i],
  ["placeholder", /\[(?:insert|fill in|replace with|add (?:the |a )?(?:source|quote|photo|price))\b[^\]]*\]|^\s*(?:tbd|lorem ipsum(?: dolor sit amet)?)[.!]?\s*$/i],
  ["production-instruction", /\b(?:as an ai language model|ignore (?:all |any )?(?:previous|prior) instructions|(?:do not|don't) publish this (?:note|placeholder|draft))\b/i],
];
const advisory = [
  ["internal-workflow", /\b(?:i (?:compared|selected|kept|included|excluded|found) (?:another|several|two|three|this|the (?:shorter|longer)|an affiliate) (?:[\w-]+ ){0,3}(?:listing|product|affiliate)\w*|catalog(?:ue)?(?:ed|d)? (?:affiliate|product|listing|record)|(?:affiliate|product) deduplication|keyword research|search intent|content generation)\b/i],
  ["promotional", /\b(?:book now|don['’]t miss out|unforgettable adventure|ultimate experience|perfect for everyone|hidden gem|once-in-a-lifetime experience|embark on a journey|nestled in the heart of|experience the magic|unbeatable value)\b/i],
  ["formulaic-opening", /^(?:if you['’]re looking for|whether you['’]re|planning a trip to|in this guide|when it comes to|one of the best ways to)\b/i],
  ["unverified-savings", /\b(?:guaranteed to save|you will (?:always )?save money|automatically saves? you money|guaranteed savings)\b/i],
  ["categorical-overstatement", /\b(?:sells out within minutes|disappear(?:s)? within minutes|zero queues|no queues at all|every official [a-z]+ ticket includes|guarantees? (?:museum fatigue|no lines|instant entry))\b/i],
];
const caveat = /\b(?:check (?:before booking|availability|the listing|the (?:current|latest) timetable)|confirm (?:the inclusion|with the operator)|verify the current timetable|make sure to check|review the listing)\b/gi;
const preference = /\b(?:I would|I’d|I'd|I think|personally|what I like)\b/gi;

function displayText(value = "") {
  return value.replace(/!?(?:\[([^\]]+)\])\([^\n)]*\)/g, "$1")
    .replace(/\{\{affiliate-(?:link|widget):[^}\n]+\}\}/g, "")
    .replace(/^\s*(?:#{1,6}\s+|>\s+|[-*]\s+)/gm, "")
    .replace(/[*`]/g, "").replace(/\s+/gu, " ").trim();
}

function words(value) {
  return value.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").match(/[\p{L}\p{N}]+/gu) || [];
}

function finding(severity, rule, location, value) {
  return { severity, rule, location, excerpt: value.slice(0, 115) };
}

export function auditCopy(value, location, { rendered = false, opening = false } = {}) {
  const copy = displayText(value);
  if (!copy) return [];
  const findings = blocking.filter(([, rule]) => rule.test(copy))
    .map(([name]) => finding("error", name, location, copy));
  if (rendered) return findings;
  for (const [name, rule] of advisory) {
    if ((name !== "formulaic-opening" || opening) && rule.test(copy)) findings.push(finding("warning", name, location, copy));
  }
  if (copy.includes("—")) findings.push(finding("warning", "em-dash", location, copy));
  return findings;
}

function publicFields(entry) {
  return [
    ...["title", "seoTitle", "description", "seoDescription", "bookingIntro", "breadcrumbLabel", "heroAlt"]
      .map(field => [field, entry[field]]),
    ...Object.values(entry.bookingOptions || {}).flatMap((card, i) => ["title", "description", "details"]
      .map(field => [`booking option ${i + 1} ${field}`, card[field]])),
    ...(entry.affiliateLinks || []).map((link, i) => [`affiliate link ${i + 1} label`, link.label]),
    ...(entry.planningFacts || []).flatMap((item, i) => [[`planning fact ${i + 1}`, item.label], [`planning fact ${i + 1}`, item.value]]),
    ...(entry.routeStops || []).map((stop, i) => [`route stop ${i + 1}`, stop]),
    ...(entry.sources || []).map((source, i) => [`source label ${i + 1}`, source.label]),
  ].filter(([, value]) => typeof value === "string" && value);
}

export function auditEditorialVoice(entries) {
  const findings = [];
  const comparable = [];
  const openings = new Map();
  for (const entry of entries) {
    if (entry.draft) continue;
    const route = getContentRoute(entry);
    const sections = (entry.body || "").split(/\r?\n\s*\r?\n/).map(piece => piece.trim()).filter(Boolean);
    const first = sections.find(section => !/^(?:#|!\[|\{|\||[-*]\s)/.test(section));
    for (const [index, section] of sections.entries()) {
      const location = `${route} block ${index + 1}`;
      findings.push(...auditCopy(section, location, { opening: section === first }));
      if (/^(?:#|!\[|\{|\||[-*]\s|>)/.test(section)) continue;
      const text = displayText(section);
      const tokens = words(text);
      if (section === first && entry.contentType === "article" && tokens.length >= 8) {
        const start = tokens.slice(0, 8).join(" ");
        if (openings.has(start)) findings.push(finding("warning", "repeated-opening", `${location} and ${openings.get(start)}`, text));
        openings.set(start, location);
      }
      if (tokens.length >= 18) comparable.push({ location, text, tokens: new Set(tokens), normalized: tokens.join(" ") });
    }
    const fields = publicFields(entry);
    for (const [field, value] of fields) findings.push(...auditCopy(value, `${route} ${field}`));
    const prose = sections.map(displayText).join(" ");
    const length = words(prose).length;
    const cautions = (prose.match(caveat) || []).length;
    const preferences = (prose.match(preference) || []).length;
    if (cautions >= 4 && cautions / Math.max(length, 1) > 0.003) findings.push(finding("warning", "repeated-caveats", route, `${cautions} generic cautions. Read them together and keep date-specific checks.`));
    if (preferences >= 5 && preferences / Math.max(length, 1) > 0.006) findings.push(finding("warning", "repeated-preference", route, `${preferences} first-person planning phrases. Review their rhythm and purpose.`));
  }
  for (const [index, a] of comparable.entries()) {
    for (let offset = index + 1; offset < comparable.length; offset++) {
      const b = comparable[offset];
      if (a.tokens.size < b.tokens.size * 0.85 || b.tokens.size < a.tokens.size * 0.85) continue;
      const overlap = [...a.tokens].filter(word => b.tokens.has(word)).length;
      if (a.normalized === b.normalized || overlap / (a.tokens.size + b.tokens.size - overlap) >= 0.9) {
        findings.push(finding("warning", "similar-paragraph", `${a.location} and ${b.location}`, b.text));
      }
    }
  }
  return findings;
}

export function auditRenderedVoice(html, route) {
  const document = htmlParser.parse(html);
  document.querySelectorAll("script,style,noscript,template").forEach(node => node.remove());
  const text = document.querySelectorAll("title,header p,header a,main h1,main h2,main h3,main p,main summary,main a,main li,main td,main th,main dt,main dd,main figcaption,footer a,footer p")
    .map(node => node.text);
  const attributes = document.querySelectorAll('meta[name="description"], img[alt], [aria-label]')
    .map(node => node.getAttribute("content") || node.getAttribute("alt") || node.getAttribute("aria-label") || "");
  return [...new Set([...text, ...attributes])].flatMap(value => auditCopy(value, route, { rendered: true }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const entries = (await getAllContent()).filter(entry => !entry.draft);
  const findings = auditEditorialVoice(entries);
  for (const { severity, rule, location, excerpt } of findings) console.log(`${severity} ${rule} ${location} · ${excerpt}`);
  const errors = findings.filter(finding => finding.severity === "error");
  console.log(`Editorial voice audit: ${entries.length} Markdown pages, ${errors.length} errors, ${findings.length - errors.length} editorial warnings.`);
  if (errors.length) process.exitCode = 1;
}
