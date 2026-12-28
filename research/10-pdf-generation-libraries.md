# Track 10 — Client-Side PDF Generation Libraries for TT Payslip

**Research date:** 2026-12-23
**Target stack:** React 19 + Vite 6/7 + Tailwind v4 + TypeScript + Tauri v2 (offline desktop WebView + static web build)
**Scope:** Choosing the PDF engine for payslip export and the offline font-bundling strategy.

---

## 1. TL;DR — Single Recommendation

> **Use `@react-pdf/renderer` (pin `4.9.2`, MIT) with React 19.3.x and Bundle Inter static WOFF weights locally via `@fontsource/inter` `?inline` imports.**
>
> Render each payslip from its immutable snapshot as a pure React component (`<PayslipDocument snapshot={...} />`) via `pdf(<PayslipDocument ... />).toBlob()`, convert to `Uint8Array`, and save through Tauri's `dialog.save()` + `fs.writeFile()` (with a Blob-download fallback in the web build). Lazy-load the renderer + document chunk on first export so the main app bundle is unaffected.
>
> **Runner-up:** `pdfmake@0.3.16` (MIT) — technically stronger at complex multi-page tables, but imperative document definitions, a separate `@types/pdfmake` package, a 0.3.0 VFS API migration, and an 855 KB default Roboto VFS make it a worse fit for a React/TS-first payslip app.

**Why `@react-pdf/renderer` wins here:** it is the only option that keeps the payslip as declarative React/TSX (same data model as the on-screen preview), supports embedded fonts fully offline from base64 data URLs, supports PNG/JPEG (and, in 4.9.2, SVG) logo data URLs, has `fixed` repeating headers/footers with `pageNumber`/`totalPages`, returns a `Blob` directly, and adds **zero Node polyfills** on current Vite. A payslip is a simple 1–2 page, 2–4 column document — well inside its table capabilities.

**Not recommended as primary:**

- **jsPDF + jspdf-autotable** — smallest bundle and a great table plugin, but you hand-position every section in x/y coordinates; custom fonts require loading TTF files as base64 (no WOFF/WOFF2); typography is weaker; multi-section page flow is manual.
- **Browser Print CSS + `window.print()`** — no programmatic PDF bytes/Blob; in Tauri it opens the OS print dialog (macOS requires `core:webview:allow-print`), requires the user to choose "Save as PDF", leaks default browser headers/footers, cannot set the output path/filename, and has no silent cross-platform print-to-PDF API. Acceptable only as an optional secondary "Print" button.
- **`jsPDF.doc.html()` / html2canvas** — rasterizes text (not selectable/searchable), bloats files, and stock `html2canvas@1.4.1` (last release Jan 2022) does not understand Tailwind v4's `oklch()` colors; would require `html2canvas-pro`. Avoid.

**Verified in a scratch Vite app during this research (2026-12-23):** With React `19.3.1`, Vite `7.3.8` **and** Vite `6.4.6`, `@vitejs/plugin-react@5.2.0`, no Node polyfills and no special Vite config, all three libraries built cleanly and generated valid PDFs in headless Chromium:

| Test | Result |
|---|---|
| `@react-pdf/renderer@4.9.2`, 6-row payslip | 13,328 B, 1 page, ~88 ms (first run incl. font load) |
| `@react-pdf/renderer@4.9.2`, 90-row table | 23,165 B, 3 pages, ~113 ms; embedded subset `Inter-Regular`/`Inter-Bold`; PNG logo + SVG data-URL logo both rendered |
| `pdfmake@0.3.16`, 90-row table, built-in Roboto VFS | 23,712 B, 3 pages, ~49 ms; embedded subset `Roboto-Regular`/`Roboto-Medium` |
| `jspdf@4.2.1` + `jspdf-autotable@5.0.9`, 90-row table | 75,762 B, 3 pages; PNG logo OK; default font emitted as non-embedded `/Helvetica` |
| Vite production builds | Vite 6.4.6 and 7.3.8 both succeeded with zero config/polyfills |

> Note: current latest Vite is `8.4.5` (Dec 2026), and `@vitejs/plugin-react@6.x` now requires Vite 8. For Vite 7 stay on `@vitejs/plugin-react@5.2.0` (peer: `vite ^4.2 || ^5 || ^6 || ^7 || ^8`). Nothing in the PDF stack depends on Vite 8.

---

## 2. Versions, Licenses, Activity (as of 2026-12-23)

| Package | Latest | Published / last release | License | Weekly npm downloads (approx.) | GitHub activity | TypeScript |
|---|---|---|---|---|---|---|
| `@react-pdf/renderer` | **4.9.2** | 2026-11-26 (4.9.0 Aug 2026) | MIT | ~10.6M | `diegomura/react-pdf` ~16.9k★, pushed 2026-12-21, 293 open issues | Built-in types |
| `pdfmake` | **0.3.16** | 2026-12-04; 0.3.0 on 2026-01-01 | MIT | ~5.8M | `bpampuch/pdfmake` ~12.4k★, pushed 2026-12-22, 184 open issues | Separate `@types/pdfmake@0.3.6` (2026-12-10) |
| `jspdf` | **4.2.1** | 2026-03-17 (4.0.0 on 2026-01-03) | MIT | ~22.8M | `parallax/jsPDF` ~31.3k★, pushed 2026-12-21; release cadence slowed in 2026 | Built-in types |
| `jspdf-autotable` | **5.0.9** | 2026-10-15 | MIT | ~6.5M | Active | Built-in types |
| `html2canvas` | 1.4.1 | **2022-01-22** (repo pushed 2024-07) | MIT | — | ~31.9k★, 1,052 open issues — effectively unmaintained | Built-in |
| `html2canvas-pro` | 2.6.9 | 2026-12-21 | MIT | — | Actively maintained fork; supports modern CSS colors | Built-in |
| `@fontsource/inter` | **5.3.2** | 2026-12-12 | **OFL-1.1** | — | Ships static WOFF + WOFF2 per weight | N/A |
| `@tauri-apps/api` | 2.13.0 | 2026-12-13 | MIT/Apache-2.0 | — | — | Built-in |
| `@tauri-apps/plugin-dialog` | 2.9.0 | 2026-11-30 | MIT/Apache-2.0 | — | — | Built-in |

**Bundle sizes measured from a production Vite build (minified / gzip):**

| Library set | JS chunk(s) | Minified | Gzip |
|---|---|---|---|
| `@react-pdf/renderer` + React 19 + ReactDOM + 3 inline Inter WOFFs (400/600/700) | 1 chunk | **1,667 kB** (Vite 6) / ~1,619 kB (Vite 7 test, 2 fonts) | **~646 kB** |
| `pdfmake` browser bundle | `pdfmake.js` | 866 kB | 321 kB |
| `pdfmake` default fonts | `vfs_fonts.js` (Roboto x4) | 855 kB | 465 kB |
| **pdfmake total (default VFS)** | | **1,721 kB** | **~787 kB** |
| `jspdf` ES build | `jspdf.es.min.js` | 380–384 kB | 123–126 kB |
| `jspdf-autotable` | plugin | 31 kB | 10 kB |
| **jsPDF + AutoTable total (table only)** | | **~412 kB** | **~133 kB** |
| jsPDF optional `html()` path (lazy chunks also emitted) | `html2canvas.esm` 201 kB, `purify.es` 34 kB, `index.es` (canvg) 169 kB | ~404 kB extra | ~118 kB extra |
| `@fontsource/inter` latin WOFF per weight (`inter-latin-{400,600,700}-normal.woff`) | — | 30,696 / 31,260 / 31,320 B | ~93 kB raw; ~124 kB as base64 data URLs |

> Because `@react-pdf/renderer` is ~1.6 MB minified with React, **always dynamic-import the PDF module** (`const { renderPayslipPdf } = await import('@/pdf/renderPayslip')`). In a Tauri desktop app it is on local disk, so first-export load is a few milliseconds; on web it is a one-time lazy chunk.

---

## 3. Requirement Profile for T&T Payslips

What the PDF engine must do for this app (from Tracks 8/9/13):

- **A4 portrait**, 1 page typical, 2 pages worst case (many earnings/deductions line items, multi-employee batch "all payslips in one PDF" optional).
- Header: employer legal/trading name, address, contacts, logo (PNG/JPEG/SVG upload, stored in IndexedDB), BIR/NIS employer numbers.
- Employee + period block, Monday dates / contribution weeks.
- **Itemized earnings, statutory deductions (NIS Employee, Health Surcharge, PAYE), voluntary deductions, net pay (prominent)**, employer statutory contributions clearly separated, YTD table.
- **Right-aligned TT$ amounts with exact decimal alignment** (two decimals, tabular figures).
- Repeating header/footer with `Page X of Y`, generated-at/remittance note.
- **100% offline in Tauri** — no CDN fonts, no Google Fonts, no remote image fetch.
- Output as `Blob` / `Uint8Array` to hand to Tauri's native Save dialog (`dialog.save` + `fs.writeFile`) and IndexedDB archive; browser fallback via Blob download.
- Legal-safe text: selectable, searchable, embedded fonts; deterministic repeatability from the stored payslip snapshot.
- Small enough and maintainable enough for a small-business desktop utility.

---

## 4. Library Deep-Dives

### 4.1 `@react-pdf/renderer@4.9.2` (MIT) — Recommended

**Architecture:** React custom renderer (`@react-pdf/reconciler`) + Yoga flexbox layout (`@react-pdf/layout`) + PDFKit 0.21.0 renderer. Produces real vector PDFs with embedded font subsets and selectable text.

#### Vite 6/7 + React 19 compatibility — **Pass (tested), with historical caveats**

- **React 19 support:** peer range `^16.8 || ^17 || ^18 || ^19`; React 19 support added in 4.1.0 (Nov 2024). React 19.2 initially broke the renderer (`TypeError: Cannot read properties of null (reading 'props')`, reconciler mismatch — issue #3223); fixed by the React 19.2 reconciler in `@react-pdf/reconciler@2.0.0` (PR #3224, Dec 2025), and the owner closed/asked users to update to latest in Nov 2026. The PR author noted some non-fatal console errors could still appear under certain circumstances, so monitor console errors in E2E. **I ran 4.9.2 against React 19.3.1 in headless Chromium and it rendered correctly with no console errors.**
- **Vite:** fresh production builds on **Vite 6.4.6 and Vite 7.3.8** succeeded with default config and no Node polyfills; runtime rendering succeeded in Chromium. The modern packages ship browser builds (`pdfkit@0.21.0` has a `browser` export; `@react-pdf/image` bundles its own Buffer shim; `@react-pdf/font` uses `fetch`/`atob`).
- **Historical note:** old issues (#1847 "Buffer is not defined", #2758, #3111, #2454 "Vite 5 + vite-plugin-node-polyfills breaks zlib/stream") circulate widely and many blogs tell you to add `vite-plugin-node-polyfills`, `buffer`, `global: 'globalThis'`, etc. **Do not follow these with 4.9.x** — they are stale and can re-introduce the Vite 5 zlib/stream crash. Keep `vite.config.ts` clean; if a future dev-server optimize quirk appears, the first lever is `optimizeDeps.include: ['@react-pdf/renderer']` / `--force`, not polyfills.
- **Version pinning discipline:** because the reconciler is tightly coupled to React internals, pin `react`, `react-dom`, and `@react-pdf/renderer` together and keep a PDF smoke test in CI (see §7).

#### Offline font embedding — **Excellent (tested)**

- `Font.register({ family, fonts: [{ src, fontWeight, fontStyle }] })`; `src` is a **string**: a URL or a `data:...;base64,...` data URL. (It is not an `ArrayBuffer` — `isDataUrl()` calls string methods on `src`.)
- **WOFF and TTF are supported; WOFF2 and variable fonts are not.** Use the static `.woff` files from `@fontsource/inter` (or static `.ttf` from the Inter release zip).
- Data URLs are decoded in-browser with `atob` + `fontkit.create()` — **no network request at all**; font is subset-embedded into the PDF (`/BaseFont /ABCDEF+Inter-Regular` verified in output).
- Failures are not permanently cached in `@react-pdf/font@4.2.0` (`loadResultPromise` resets on error), but registration should still happen once at module scope.
- Font family/weight/style resolution matches React-PDF text style (`fontWeight: 400 | 600 | 700`, `fontStyle: 'normal'`). Standard PDF fonts (Helvetica, Courier, Times) exist as fallbacks but are not embedded — do not rely on them for consistent TT$ output.

#### Logo support — **Excellent**

- `<Image src={dataUrl} style={{ width, height, objectFit }} />` accepts PNG and JPEG base64 data URLs (tested); data URLs can also be passed as `{ uri }` with `format`.
- **SVG in 4.9.2:** `@react-pdf/image@3.1.3` depends on `@react-pdf/svg` (`parseSvg`), and `src="data:image/svg+xml;base64,..."` rendered successfully in our test. SVG support is partial (paths/shapes/gradients; text, filters, masks, CSS in SVG are unreliable). **Recommendation:** rasterize uploaded SVG to PNG via `<canvas>` at upload time (2x/3x target size, sanitize first with DOMPurify), and store the PNG data URL in IndexedDB — then rendering is 100% predictable.
- No remote image URLs should ever be passed (offline Tauri, CSP, privacy).

#### Tables & alignment — **Good (manual flex rows)**

- No built-in `<Table>` component. Compose tables from `<View style={{ flexDirection: 'row' }}>` with fixed-width or percentage columns and `<Text>` cells.
- For payslips (2–4 columns: description, earnings, deductions, balance) this is straightforward and crisp: vector borders via `borderBottomWidth`, right-aligned amount columns, fixed widths in pt/%.
- Use `fontFeatureSettings: ['tnum']` on numeric text to activate Inter's tabular figures (verified supported by `@react-pdf/stylesheet` / textkit) so decimals line up exactly.
- Third-party table helpers (e.g. `ag-media/react-pdf-table`) exist but have documented page-wrapping/header limitations; not worth the dependency for payslips.
- Caveats: no `border-collapse`; column widths must be explicit; long unbroken strings (e.g. employee IDs) need `fontFeatureSettings`/smaller font or hyphenation control. Disable automatic hyphenation (`Font.registerHyphenationCallback(word => [word])`) to avoid splitting IDs/amounts awkwardly.

#### Multi-page overflow — **Excellent for payslip scope**

- Automatic pagination with `wrap={false}` on each row (row jumps whole to next page; fixes the classic mid-row split) — verified 90 rows → 3 pages.
- `<View fixed>` repeats the running header on every page; footer `<Text fixed style={{ position: 'absolute', bottom: 24, left: 36, right: 36 }} render={({ pageNumber, totalPages }) => \`Page ${pageNumber} of ${totalPages}\`} />` — verified "Page X of 3".
- `break` forces a new page; `minPresenceAhead` avoids orphaned headings; `maxLines` + `textOverflow: 'ellipsis'` guards long labels.
- Known caveat (#3023): a `fixed` element repeats on **every** page of the document, including pages created by content after the table. Since a payslip is header + one table + summary/YTD on 1–2 pages, either (a) put only the document header/footer in `fixed` and let the table header be non-fixed, or (b) keep table header fixed and ensure trailing blocks fit / place summary inside `wrap={false}` groups. A deterministic way to fully control this is chunking rows into explicit `<Page>` elements (payslips rarely exceed a handful of rows anyway).
- More than 5–6 deduction lines or multi-employee combined PDFs can be handled with one `<Page>` per employee in a single `<Document>`.

#### Output for Tauri — **Excellent (tested)**

- `const blob = await pdf(<PayslipDocument snapshot={s} />).toBlob();` → `Blob` (`application/pdf`), then `new Uint8Array(await blob.arrayBuffer())` → `writeFile(path, bytes)`. `renderToBuffer` is the Node-only stream API; in browser use `toBlob()`.
- Average measured generation: ~85–115 ms per payslip including font load; subsequent renders are faster.

#### TypeScript & testability — **Excellent**

- First-class JSX types (`Document`, `Page`, `View`, `Text`, `Image`, `Font`, `StyleSheet`); document props take typed app data.
- Components are pure; view-model builders are unit-testable. PDF generation itself can be tested in Vitest browser mode or Playwright (see §7). `Document` accepts `title`, `author`, `subject`, `creator`, `creationDate`, `modificationDate` — set dates from the payslip snapshot for stable metadata.

#### Weaknesses

- Bundle weight (~1.6 MB with React; lazy-load it).
- React reconciler coupling: a future React major/minor may temporarily break it (19.2 precedent). Mitigate with version pinning + smoke test; keep the renderer behind a single adapter module.
- No native table component; flex-row tables need explicit widths.
- No hyphenation engine issue: mostly fine for English/T&T payslips.
- 293 open issues on GitHub (many are support/usage questions); release cadence is healthy.

---

### 4.2 `pdfmake@0.3.16` (MIT) — Runner-up

**Architecture:** Declarative JSON document definition (`content`, `styles`, `header`/`footer`) rendered by PDFKit 0.21.0 with a built-in table layout engine. Battle-tested for invoices/reports.

#### Vite 6/7 compatibility — **Good (tested), API footguns**

- **0.3.x changed font loading.** Correct browser import (verified in our test on Vite 7 + headless Chromium):

  ```ts
  import pdfMake from 'pdfmake/build/pdfmake';
  import pdfFonts from 'pdfmake/build/vfs_fonts';
  pdfMake.addVirtualFileSystem(pdfFonts);
  ```

  Old 0.1/0.2 snippets (`pdfMake.vfs = pdfFonts.pdfMake.vfs` or `pdfMake.vfs = pdfFonts`) crash in 0.3 with `Cannot read properties of undefined (reading 'vfs')` or are ignored. Import order matters if using side-effect imports; `addVirtualFileSystem` works regardless of order. Many blogs/StackOverflow answers are stale.
- Build succeeded on Vite 6.4.6 and 7.3.8 and rendered a 3-page PDF in headless Chromium with **no Node polyfills**; the browser bundle embeds its own buffer/stream/zlib shims.
- There is no official ESM source; you import the UMD/browser `build/pdfmake.js`, which Vite handles but produces a ~866 KB chunk. TypeScript needs @types/pdfmake.

#### Offline fonts — **Excellent**

- Built-in `vfs_fonts.js` embeds Roboto Regular/Medium/Bold/Italic as base64 (855 KB). Verified subset embedding (`Roboto-Regular`, `Roboto-Medium`).
- Custom fonts: add base64 font files to the VFS (`pdfMake.addVirtualFileSystem({ 'Inter-Regular.ttf': b64, ... })`) and map them with `pdfMake.addFonts({ Inter: { normal: 'Inter-Regular.ttf', bold: 'Inter-Bold.ttf', ... } })`. Fonts must be TTF/OTF (PDFKit). Because the built-in VFS is 855 KB, generate a custom trimmed VFS or pass only your base64 fonts at runtime (skipping `vfs_fonts.js`) to save bundle weight.
- Fully offline and deterministic.

#### Logo support — **Excellent**

- `{ image: 'data:image/png;base64,...', width: 72 }` for PNG/JPEG (verified PNG logo in test).
- Inline SVG supported via `{ svg: '<svg ...>...</svg>' }` (uses `@pdfmake/svg-to-pdfkit`). SVG data URL images should be converted/rasterized similarly to React-PDF for reliability.

#### Tables & alignment — **Best-in-class**

- Native table engine: `headerRows: 1`, `dontBreakRows: true`, per-column widths (`['*', 'auto', 80]`), `colSpan`/`rowSpan`, `fillColor`, `alignment: 'right'`, `layout` presets or custom layout functions. No hand-rolled flex math. For dense/wide/multi-section tables this is unambiguously better than React-PDF.

#### Multi-page overflow — **Best-in-class**

- Header/footer callbacks receive `(currentPage, pageCount)` (verified `Page 3 of 3`); `headerRows` repeat automatically on every page; `dontBreakRows` keeps rows atomic; `pageBreakBefore`; very mature pagination used by thousands of report generators.

#### Output — **Excellent**

- `pdfMake.createPdf(dd).getBlob()` returned a `Blob` in our browser test (0.3 returns Promises). Also documented: `getBase64()`, `getBuffer()`, `download()`, `open()`, `print()`. Convert Blob → `Uint8Array` for Tauri.

#### TypeScript, React fit, testability — **Adequate**

- Separate `@types/pdfmake@0.3.6`; deep browser imports and `addVirtualFileSystem` often need casts (`(pdfMake as any).addVirtualFileSystem(...)`); the doc-definition type is loose (`any`-ish in places).
- No React integration: you maintain a separate builder mapping payslip snapshots → `docDefinition`. Previewing requires generating the PDF or building a parallel HTML preview. In a React app this means two rendering descriptions to keep in sync (though the payslip model is shared).
- Unit-testable as a pure function returning a doc definition; PDF output needs the same browser/Playwright smoke tests as React-PDF.
- 0.3.0 (Jan 2026) was a significant internal change (back to upstream `pdfkit`, dropped IE, Node 20+, VFS API) — still receiving frequent patch releases (0.3.14–0.3.16 in Nov–Dec 2026), so pin versions.

#### Weaknesses

- Largest default payload (~1.72 MB min / ~787 KB gz with Roboto VFS); trimmable but requires build tooling or runtime VFS.
- Imperative API in a React 19 TSX codebase; loose TypeScript ergonomics; 0.3 migration footguns; no component preview.

---

### 4.3 `jspdf@4.2.1` (MIT) + `jspdf-autotable@5.0.9` (MIT)

**Architecture:** Imperative canvas-like drawing API (`doc.text`, `doc.line`, `doc.rect`, …) with absolute coordinates in mm/pt; `jspdf-autotable` adds table generation; `doc.html()` optionally rasterizes DOM through `html2canvas`.

#### Vite compatibility — **Good (tested)**

- ESM build `dist/jspdf.es.min.js` (380–384 KB / ~123–126 KB gz) works in Vite 6/7 with no polyfills; `jspdf-autotable` ESM (31 KB / 10 KB gz) peer-supports jsPDF `^2 || ^3 || ^4`.
- jsPDF dynamically imports optional deps (`html2canvas`, `dompurify`, `canvg`/`canvg`-adjacent `index.es`); Vite emits lazy chunks for them (~404 KB / ~118 KB gz extra in `dist`) even when unused, unless aliased/externalized. They are not downloaded unless `doc.html()` is called.
- 4.0.0 (Jan 2026) only broke the Node build (fs read restricted by default); browser usage unaffected. Multiple security advisories were fixed between 4.1.0 and 4.2.1 — **require `>=4.2.1`** and keep updating.

#### Offline fonts — **Fair / manual**

- Built-in standard fonts (Helvetica, Courier, Times) are **not embedded** (verified `/BaseFont /Helvetica` with no subset prefix) — appearance varies by PDF viewer. For consistent TT$ typography you must embed a font.
- Only TTF is supported: `doc.addFileToVFS('Inter-Regular.ttf', base64Ttf); doc.addFont('Inter-Regular.ttf', 'Inter', 'normal'); doc.setFont('Inter')`. Static TTF files are much larger than WOFF (~300–700 KB per weight; variable TTF not reliably supported). No WOFF/WOFF2 support. No complex text shaping (fine for English/T&T).

#### Logo — **Excellent**

- `doc.addImage(pngDataUrl, 'PNG', x, y, w, h)` works (tested). JPEG likewise. SVG requires `canvg`/`svg2pdf` integration (extra dependency, maintained outside core) — rasterize SVG to PNG beforehand, same as other options.

#### Tables — **Good with AutoTable**

- `autoTable(doc, { head, body, startY, theme, columnStyles, headStyles, didDrawPage })` handles the line-item table well: repeat headers, row splitting across pages, right-aligned numeric columns, fills/borders. Verified 90 rows → 3 pages.

#### Multi-page flow — **Weakest of the three**

- AutoTable paginates the table, but everything else (header block, logo, employee/period grid, net-pay callout box, YTD table, employer contributions, notes, footers) is absolute positioning. You become your own layout engine: track Y cursor, estimate heights, call `doc.addPage()` before overflow, re-draw repeating header/footer on each page via hooks. Multi-section payslips with variable line-item counts are where layout bugs (overlap/clipping) will live.
- Page numbers require manual `doc.getNumberOfPages()` in `didDrawPage` or after building.

#### Output, TS, testability, bundle

- Output: `doc.output('arraybuffer')` / `doc.output('blob')` — easy `Uint8Array` for Tauri (tested arraybuffer).
- Bundle: **smallest** (~412 KB min / ~133 KB gz for jsPDF + AutoTable).
- TypeScript: built-in types (`types/index.d.ts`), AutoTable types; options are loose/any-heavy.
- Testability: imperative function, easy byte assertions; layout correctness needs visual/integration tests. Text is selectable in output.
- Maintenance: repo active, but last release Mar 2026 (9 months) vs monthly releases for React-PDF/pdfmake.

#### `doc.html()` / html2canvas option

- `doc.html(el)` relies on `html2canvas` (stock 1.4.1 last released Jan 2022, 1,052 open issues) and `dompurify` for strings; jsPDF's optional dependency is pinned to `html2canvas ^1.0.0-rc.5`.
- **Output is a raster image**: text is not selectable/searchable, files are large (uncompressed image data; an 8 KB logo can become ~270 KB in the PDF per third-party test), and 300-DPI scaling is needed for print sharpness.
- **Tailwind v4 incompatibility:** Tailwind v4 emits `oklch()` colors; stock `html2canvas` does not parse modern CSS color functions, so colors can fail/black out. Would need `html2canvas-pro@2.6.9` which jsPDF does not wire by default.
- Verdict: **avoid** for a payroll record; only consider `html2canvas-pro` + jsPDF as a last-resort "print what's on screen" fallback outside this app.

---

### 4.4 Browser Print CSS (`@media print` + `window.print()`)

**What works:** `window.print()` is supported by Tauri on all desktop platforms (per Tauri `Webview::print` docs: the Rust method is macOS-only, but `window.print()` works everywhere). On macOS Tauri routes `window.print()` through the `webview.print` command — **the capability `core:webview:allow-print` must be added to `src-tauri/capabilities/default.json`** (not included in `core:default`), otherwise nothing happens and devtools logs `webview.print not allowed. Permissions associated with this command: core:webview:allow-print` (or in release: `Command plugin:webview|print not allowed by ACL`). On Windows (WebView2) and Linux (WebKitGTK), the WebView shows its own print dialog without an extra Tauri permission.

**Limitations that disqualify it as the primary export path:**

1. **No programmatic PDF bytes.** `window.print()` opens a modal OS print dialog. The user must pick "Save as PDF" (macOS PDF menu), "Microsoft Print to PDF" (Windows), or "Print to File" (Linux), then choose a filename/location. The app cannot save to a deterministic path, cannot name the file automatically without a save-dialog dance, cannot cancel/await completion reliably, and cannot put the PDF into the archive/email workflow as bytes.
   - Tauri has **no cross-platform silent print-to-PDF API** (`wry` issue #707): macOS needs `WKWebView printOperationWithPrintInfo:` with `NSPrintSaveJob`, Windows needs `ICoreWebView2_7::PrintToPdf` / `PrintToPdfStream`, Linux needs WebKitGTK print-to-pdf — three separate Rust implementations via `with_webview()` and platform crates; WebView2's `PrintToPdf` renders the current viewport layout (responsive pages need forcing print width) and Chromium will shrink the entire document if anything overflows horizontally; macOS `NSPrintOperation` in wry passes `None` as delegate so Tauri's print command returns before the dialog finishes.
2. **Uncontrolled headers/footers.** WebView2/Chromium system print defaults add date, title, URL, page numbers; the app cannot style them. CSS `@page` margin boxes (`@bottom-center { content: "Page " counter(page) " of " counter(pages) }`) are not supported in Chromium/WebView2 (limited WebKit support on macOS → inconsistent across Tauri platforms). You rely on user unchecking "Headers and footers".
3. **Print styling inconsistencies.** Background colors/fills are omitted unless the user enables "Background graphics" (or `-webkit-print-color-adjust: exact`/`print-color-adjust: exact` is respected); page margins/size/scale come from the OS dialog; pagination of complex flex/grid layouts varies by engine (WKWebView vs Blink vs WebKitGTK), and `break-inside: avoid` support on table rows is inconsistent. Repeating `<thead>` generally works in browsers, but exact payslip pagination across 3 WebView engines is not guaranteed.
4. **Tauri-specific quirks:** `iframe.contentWindow.print()` does not work in Tauri (tauri#13451); print CSS isolation requires rendering a dedicated hidden print container; macOS print entitlement (`com.apple.security.print`) is needed for sandboxed/notarized hardened-runtime apps when printing; Tauri's `Webview::print()` is macOS-only and fires-and-forgets (no completion callback), a known trap for cleaning up print DOM.
5. **Not testable for bytes.** You can test HTML print CSS via Playwright's `page.pdf()` (Chromium) but that is *not* what WKWebView/WebKitGTK will produce; no Blob for snapshot/archive tests.

**Where it's still useful:** an optional "Print" button for users who want a quick physical print, using a dedicated print-only component; not the export pipeline. If the app only needs "print" and never "save PDF", it's viable — but a payslip app needs archival PDFs, email attachments, and deterministic names.

---

## 5. Weighted Scorecard

Scale 1–5 (5 = best). Weights reflect this app's priorities (offline Tauri delivery, exact TT$ layout, deterministic PDF files).

| Criterion | Weight | @react-pdf/renderer 4.9.2 | pdfmake 0.3.16 | jsPDF 4.2.1 + AutoTable 5.0.9 | Print CSS + `window.print()` |
|---|---:|---:|---:|---:|---:|
| Vite 6/7 compat / zero Node polyfill crashes | 15% | **4.5** (tested clean; stale polyfill folklore, React reconciler sensitivity) | **4.0** (tested clean; 0.3 VFS API footguns, UMD) | **4.5** (tested clean; optional lazy chunks) | **5.0** (zero deps) |
| Offline font embedding (no CDN) | 15% | **5.0** (WOFF/TTF data URL, verified subset) | **5.0** (VFS base64, built-in Roboto) | **3.0** (TTF only, manual, default not embedded) | **4.0** (local `@font-face` works, must await `document.fonts.ready`) |
| PNG/JPEG/SVG base64 logo | 8% | **5.0** (PNG/JPEG/SVG data URL tested; rasterize SVG for safety) | **4.5** (PNG/JPEG data URL tested; inline SVG via svg-to-pdfkit) | **5.0** (PNG/JPEG; SVG needs canvg) | **5.0** (native `<img>` handles all) |
| Tables & exact alignment | 15% | **4.0** (flex rows, explicit widths, `tnum`) | **5.0** (native table engine) | **4.5** (AutoTable strong; rest manual) | **4.5** (HTML tables great; print CSS quirks) |
| Multi-page overflow (repeat headers, page numbers) | 12% | **4.0** (`wrap=false`, `fixed`, pageNumber/totalPages; `fixed` repeats beyond table caveat) | **5.0** (headerRows, dontBreakRows, header/footer callbacks) | **3.0** (only tables auto-flow; manual layout engine) | **2.5** (browser/OS dependent pagination, no reliable page counters in Chromium, default headers) |
| Uint8Array/Blob output for Tauri Save | 10% | **5.0** (`toBlob()`) | **5.0** (`getBlob()` tested) | **5.0** (`output('arraybuffer'/'blob')`) | **1.0** (no bytes; OS dialog only; silent save needs 3 Rust platforms) |
| Bundle size | 5% | **2.5** (~1.6 MB min / ~646 KB gz with React + fonts; lazy-load) | **2.0** (~1.72 MB min / ~787 KB gz default VFS; trimmable) | **4.5** (~412 KB min / ~133 KB gz) | **5.0** (0 KB) |
| Maintenance & activity | 8% | **4.5** (4.9.2 Nov 2026, pushed Dec 2026; 293 open issues) | **4.5** (0.3.16 Dec 2026, frequent patches) | **4.0** (active repo; last release Mar 2026; security fixes through 4.2.1) | **5.0** (platform) |
| TypeScript support | 7% | **5.0** (built-in, JSX typed) | **3.5** (external `@types/pdfmake`, deep-import casts) | **4.0** (built-in, loose options) | **5.0** (n/a) |
| Testability | 5% | **5.0** (pure components, Blob output, browser test) | **4.0** (pure doc definition, Blob output) | **4.0** (pure function, bytes output) | **2.0** (visual/OS dependent, no bytes) |
| **Weighted total (out of 5)** | 100% | **4.49** | **4.47** | **4.08** | **3.93** |

The top two are close on paper: pdfmake wins tables/pagination, React-PDF wins React/TS integration, font simplicity, and smaller default payload. **Tie-breaker for this app:** payslips are simple tables in a React/TSX codebase; maintaining a single React view model and component-driven PDF (with typed props, one language, and a small adapter surface) outweighs pdfmake's table-engine advantage. Choose pdfmake only if multi-employee, multi-page, many-column report tables become a core feature.

---

## 6. Decision Rationale (Detailed)

1. **Single source of truth in React/TypeScript.** The payslip snapshot (Tracks 8/9/11) maps directly to a `<PayslipDocument>` JSX tree. No second document-definition schema or coordinate math. Preview and PDF share the same view-model builder, so what the user sees is what gets generated.
2. **True offline operation.** Fonts are base64 data URLs in the bundle; logos are data URLs from IndexedDB; zero network/CDN/CSP relaxations needed for PDF rendering. Tauri desktop gets identical output to the web build.
3. **Validated current-stack compatibility.** React 19.3.1 + Vite 6.4.6/7.3.8 + TS produced valid PDFs with no polyfill hacks. The historical Buffer/Vite crashes are fixed in the current browser builds.
4. **Right-sized table solution.** Payslips have 2–4 columns and <30 line items. Flex-row tables with `tnum`, explicit widths, `wrap={false}` rows, and `fixed` header/footer cover this cleanly; verified multi-page behavior with 90 rows.
5. **Deterministic archival + Tauri save.** `Blob` → `Uint8Array` works directly with `dialog.save()` + `fs.writeFile()` (selected path auto-added to fs scope) and the web fallback anchor download.
6. **Risk is bounded and mitigable.** Main risk is React reconciler coupling after a React upgrade. Mitigate by pinning `react`/`react-dom`/`@react-pdf/renderer`, isolating PDF code behind `src/pdf/*`, and adding a Playwright smoke test asserting `%PDF-`, page count, and key text. If a future React upgrade blocks React-PDF, the adapter module makes switching to pdfmake a contained change.
7. **Runner-up trigger.** If product scope adds "generate combined multi-employee payroll register with repeating multi-section tables and >3 pages", re-evaluate pdfmake 0.3.x — its table engine and header/footer callbacks are stronger and it is equally offline/testable.

---

## 7. Implementation Notes for `@react-pdf/renderer`

### 7.1 Module layout

```
src/pdf/
  fonts.ts               # register Inter weights once (data URLs via ?inline)
  format.ts              # formatTTD(), date formatting, amount cent alignment
  theme.ts               # colors, spacing, font sizes (plain objects, not Tailwind)
  PayslipDocument.tsx    # pure <Document> built from PayslipSnapshot
  renderPayslip.ts       # dynamic import boundary; pdf(...).toBlob() -> Uint8Array
  savePdf.ts             # isTauri() ? dialog.save + fs.writeFile : blob download
```

- **Lazy-load:** `renderPayslip.ts` (and its PDF-only chunk) should be imported with `await import('./pdf/renderPayslip')` on export click. This keeps ~1.6 MB out of the initial app load.
- **No Tailwind inside PDF:** React-PDF does not consume CSS/Tailwind. Define StyleSheet constants in `theme.ts` (colors as hex, 8pt spacing grid, fontSize 7–18). Tailwind v4's `oklch` colors are irrelevant to the PDF renderer — convert brand colors to hex once.
- **Snapshot-driven:** pass the frozen payslip snapshot (rates, Monday dates, earnings/deductions line items, YTD, employer contributions) — never live-computed totals. Store the PDF bytes (or re-render deterministically from snapshot) for history.

### 7.2 Failing-safe API surface

```ts
// src/pdf/renderPayslip.ts
import type { PayslipSnapshot } from '@/domain/payslip';
import { ensurePdfFonts } from './fonts';

export async function renderPayslipPdf(snapshot: PayslipSnapshot): Promise<Uint8Array> {
  ensurePdfFonts();
  const [{ pdf }, { PayslipDocument }] = await Promise.all([
    import('@react-pdf/renderer'),
    import('./PayslipDocument'),
  ]);
  const blob = await pdf(<PayslipDocument snapshot={snapshot} />).toBlob();
  return new Uint8Array(await blob.arrayBuffer());
}
```

> JSX in a `.ts` file is not allowed — name it `renderPayslip.tsx` (or use `createElement`). Dynamic-import the module from the UI: `const { renderPayslipPdf } = await import('@/pdf/renderPayslip');`.

### 7.3 Table & pagination recipe

```tsx
const COL = { desc: '46%', ref: '14%', earn: '20%', ded: '20%' } as const;
const num = { textAlign: 'right', fontFeatureSettings: ['tnum'] } as const;

<Page size="A4" style={styles.page}>
  <View style={styles.headerRow} fixed>…logo, employer, payslip title…</View>

  <View style={styles.tableHead} fixed>
    <Text style={{ width: COL.desc }}>Description</Text>
    <Text style={[num, { width: COL.earn }]}>Earnings (TT$)</Text>
    <Text style={[num, { width: COL.ded }]}>Deductions (TT$)</Text>
  </View>

  {snapshot.earnings.map((line) => (
    <View key={line.id} style={styles.row} wrap={false}>
      <Text style={{ width: COL.desc }}>{line.label}</Text>
      <Text style={[num, { width: COL.earn }]}>{formatTTD(line.cents)}</Text>
      <Text style={[num, { width: COL.ded }]}>—</Text>
    </View>
  ))}

  <View wrap={false} style={styles.summaryBlock}>…Net Pay, employer NIS, YTD…</View>

  <Text fixed style={styles.footer}
    render={({ pageNumber, totalPages }) =>
      `Page ${pageNumber} of ${totalPages} · Generated from saved payroll snapshot`} />
</Page>
```

Notes:
- Keep the column widths shared between header and rows (one `COL` constant) for exact alignment.
- `fontFeatureSettings: ['tnum']` works with Inter (see `@react-pdf/stylesheet` type `FontFeatureSetting`).
- If a table header must repeat **only** while the table continues (not on pages created by trailing sections), either keep the fixed element to the document-level header/footer and render the column header as a normal row, or chunk rows into explicit `<Page>`s. For a single payslip, the simpler setup (fixed document header + fixed footer + non-fixed table head, `wrap={false}` rows) is usually enough because the summary fits on page 1–2.
- Use `minPresenceAhead={48}` on section headings to avoid orphan headings; `break` before YTD if you want a clean second page.

### 7.4 Tauri save flow

```ts
// src/pdf/savePdf.ts
import { save } from '@tauri-apps/plugin-dialog';
import { writeFile } from '@tauri-apps/plugin-fs';

export function isTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function savePdfBytes(bytes: Uint8Array, suggestedName: string): Promise<boolean> {
  if (isTauri()) {
    const path = await save({
      title: 'Save payslip PDF',
      defaultPath: suggestedName, // e.g. Payslip_E001_2026-01.pdf (sanitize filename)
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
    });
    if (!path) return false; // user cancelled — do not treat as error
    await writeFile(path, bytes); // fs:allow-write-file required
    return true;
  }
  // Web fallback
  const blob = new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = suggestedName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return true;
}
```

- **Capabilities** (`src-tauri/capabilities/default.json`): add `"dialog:allow-save"` and `"fs:allow-write-file"`. `dialog.save()` automatically adds the chosen path to the fs scope for the current session (not persisted across restarts; use `tauri-plugin-persisted-scope` if you need "save again to the same path" after restart). `fs:default` alone does **not** include binary writes — forgetting `fs:allow-write-file` produces a Save dialog followed by a failed write.
- **No asset protocol needed** for PDF export. If you also display imported logos via `convertFileSrc`, enable `assetProtocol` and add both `asset:` and `http://asset.localhost` (Windows) to `img-src` — but the recommended path is to store logo bytes/data URL in IndexedDB and never use `asset://` in the PDF pipeline.
- **CSP** (Tauri `app.security.csp`): the PDF pipeline uses JS-embedded base64 fonts and data URLs parsed in JS, so no `font-src` network/CDN entry is required for PDF generation. For on-screen preview/logo `<img>` and optional blob iframe preview, allow:
  - `img-src 'self' data: blob:` (plus `asset: http://asset.localhost` only if using asset protocol)
  - `frame-src 'self' blob:` if previewing generated PDF via `<iframe src={blobUrl}>`
  - Do **not** put `data:` or `blob:` in `script-src` (Tauri CSP docs warn this bypasses nonces). Tauri rewrites `script-src`/`style-src`; other directives are yours to declare. A working baseline:
    `"default-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; frame-src 'self' blob:; connect-src 'self' ipc: http://ipc.localhost"`
- **Preview:** avoid `<PDFViewer>`/`<BlobProvider>` iframe-based components in Tauri (heavier, requires blob frame CSP, can be slow with fonts). Prefer the app's HTML live preview, and only render bytes on export. For "open PDF" you can save and call the OS opener or just save.

### 7.5 Formatting TT$ in the PDF

- Format from **integer cents** to avoid floating drift (Track 14):
  ```ts
  export function formatTTD(cents: number): string {
    const abs = Math.abs(Math.round(cents));
    const whole = Math.floor(abs / 100).toLocaleString('en-US');
    const frac = String(abs % 100).padStart(2, '0');
    return `${cents < 0 ? '-' : ''}TT$ ${whole}.${frac}`;
  }
  ```
- TTD has no unique Unicode currency glyph — `TT$` is literally `T`, `T`, `$` (all ASCII, present in Inter's Latin subset). Avoid relying on `Intl.NumberFormat('en-TT', { currency: 'TTD' })` for PDFs: implementations differ on symbol output (`$` vs `TT$`) and may insert NBSP/narrow NBSP glyphs. Keep plain ASCII spaces in PDF strings.
- Negative amounts: prefer `-TT$ 125.00` or parentheses `(TT$ 125.00)` consistently; both characters exist in Inter latin. Two decimals always; `fontFeatureSettings: ['tnum']` guarantees digit-column alignment.

### 7.6 Testing strategy

1. **Unit tests (Vitest):** pure builders — snapshot model, `formatTTD`, column width constants, total calculations.
2. **Browser-mode integration / Playwright:** run the real app (or a small harness page) in Chromium; click Export; capture the Blob (or save path in web fallback); assert:
   - bytes start with `%PDF-`,
   - page count (parse with `pdfjs-dist` `getDocument`, or Ghostscript `-dNODISPLAY … pdfpagecount`),
   - extracted text contains employee name, `Net Pay`, `TT$` amounts, `Page 1 of N`,
   - font names embedded (e.g. `Inter-Regular` subset) via `strings`/`pdffonts`,
   - a stress case with 90 rows yields 3 pages without row tearing (visual check on first page optional).
3. **Visual regression (optional):** rasterize page 1 with `pdfjs-dist` + canvas or Ghostscript (`gs -sDEVICE=png16m`) and compare against a golden image; use tolerant thresholds, not byte hashes (PDF IDs are random).
4. **React upgrade guard:** a CI job on dependency bumps runs the same smoke test; block major/minor React bumps that break PDF rendering.

---

## 8. Font Bundling Plan (Offline, TTD-safe, Open License)

### 8.1 Choice: Inter (static weights) from `@fontsource/inter@5.3.2`

- **License:** SIL Open Font License 1.1 (`OFL-1.1`) — see package `LICENSE` and https://rsms.me/inter/ , https://github.com/rsms/inter . OFL permits bundling/embedding and commercial use; fonts may not be sold by themselves; modified versions may not use the reserved name "Inter" (we do not modify the files). Include the OFL text in `THIRD_PARTY_NOTICES.md` / app licenses screen and ship `LICENSE` alongside copied font files. Documents created with the font are not restricted.
- **Glyph coverage:** Inter's Latin subset covers ASCII digits, `. , $ T`, `- ( ) / %`, `£ €` etc. TTD is written `TT$` (ASCII), so no exotic currency glyph is needed. Em dash/ellipsis/bullet are present; avoid uncommon Unicode symbols in PDF copy unless verified in the glyph set.
- **Weights:** 400 Regular, 600 SemiBold, 700 Bold (optionally 500 Medium). Keep to 3 weights: each latin WOFF is ~31 KB (400: 30,696 B; 600: 31,260 B; 700: 31,320 B) → ~93 KB raw, ~124 KB base64 in the bundle.
- **Why WOFF, not WOFF2/TTF:** React-PDF/fontkit supports TTF and WOFF only (not WOFF2, not variable fonts). `@fontsource/inter` ships static WOFF files per weight and subset. Static TTF from the Inter release zip is an alternative but 3–10x larger; variable TTF (`InterVariable.ttf`) is **not** supported by PDF 2.0/React-PDF.
- **Alternatives** (same technique, also OFL-1.1 and available from @fontsource): Roboto (`@fontsource/roboto`), IBM Plex Sans (`@fontsource/ibm-plex-sans`). Avoid Arial/Helvetica (not redistributable; Helvetica in PDF is non-embedded standard-14 and renders differently across viewers).

### 8.2 Bundling with Vite `?inline` (no network, no CDN)

```ts
// src/pdf/fonts.ts
import { Font } from '@react-pdf/renderer';
import inter400 from '@fontsource/inter/files/inter-latin-400-normal.woff?inline';
import inter600 from '@fontsource/inter/files/inter-latin-600-normal.woff?inline';
import inter700 from '@fontsource/inter/files/inter-latin-700-normal.woff?inline';

let registered = false;

export function ensurePdfFonts(): void {
  if (registered) return;
  Font.register({
    family: 'Inter',
    fonts: [
      { src: inter400, fontWeight: 400, fontStyle: 'normal' },
      { src: inter600, fontWeight: 600, fontStyle: 'normal' },
      { src: inter700, fontWeight: 700, fontStyle: 'normal' },
    ],
  });
  // Keep IDs, dates and amounts from being hyphenated.
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
}
```

- `?inline` is a Vite asset query (`vite/client` declares `declare module '*?inline'` → `string`): Vite inlines the file as a `data:...;base64,...` data URL directly in the JS chunk. No file is fetched at runtime, so it works offline in Tauri, under strict CSP, and on `file://`-like origins. **Verified**: two Inter WOFFs inlined via `?inline` produced a PDF with `/BaseFont /ABCDEF+Inter-Regular` and `/BaseFont /GHIJKL+Inter-Bold` embedded, and rendered TT$ text.
- Do **not** use `?url` + `Font.register({ src: url })`: React-PDF would `fetch()` the asset at render time (works in Tauri with `connect-src 'self'`, but adds async network dependency and can fail under stricter CSP or if `base`/asset paths change).
- Do **not** import `@fontsource/inter/400.css` for the PDF: that is for the on-screen DOM (WOFF2) and is unrelated to React-PDF fonts. (Using it for the app UI is fine; the PDF font registration is independent.)
- TypeScript: include `"types": ["vite/client"]` (or a `src/vite-env.d.ts` with `/// <reference types="vite/client" />`) so `*.woff?inline` imports type-check.
- **License artifact:** add `THIRD_PARTY_NOTICES.md` with `Inter — Copyright 2016 The Inter Project Authors — SIL Open Font License 1.1` and the full OFL text (copy from `node_modules/@fontsource/inter/LICENSE`).
- **Bundle cost:** ~124 KB base64 JS in the lazy PDF chunk (only loaded when exporting). Acceptable; optionally drop 600 if only 400/700 are designed (saves ~41 KB).

### 8.3 If pdfmake is ever chosen (runner-up font plan)

- Use the same static TTF/OTF fonts via `pdfMake.addVirtualFileSystem({ 'Inter-Regular.ttf': base64, ... })` + `pdfMake.addFonts({ Inter: { normal: 'Inter-Regular.ttf', bold: 'Inter-Bold.ttf', ... } })`. Skip importing `vfs_fonts.js` (saves 855 KB) and supply your own base64 (Vite `?inline` gives `data:...;base64,...`; strip prefix for VFS). PDFKit/fontkit supports TTF/OTF (and WOFF, but TTF is the documented client-side font format).
- If jsPDF were ever used: `doc.addFileToVFS('Inter-Regular.ttf', base64Ttf)` + `doc.addFont(...)` — TTF only, no WOFF; expect several hundred KB per weight.

### 8.4 Logo handling (works with any option)

- On upload: accept PNG/JPEG; for SVG, sanitize with DOMPurify then rasterize via canvas (`image.decode()` → draw at 2x–3x display size → `canvas.toDataURL('image/png')`) and store the PNG data URL in IndexedDB (max ~1024 px, cap ~500 KB).
- In PDF: `<Image src={logoDataUrl} style={{ width: 72, height: 36, objectFit: 'contain' }} />` (72×36 pt ≈ 25×13 mm). Keep aspect ratio or use `objectFit: 'contain'`.
- Never fetch remote logo URLs and never pass user SVG directly into PDF primitives without sanitization.

---

## 9. Risks & Mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| Future React minor breaks `@react-pdf/reconciler` (as 19.2 did) | Medium | Pin `react`, `react-dom`, `@react-pdf/renderer`; CI PDF smoke test on Renovate/Dependabot PRs; isolate PDF code in `src/pdf/*`; keep pdfmake adapter design in mind |
| Stale Vite polyfill advice causes crashes | Medium | Do not add `vite-plugin-node-polyfills`/`buffer`; document tested config in repo README |
| `fixed` table header repeats on post-table pages | Low–Medium | Keep `fixed` limited to document header/footer; chunk rows into explicit `<Page>` for multi-employee docs |
| Long line items / narrow columns overflow | Low | `wrap={false}` rows, `maxLines`, `ellipsis`, fixed widths tested with longest expected label; stress test 90 rows |
| SVG logo renders oddly | Low | Rasterize SVG to PNG at upload; store PNG |
| Font files break/renamed on `@fontsource` upgrade | Low | Pin `@fontsource/inter`; smoke test asserts embedded `Inter` in PDF; copy WOFFs into `src/assets/fonts/` if you want zero dependency on package file layout |
| Font licensing | Low | Ship OFL text in notices; do not rename/modify font; do not sell fonts |
| Unvalidated logo causing huge PDFs | Low | Compress/resize at upload; cap stored logo bytes |
| Big lazy chunk on slow web | Low | Dynamic import on export click; show spinner; ~100 ms render in Chromium |

---

## 10. Sources

**Packages / registries (versions as of 2026-12-23):**
- npm: `@react-pdf/renderer@4.9.2` (MIT, peer React `^16.8 || ^17 || ^18 || ^19`, deps include `pdfkit@0.21.0`, `@react-pdf/reconciler@^2.0.0`, `@react-pdf/image`, `@react-pdf/font@^4.2.0`) — https://www.npmjs.com/package/@react-pdf/renderer
- npm: `pdfmake@0.3.16` (MIT) — https://www.npmjs.com/package/pdfmake ; `@types/pdfmake@0.3.6` — https://www.npmjs.com/package/@types/pdfmake
- npm: `jspdf@4.2.1` (MIT) — https://www.npmjs.com/package/jspdf ; `jspdf-autotable@5.0.9` — https://www.npmjs.com/package/jspdf-autotable
- npm: `@fontsource/inter@5.3.2` (OFL-1.1) — https://www.npmjs.com/package/@fontsource/inter ; https://github.com/fontsource/font-files
- npm: `@tauri-apps/plugin-dialog@2.9.0`, `@tauri-apps/plugin-fs`, `@tauri-apps/api@2.13.0`
- GitHub repos: https://github.com/diegomura/react-pdf (16.9k★, pushed 2026-12-21), https://github.com/bpampuch/pdfmake (12.4k★), https://github.com/parallax/jsPDF (31.3k★), https://github.com/niklasvh/html2canvas (last release 1.4.1 Jan 2022)

**React-PDF docs & issues:**
- Compatibility (React 16.8+; React 19 since 4.1.0): https://react-pdf.org/compatibility
- Changelog: https://react-pdf.org/changelog
- Fonts (TTF/WOFF only; WOFF2/variable unsupported): https://react-pdf.org/fonts
- Images (PNG/JPG/base64; source forms): https://react-pdf.org/docs/v4/components/image
- Page wrapping (`break`, `fixed`, `wrap`, `render` page numbers): https://react-pdf.org/docs/v4/advanced/page-wrapping
- React 19.2 breakage issue & owner fix note: https://github.com/diegomura/react-pdf/issues/3223
- React 19.2 reconciler PR: https://github.com/diegomura/react-pdf/pull/3224
- React 19 compatibility history: https://github.com/diegomura/react-pdf/issues/2756
- Vite `Buffer is not defined` history: https://github.com/diegomura/react-pdf/issues/1847 , https://github.com/diegomura/react-pdf/issues/2758 , https://github.com/diegomura/react-pdf/issues/3111
- Vite 5 + node polyfills crash history: https://github.com/diegomura/react-pdf/issues/2454
- Table page-break issue/pattern (`wrap={false}`, `fixed`): https://github.com/diegomura/react-pdf/issues/2390 , https://github.com/diegomura/react-pdf/issues/2378
- `fixed` header persists after table (#3023): https://github.com/diegomura/react-pdf/issues/3023
- SVG base64 image support history: https://github.com/diegomura/react-pdf/issues/1250 ; current `@react-pdf/image@3.1.3` imports `parseSvg` from `@react-pdf/svg`
- React 19.3.1 test compatibility reference: https://pdfshift.io/guides/react-to-pdf (measured React 19.3.1 + renderer 4.9.0)

**pdfmake:**
- Client-side setup 0.3 (`addVirtualFileSystem`): https://pdfmake.github.io/docs/0.3/getting-started/client-side
- 0.3 VFS/import-order behavior tested: https://gist.github.com/thirdsai/d6268cfdac74911a0a6cf3c339302151
- Custom fonts via VFS: https://pdfmake.github.io/docs/fonts/custom-fonts-client-side/vfs
- Release 0.3.0 changelog: https://github.com/bpampuch/pdfmake/releases/tag/0.3.0
- Vite issues history: https://github.com/bpampuch/pdfmake/issues/2726 , https://github.com/bpampuch/pdfmake/issues/2654

**jsPDF / html2canvas:**
- jsPDF 4.0.0 release (Node fs restriction, security): https://github.com/parallax/jsPDF/releases/tag/v4.0.0
- jsPDF changes/security advisories ledger: https://unstale.sh/npm/jspdf , https://since.dev/packages/npm/jspdf
- jsPDF tutorial / html2canvas raster tradeoffs: https://apitemplate.io/blog/jspdf-tutorial/
- html2canvas 1.4.1 release (Jan 2022): https://github.com/niklasvh/html2canvas/releases/tag/v1.4.1
- html2canvas-pro (modern CSS colors): https://www.npmjs.com/package/html2canvas-pro

**Tauri v2 print/CSP/fs:**
- Tauri `Webview::print` docs (macOS-only Rust API; `window.print()` works all platforms): https://docs.rs/tauri/latest/tauri/webview/struct.Webview.html
- Tauri core permissions incl. `core:webview:allow-print`: https://v2.tauri.app/reference/acl/core-permissions
- Tauri `window.print()` macOS permission issue: https://github.com/tw93/Pake/issues/1396 ; recipe: https://tauri.ninja/recipe.php?id=hw-010
- Tauri/CSP: https://v2.tauri.app/security/csp/
- Tauri asset protocol: https://v2.tauri.app/security/asset-protocol ; `convertFileSrc`: https://v2.tauri.app/reference/javascript/api/namespacecore
- Tauri file system plugin (binary `writeFile`, permissions/scopes): https://v2.tauri.app/plugin/file-system/
- Tauri dialog plugin (`save`, selected path added to fs scope): https://v2.tauri.app/reference/javascript/dialog/
- Silent print-to-PDF limitations on Tauri (wry #707, three platform APIs): https://github.com/tauri-apps/wry/issues/707
- Native Tauri PDF pipelines and pitfalls: https://daniele-rolli.com/blog/Generating%20PDFs%20in%20Tauri , https://qn51z.com/en/blog/tauri-2-macos-traps/ , https://zenn.dev/okinawasoftware/articles/0a4ab02db10871?locale=en
- iframe print limitation in Tauri: https://github.com/tauri-apps/tauri/issues/13451
- WebView2 printing APIs (`ShowPrintUI`, `Print`, `PrintToPdf`): https://learn.microsoft.com/en-us/microsoft-edge/webview2/how-to/print
- Tauri fs write permission pitfall (`fs:allow-write-file`): https://github.com/PureCutCNC/purecutcnc/issues/323

**Fonts:**
- Inter (OFL-1.1; RSMS; reserved font name): https://rsms.me/inter/ , https://github.com/rsms/inter , download/license: https://rsms.me/inter/download/
- Google Fonts Inter OFL: https://fonts.google.com/specimen/Inter
- `@fontsource/inter` files caveat (package files replaced on `npm install`, copy to own folder if customizing): https://pdfmake.github.io/docs/fonts/custom-fonts-client-side/vfs (VFS note)

---

## 11. Quick Reference — Recommended Dependency Set

```json
{
  "dependencies": {
    "react": "19.3.1",
    "react-dom": "19.3.1",
    "@react-pdf/renderer": "4.9.2",
    "@fontsource/inter": "5.3.2",
    "@tauri-apps/api": "2.13.0",
    "@tauri-apps/plugin-dialog": "2.9.0",
    "@tauri-apps/plugin-fs": "2.x"
  },
  "devDependencies": {
    "vite": "7.3.8",
    "@vitejs/plugin-react": "5.2.0",
    "typescript": "5.x",
    "playwright": "1.x",
    "pdfjs-dist": "latest (or pdftotext/Ghostscript in CI)"
  }
}
```

- Pin `react`/`react-dom`/`@react-pdf/renderer` together; do not upgrade React ahead of a verified renderer release.
- Tauri capability additions: `"dialog:allow-save"`, `"fs:allow-write-file"` (plus existing defaults); optional `"core:webview:allow-print"` only if adding a Print button.
- Install `@types/pdfmake` only if the runner-up is adopted.
