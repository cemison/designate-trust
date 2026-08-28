# designate-trust

The public trust center, deployment-readiness matrix, and pricing page for [Designate](https://github.com/Unreal4598/designate-spec) — deposition-designation software for trial teams.

Static site, zero build step, served by GitHub Pages.

| Page | Path | Future domain |
|---|---|---|
| Trust center (security) | `/` | trust.designate.legal |
| Deployment readiness matrix | `/readiness/` | trust.designate.legal/readiness |
| Pricing | `/pricing/` | pricing.designate.legal |
| Security whitepaper (PDF) | `/whitepaper.pdf` | trust.designate.legal/whitepaper.pdf |

## The claims rule

Every claim on these pages must be verifiable by an external reviewer from the application repository or a signed subprocessor agreement. No SOC 2 language exists anywhere until an auditor's report exists. Gaps are stated on the page, not omitted.

## Refresh cadence

- **Whitepaper:** quarterly. Bump the version stamp in `index.html` (the `.stamp` line and the footer), update content, then regenerate the PDF (below).
- **Readiness matrix:** within 24 hours of any capability status change; bump the matrix version stamp.
- **Pricing:** whenever the numbers change; bump the version stamp — changes are versioned, never silent.

## Regenerating the whitepaper PDF

The PDF is `index.html` printed. From a checkout with Playwright available (e.g. the app repo's `v2/`):

```js
// node gen-wp.mjs   (run from designate/v2 so playwright resolves)
import { chromium } from "@playwright/test";
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto("file:///ABSOLUTE/PATH/designate-trust/index.html", { waitUntil: "networkidle" });
await page.emulateMedia({ media: "print" });
await page.pdf({
  path: "ABSOLUTE/PATH/designate-trust/whitepaper.pdf",
  format: "Letter",
  margin: { top: "0.9in", bottom: "0.9in", left: "0.9in", right: "0.9in" },
  printBackground: true,
  displayHeaderFooter: true,
  headerTemplate: "<span></span>",
  footerTemplate: `<div style="font: 8pt 'Segoe UI', sans-serif; color: #575E6A; width: 100%; padding: 0 0.9in; display: flex; justify-content: space-between;"><span>Designate Security Whitepaper — vX.Y · YYYY-MM-DD</span><span class="pageNumber"></span></div>`,
});
await browser.close();
```

Update the footer template's version/date to match the page stamp.
