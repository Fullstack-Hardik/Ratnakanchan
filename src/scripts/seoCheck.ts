import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export interface SeoReport {
  url: string;
  httpStatus: number;
  tlsValid: boolean;
  canonical?: string | null;
  title?: string | null;
  ogImage?: string | null;
  headingLevels?: number[];
  lighthouseSeoScore?: number;
  seoIssues?: unknown[];
}

export interface ReportResult {
  hasErrors: boolean;
  errors: string[];
}

function normalizeUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    // Strip trailing slash on root paths so https://x.com and https://x.com/ compare equal
    if (u.pathname === "/") u.pathname = "";
    u.hash = "";
    return u.toString().replace(/\/$/, "");
  } catch {
    return raw.trim().replace(/\/$/, "");
  }
}

export function checkSeoReport(report: SeoReport): ReportResult {
  const errors: string[] = [];

  if (report.httpStatus !== 200) {
    errors.push(`Non-200 HTTP status: ${report.httpStatus}`);
  }

  if (!report.tlsValid) {
    errors.push("Invalid or missing TLS certificate");
  }

  if (!report.canonical || !report.canonical.trim()) {
    errors.push("Missing or mismatched canonical URL");
  } else if (normalizeUrl(report.canonical) !== normalizeUrl(report.url)) {
    errors.push(
      `Missing or mismatched canonical URL (got "${report.canonical}", expected "${report.url}")`,
    );
  }

  if (!report.title || !report.title.trim()) {
    errors.push("Missing page title");
  }

  if (!report.ogImage || !report.ogImage.trim()) {
    errors.push("Missing og:image meta tag");
  }

  if (Array.isArray(report.headingLevels)) {
    const h1Count = report.headingLevels.filter((lvl) => lvl === 1).length;
    if (h1Count === 0) {
      errors.push("Broken heading hierarchy: missing H1 heading");
    } else if (h1Count > 1) {
      errors.push(`Broken heading hierarchy: found ${h1Count} H1 headings`);
    }
    for (let i = 1; i < report.headingLevels.length; i++) {
      const prev = report.headingLevels[i - 1];
      const curr = report.headingLevels[i];
      if (curr > prev + 1) {
        errors.push(`Broken heading hierarchy: jumped from H${prev} to H${curr}`);
        break;
      }
    }
  }

  if (
    typeof report.lighthouseSeoScore === "number" &&
    report.lighthouseSeoScore < 100
  ) {
    errors.push(
      `Lighthouse SEO score below 100: ${report.lighthouseSeoScore}`,
    );
  }

  if (Array.isArray(report.seoIssues) && report.seoIssues.length > 0) {
    errors.push(`SEO scanner reported ${report.seoIssues.length} issue(s)`);
  }

  return { hasErrors: errors.length > 0, errors };
}

export function formatSeoSummary(result: ReportResult): string {
  if (!result.hasErrors) return "None detected.";
  return result.errors.map((err, i) => `${i + 1}. ${err}`).join("\n");
}

function extractTag(html: string, re: RegExp): string | null {
  const m = html.match(re);
  return m?.[1]?.trim() || null;
}

async function fetchLiveReport(targetUrl: string): Promise<SeoReport> {
  const res = await fetch(targetUrl, {
    headers: { "User-Agent": "Ratnakanchan-SEO-Check/1.0" },
    redirect: "follow",
    signal: AbortSignal.timeout(15000),
  });
  const html = await res.text();
  const canonical =
    extractTag(html, /<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i) ??
    extractTag(html, /<link[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["']/i);
  const title = extractTag(html, /<title[^>]*>([^<]+)<\/title>/i);
  const ogImage =
    extractTag(html, /<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ??
    extractTag(html, /<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:image["']/i);
  const headingLevels = Array.from(
    html.matchAll(/<h([1-6])\b[^>]*>/gi),
    (m) => Number(m[1]),
  );

  return {
    url: targetUrl,
    httpStatus: res.status,
    tlsValid: targetUrl.startsWith("https://") && res.ok,
    canonical,
    title,
    ogImage,
    headingLevels,
  };
}

async function runCli() {
  const args = process.argv.slice(2);
  let report: SeoReport;

  const urlIdx = args.indexOf("--url");
  if (urlIdx >= 0 && args[urlIdx + 1]) {
    report = await fetchLiveReport(args[urlIdx + 1]);
  } else {
    const filePath = resolve(process.cwd(), args[0] || "seo-report.json");
    report = JSON.parse(readFileSync(filePath, "utf8")) as SeoReport;
  }

  const result = checkSeoReport(report);
  console.log(formatSeoSummary(result));
  if (result.hasErrors) process.exit(1);
}

const isMain =
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isMain) {
  runCli().catch((err) => {
    console.error("SEO check failed:", err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
