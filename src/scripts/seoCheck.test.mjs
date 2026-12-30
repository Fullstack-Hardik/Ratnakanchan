import test from "node:test";
import assert from "node:assert/strict";
import { checkSeoReport, formatSeoSummary } from "./seoCheck.ts";

test("clean production SEO report returns no errors", () => {
  const result = checkSeoReport({
    url: "https://www.ratnakanchan.com/",
    httpStatus: 200,
    tlsValid: true,
    canonical: "https://www.ratnakanchan.com",
    title: "Ratnakanchan Creations | Jewelry Photo Retouching & CAD",
    ogImage: "https://www.ratnakanchan.com/images/ai-page/hand-view.jpeg",
    headingLevels: [1, 2, 2, 3, 2, 3],
    lighthouseSeoScore: 100,
    seoIssues: [],
  });

  assert.equal(result.hasErrors, false);
  assert.deepEqual(result.errors, []);
  assert.equal(formatSeoSummary(result), "None detected.");
});

test("detects missing/mismatched SEO regressions", () => {
  const result = checkSeoReport({
    url: "https://www.ratnakanchan.com/",
    httpStatus: 500,
    tlsValid: false,
    canonical: "https://example.com/wrong",
    title: "",
    ogImage: null,
    headingLevels: [1, 3, 1],
    lighthouseSeoScore: 86,
    seoIssues: [{ id: "missing-desc" }],
  });

  assert.equal(result.hasErrors, true);
  assert.ok(result.errors.some((e) => e.includes("Non-200 HTTP status")));
  assert.ok(result.errors.some((e) => e.includes("TLS")));
  assert.ok(result.errors.some((e) => e.includes("canonical")));
  assert.ok(result.errors.some((e) => e.includes("title")));
  assert.ok(result.errors.some((e) => e.includes("og:image")));
  assert.ok(result.errors.some((e) => e.includes("heading hierarchy")));
  assert.ok(result.errors.some((e) => e.includes("Lighthouse SEO score")));
  assert.ok(result.errors.some((e) => e.includes("1 issue(s)")));
});
