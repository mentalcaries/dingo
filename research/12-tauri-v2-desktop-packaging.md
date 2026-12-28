# Track 12 — Tauri v2 Desktop Wrapper & Cross-Platform Packaging

**Researched / verified:** 2026-12-23 against official Tauri v2 docs (`https://v2.tauri.app/`), the Tauri config JSON schema (`crates/tauri-schema-generator/schemas/config.schema.json` on `tauri-apps/tauri@dev`), the plugin source (`tauri-apps/plugins-workspace@v2`), the `create-tauri-app` v2 template, npm registry, crates.io, and the `tauri-action` repository.

> **Headline changes vs. older assumptions (read first):**
> 1. **`tauri-action@v1` is current, not `@v0`.** `action-v1.0.0` shipped 2026-06-29 and `action-v1.0.1` on 2026-12-17. `v0.6.2` (2026-03-14) is the final v0 release. `v1` drops Tauri v1 support. Use `tauri-apps/tauri-action@v1` (workflow below).
> 2. **`isTauri()` in `@tauri-apps/api@2.13.0` checks `globalThis.isTauri`** (Tauri injects `window.isTauri = true` and `window.__TAURI_INTERNALS__`), not only `__TAURI_INTERNALS__`. Use the official helper; a defensive fallback checking both is given below.
> 3. **No static `fs` scope is needed for dialog-picked paths.** `dialog.save()` / `dialog.open()` add the chosen path to the fs plugin's runtime scope automatically (verified in `plugins/dialog/src/commands.rs`). You still need the command permissions `dialog:allow-save`, `dialog:allow-open`, `fs:allow-write-file`, `fs:allow-read-text-file`.
> 4. **Dev port 1420 is a create-tauri-app template convention, not a Tauri default.** Tauri has no default dev port; the current official Vite guide uses `5173`. Either works if `build.devUrl` matches Vite's `server.port` with `strictPort: true`. We keep **1420** (template convention, avoids colliding with another Vite app on the machine).
> 5. **Rust ≥ 1.94 is required today** by `tauri-plugin-dialog@2.9.0` / `tauri-plugin-fs@2.8.0` (`rust_version = "1.94"` on crates.io); `tauri@2.13.1` itself declares 1.92. Pin `rust-version = "1.94"`.
> 6. **CSP + `'unsafe-inline'` gotcha:** Tauri injects nonces/hashes into `style-src`/`script-src` for built assets, and a nonce/hash causes browsers to ignore `'unsafe-inline'` in that directive. If the app relies on React inline `style` props (or anything injecting `<style>`), set `app.security.dangerousDisableAssetCspModification: ["style-src"]` (verified in `tauri-utils/src/html2.rs` + `tauri/src/manager/mod.rs`).

---

## 1. Verified versions (as of 2026-12-23)

| Package / crate | Latest stable | Notes |
|---|---|---|
| `@tauri-apps/api` (npm) | **2.13.0** | exports `isTauri()` from `@tauri-apps/api/core` |
| `@tauri-apps/cli` (npm) | **2.13.1** | put in `devDependencies`; `npm run tauri …` |
| `@tauri-apps/plugin-dialog` (npm) | **2.9.0** | `save()`, `open()`, `message()` |
| `@tauri-apps/plugin-fs` (npm) | **2.8.0** | `writeFile()`, `readTextFile()`, etc. |
| `tauri` (crates.io) | **2.13.1** | `rust_version = 1.92`, edition 2024 |
| `tauri-build` (crates.io) | **2.8.1** | `rust_version = 1.92` |
| `tauri-plugin-dialog` (crates.io) | **2.9.0** | `rust_version = 1.94` |
| `tauri-plugin-fs` (crates.io) | **2.8.0** | `rust_version = 1.94` |
| `tauri-apps/tauri-action` | **v1.0.1** (`action-v1.0.1`, 2026-12-17) | `@v1` |
| `actions/checkout` | v7.0.1 | docs use `@v7` |
| `actions/setup-node` | v7.2.0 | docs use `@v6`; `@v6` is what the Tauri guide targets |
| Vite | 8.4.5 | `engines.node: ^20.19.0 \|\| >=22.12.0` |
| Node.js LTS | 24.24.0 (24 LTS), 26.15.1 (26 LTS) | use **24 LTS** locally/CI (Vite 8 supports ≥22.12) |
| Rust stable (for MSRV) | must be **≥ 1.94** | `rustup default stable` + `rustup update stable` |

Use caret/loose ranges in manifests (`"^2"`, `"2"`) and commit `package-lock.json` + `src-tauri/Cargo.lock`; the exact versions above are what resolve today.

Sources: npm registry metadata (`registry.npmjs.org/@tauri-apps/*`), crates.io API, `https://github.com/tauri-apps/tauri-action/releases`, `https://registry.npmjs.org/vite/latest`, `https://endoflife.date/api/nodejs.json`.

---

## 2. Recommended repository layout

```
tt-payslip/
├── package.json                 # "tauri": "tauri", @tauri-apps/cli in devDependencies
├── package-lock.json            # commit (npm ci in CI)
├── index.html
├── vite.config.ts
├── src/                         # React + TS app (100% shared web/desktop)
│   └── lib/
│       ├── desktop.ts           # isDesktop() + save/open helpers (section 6)
│       └── …                    # payroll calc, pdf, db, ui
├── src-tauri/
│   ├── Cargo.toml
│   ├── Cargo.lock               # commit (Tauri docs: SHOULD commit)
│   ├── build.rs
│   ├── tauri.conf.json
│   ├── capabilities/
│   │   └── default.json
│   ├── icons/
│   │   ├── 32x32.png
│   │   ├── 128x128.png
│   │   ├── 128x128@2x.png
│   │   ├── icon.icns
│   │   └── icon.ico
│   ├── src/
│   │   ├── main.rs
│   │   └── lib.rs
│   └── .gitignore               # /target/  and  /gen/schemas
├── dist/                        # vite build output (gitignored; frontendDist)
└── .github/
    └── workflows/
        └── release-desktop.yml
```

`src-tauri/gen/` is generated by `tauri_build::build()` (schemas for capability autocompletion) and should be gitignored (`/gen/schemas`), per the official project-structure page.

Sources: <https://v2.tauri.app/start/project-structure/>, `create-tauri-app@dev` `templates/_base_/src-tauri/_gitignore`.

---

## 3. `src-tauri/` boilerplate: Cargo.toml, build.rs, main.rs, lib.rs

### 3.1 `src-tauri/Cargo.toml`

```toml
[package]
name = "tt-payslip"
version = "0.1.0"
description = "Trinidad & Tobago payslip generator"
authors = ["TT Payslip"]
edition = "2024"
rust-version = "1.94"

# The `_lib` suffix avoids a name clash with the binary on Windows.
# See https://github.com/rust-lang/cargo/issues/8519
[lib]
name = "tt_payslip_lib"
crate-type = ["staticlib", "cdylib", "rlib"]

[build-dependencies]
tauri-build = { version = "2", features = [] }

[dependencies]
tauri = { version = "2", features = [] }
tauri-plugin-dialog = "2"
tauri-plugin-fs = "2"
serde = { version = "1", features = ["derive"] }
serde_json = "1"

# Smaller, faster release binary (from the create-tauri-app template).
[profile.release]
codegen-units = 1
lto = true
opt-level = 3
panic = "abort"
strip = true
```

Notes:
- `crate-type = ["staticlib", "cdylib", "rlib"]` + `[lib]` matches the official v2 template (mobile-ready; harmless on desktop). `main.rs` calls `tt_payslip_lib::run()`.
- Only two plugins are needed. Do **not** add `tauri-plugin-opener`, `shell`, `http`, `process`, or `store` for the MVP — each adds permissions and attack surface.
- `tauri-plugin-fs` only needs the `watch` feature if you use `watch`/`watchImmediate` (not needed here; the plugin page shows `features = ["watch"]` for that case only).
- `serde` / `serde_json` are there for future custom `#[tauri::command]`s; you may drop them if you never add custom commands.

### 3.2 `src-tauri/build.rs`

```rust
fn main() {
    tauri_build::build()
}
```

### 3.3 `src-tauri/src/main.rs`

```rust
// Prevents an additional console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tt_payslip_lib::run()
}
```

### 3.4 `src-tauri/src/lib.rs`

```rust
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

No custom Rust commands are required: all persistence (Dexie/IndexedDB) and PDF generation happen in the shared React/TS layer, and file writes go through `plugin-dialog` + `plugin-fs`.

Sources: `create-tauri-app@dev` templates (`_base_/src-tauri/Cargo.toml.lte`, `build.rs`, `src/main.rs.lte`, `src/%(v2)%lib.rs.lte`), <https://v2.tauri.app/plugin/file-system/>, <https://v2.tauri.app/plugin/dialog/>.

### 3.5 Frontend `package.json` additions

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit",
    "tauri": "tauri"
  },
  "dependencies": {
    "@tauri-apps/api": "^2.13.0",
    "@tauri-apps/plugin-dialog": "^2.9.0",
    "@tauri-apps/plugin-fs": "^2.8.0"
  },
  "devDependencies": {
    "@tauri-apps/cli": "^2.13.1"
  }
}
```

Keep `src-tauri/Cargo.toml` plugin versions aligned with the npm plugins: dialog **2.9.0** ↔ `^2.9.0`, fs **2.8.0** ↔ `^2.8.0`.

---

## 4. `src-tauri/tauri.conf.json` (Tauri v2 schema)

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "TT Payslip",
  "version": "0.1.0",
  "identifier": "tt.payslip.desktop",
  "build": {
    "beforeDevCommand": "npm run dev",
    "devUrl": "http://localhost:1420",
    "beforeBuildCommand": "npm run build",
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [
      {
        "label": "main",
        "title": "TT Payslip",
        "width": 1280,
        "height": 860,
        "minWidth": 1024,
        "minHeight": 700,
        "resizable": true,
        "center": true
      }
    ],
    "security": {
      "csp": {
        "default-src": "'self'",
        "script-src": ["'self'", "'wasm-unsafe-eval'"],
        "style-src": ["'self'", "'unsafe-inline'"],
        "img-src": ["'self'", "data:", "blob:"],
        "font-src": ["'self'", "data:"],
        "connect-src": ["'self'", "ipc:", "http://ipc.localhost"],
        "worker-src": ["'self'", "blob:"],
        "frame-src": ["'self'", "blob:", "data:"],
        "object-src": "'none'",
        "base-uri": "'self'"
      },
      "devCsp": {
        "default-src": "'self'",
        "script-src": ["'self'", "'unsafe-inline'", "'unsafe-eval'", "'wasm-unsafe-eval'"],
        "style-src": ["'self'", "'unsafe-inline'"],
        "img-src": ["'self'", "data:", "blob:"],
        "font-src": ["'self'", "data:"],
        "connect-src": [
          "'self'",
          "ipc:",
          "http://ipc.localhost",
          "http://localhost:1420",
          "ws://localhost:1420"
        ],
        "worker-src": ["'self'", "blob:"],
        "frame-src": ["'self'", "blob:", "data:"]
      },
      "dangerousDisableAssetCspModification": ["style-src"]
    }
  },
  "bundle": {
    "active": true,
    "targets": "all",
    "category": "Finance",
    "shortDescription": "Trinidad & Tobago payslip generator",
    "longDescription": "Create compliant Trinidad & Tobago payslips with NIS, Health Surcharge and PAYE calculations. Local-first: your data stays on your device.",
    "copyright": "© 2026 TT Payslip",
    "icon": [
      "icons/32x32.png",
      "icons/128x128.png",
      "icons/128x128@2x.png",
      "icons/icon.icns",
      "icons/icon.ico"
    ],
    "macOS": {
      "minimumSystemVersion": "11.0",
      "signingIdentity": "-"
    },
    "windows": {
      "webviewInstallMode": { "type": "downloadBootstrapper" }
    }
  }
}
```

### Field-by-field verification

| Field | Verified meaning / default |
|---|---|
| `productName` | App name; names the `.app`/`.dmg`, install paths, macOS `CFBundleDisplayName`. |
| `version` | semver string; also the default source for tags / `[v__VERSION__]` in tauri-action. |
| `identifier` | Reverse-DNS, unique; `com.tauri.dev` is **rejected by `tauri build`**. Also used as bundle ID and for the webview data directory — changing it later moves/loses IndexedDB/localStorage. |
| `build.beforeDevCommand` | Shell hook run before `tauri dev` (`npm run dev`). |
| `build.devUrl` | URL loaded by the webview in dev; must equal Vite's port. |
| `build.beforeBuildCommand` | Runs `npm run build` before bundling; `frontendDist` must point at its output (`../dist`). |
| `build.frontendDist` | Path (relative to `src-tauri/`) or URL of the built frontend, embedded into the binary. |
| `app.windows[].label` | Defaults to `"main"`; must match `"windows": ["main"]` in `capabilities/default.json`. |
| `app.windows[].width/height/minWidth/minHeight/center/resizable` | Logical pixels; defaults: 800×600, `resizable: true`, `center: false`. |
| `app.windows[].dragDropEnabled` | Default `true`. Set `false` only if you need HTML5 drag-and-drop inside the webview on Windows. |
| `app.security.csp` | Applied to built HTML assets. Object or string form both accepted. Omit/`null` ⇒ no CSP injected. |
| `app.security.devCsp` | Applied in dev; **falls back to `csp` when unset** (`dev_csp.or_else(csp)` verified in `tauri/src/manager/mod.rs`). |
| `app.security.dangerousDisableAssetCspModification` | `false` (default) or array of directives (e.g. `["style-src"]`) that Tauri leaves untouched. |
| `app.security.assetProtocol` | Default `{ enable: false, scope: [] }`. We do **not** need it (logo is stored as DataURL/Blob in IndexedDB). |
| `bundle.active` | Default `false` in schema, but template/CLI expects `true` for `tauri build` bundling. |
| `bundle.targets` | `"all"` or array of `"deb", "rpm", "appimage", "pacman", "nsis", "msi", "app", "dmg"`. `"all"` builds every format supported by the host OS. |
| `bundle.icon` | 5 paths (PNG 32/128/256, `.icns` for macOS, `.ico` for Windows). Generate with `npm run tauri icon ./app-icon.png` (1024×1024 square PNG/SVG with transparency recommended). |
| `bundle.macOS.minimumSystemVersion` | Schema default `10.13`; `11.0` is a safer floor for modern WKWebView features. |
| `bundle.macOS.signingIdentity` | `"-"` = ad-hoc signature (prevents "damaged app" on Apple Silicon for unsigned downloads). `APPLE_SIGNING_IDENTITY` env **overrides** this value (verified in `tauri-cli/src/interface/rust.rs`). |
| `bundle.windows.webviewInstallMode` | Default `{ "type": "downloadBootstrapper" }` (small installer, needs internet only if WebView2 missing). `embedBootstrapper` (+~1.8 MB), `offlineInstaller` (+~127 MB), `fixedRuntime` (+~180 MB), `skip`. |
| `bundle.createUpdaterArtifacts` | Default `false`; only needed if adding `tauri-plugin-updater` later. |

### Icons

```bash
npm run tauri icon ./app-icon.png     # writes src-tauri/icons/*
```

Input: square PNG or SVG with transparency (use 1024×1024 or 512×512; PNG must be RGBA 32-bit). Generated files: `32x32.png`, `128x128.png`, `128x128@2x.png`, `icon.icns`, `icon.ico`, `icon.png`, plus Windows Store `Square*Logo.png`/`StoreLogo.png`. List the five core files in `bundle.icon`.

Source: <https://v2.tauri.app/develop/icons/>.

### CSP rationale (what each source is for)

| Directive | Sources | Why |
|---|---|---|
| `script-src` | `'self' 'wasm-unsafe-eval'` | Vite emits external module scripts from the app origin. `'wasm-unsafe-eval'` is needed for WebAssembly — **`@react-pdf/renderer` uses `yoga-layout` WASM** for layout. Never add `data:`/`blob:` to `script-src` (Tauri docs warn this bypasses nonce/hash protection). |
| `style-src` | `'self' 'unsafe-inline'` | Tailwind v4 emits a linked CSS file (`'self'`); React `style` props, dynamic progress widths, `@react-pdf` viewer chrome need inline style attributes. |
| `img-src` | `'self' data: blob:` | Logo previews are stored as DataURLs; PDF preview / object URLs use `blob:`. Add `asset:` + `http://asset.localhost` **only** if you later enable `app.security.assetProtocol`. |
| `font-src` | `'self' data:` | `@fontsource/*` bundled fonts are served from the app origin; small Vite-inlined fonts may be `data:` URLs. No Google Fonts/CDN. |
| `connect-src` | `'self' ipc: http://ipc.localhost` | Tauri IPC. `@react-pdf` fetches bundled font files via same-origin fetch (`'self'`). No network APIs are enabled (no `tauri-plugin-http`), so remote origins are blocked. |
| `worker-src` | `'self' blob:` | Vite/PDF.js style workers created from Blob URLs. |
| `frame-src` | `'self' blob: data:` | `@react-pdf/renderer`'s `<PDFViewer>` / embedded PDF preview uses an iframe with a `blob:` URL. Remove if you never render an in-app PDF preview. |
| `object-src 'none'`, `base-uri 'self'` | — | Hardening. |

**Two CSP traps verified in Tauri source:**

1. **Nonce/hash disables `'unsafe-inline'`.** Tauri scans built HTML and adds `'nonce-…'`/hashes to `style-src` and `script-src`. Per the CSP spec (and Tauri docs), once a directive contains a nonce or hash, browsers ignore `'unsafe-inline'` in that directive. We keep inline style attributes working by adding `dangerousDisableAssetCspModification: ["style-src"]`. Because our Vite build emits no inline `<style>` or inline scripts in `index.html` (Vite extracts CSS to linked files), nothing is lost. If you later add an inline `<style>` block in `index.html`, move it to a CSS file instead.
2. **`devCsp` is not a way to disable CSP in dev.** Setting `devCsp: null`/omitting it falls back to `csp`. On desktop, `tauri dev` loads the Vite URL directly (Vite injects React Refresh inline preamble and `ws://localhost:1420` HMR), so a strict prod CSP would break HMR if applied. The permissive `devCsp` above covers it. `devCsp` matters for the built-in dev server / mobile proxy paths.

Sources: <https://v2.tauri.app/security/csp/>, `crates/tauri/src/manager/mod.rs` (`set_csp`, `csp`), `crates/tauri-utils/src/html2.rs` (`inject_nonce_token`).

---

## 5. Capabilities — exact permission identifiers

### 5.1 Which plugin is actually needed for "dialog save path → write bytes"?

- **`@tauri-apps/plugin-fs` is required.** `plugin-dialog` only returns a path string; it has no write API. Writing requires `plugin-fs`.
- **`plugin-fs` is NOT needed** if you instead write a custom Rust `#[tauri::command]` that takes bytes + path and uses `std::fs::write`. That avoids the fs ACL/scope entirely but means you maintain a custom command and lose the JS fs helpers. Recommendation: use `plugin-dialog` + `plugin-fs`; it is simpler and the runtime scope already handles the user-picked path.
- **Runtime scope magic (verified):** in `plugins/dialog/src/commands.rs`, `save()` calls
  ```rust
  if let Some(s) = window.try_fs_scope() { s.allow_file(&path)?; }
  tauri_scope.allow_file(&path)?;
  ```
  The `@tauri-apps/plugin-dialog` JS docs for `save()` state: *"The selected path is added to the filesystem and asset protocol scopes… Note that the scope change is not persisted, so the values are cleared when the application is restarted."* `open()` does the same for picked files. So writing to the exact path returned by `save()` works **without** a static `allow` scope on `fs:allow-write-file`.
- **Command permissions are still mandatory.** A scope without the command permission fails with a not-allowed error; the command permission without a matching scope fails with "forbidden path" — except for dialog-picked files where the dialog grants the runtime scope.

### 5.2 `src-tauri/capabilities/default.json` (minimum set)

```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "description": "Main window: native save/open dialogs and read/write of the user-selected files only",
  "windows": ["main"],
  "platforms": ["macOS", "windows", "linux"],
  "permissions": [
    "core:default",
    "dialog:allow-save",
    "dialog:allow-open",
    "fs:allow-write-file",
    "fs:allow-read-text-file"
  ]
}
```

| Identifier | Source | Needed for |
|---|---|---|
| `core:default` | core permission set (template default) | core app/path/event/window defaults used by the API package. |
| `dialog:allow-save` | dialog plugin command permission | `save()` — native Save-As dialog (PDF, JSON backup). |
| `dialog:allow-open` | dialog plugin command permission | `open()` — native file picker (restore JSON backup). |
| `dialog:allow-message` | dialog plugin command permission | optional: native error/info alert `message()`. Add only if you call it. |
| `fs:allow-write-file` | enables `write_file` (and its internal `open`/`write` commands) without any preconfigured scope | `writeFile(path, bytes)` for PDFs and JSON (JSON is UTF-8 encoded bytes). |
| `fs:allow-read-text-file` | enables `read_text_file` | `readTextFile(path)` when restoring a backup. Use `fs:allow-read-file` instead if you prefer `readFile` + `TextDecoder`. |
| `fs:allow-write-text-file` | enables `write_text_file` | only if you call `writeTextFile` (not needed with the helper below, which uses `writeFile` for both PDF and JSON). |

Reference identifiers (from the official permission tables):
- Dialog: `dialog:default` = `["allow-message", "allow-save", "allow-open"]`. `dialog:allow-ask` / `dialog:allow-confirm` are **deprecated aliases** of `allow-message`. `dialog:deny-*` variants exist. Using the three granular `allow-*` permissions instead of `dialog:default` is the true minimum (drop `allow-message` if unused).
- FS: `fs:default` = `create-app-specific-dirs`, `allow-app-read-recursive`, `deny-default` — **read-only** for app directories (AppConfig/AppData/AppLocalData/AppCache/AppLog), plus mkdir for them. It grants **no write** anywhere. Individual: `fs:allow-write-file`, `fs:allow-write-text-file`, `fs:allow-read-text-file`, `fs:allow-read-file`, `fs:allow-mkdir`, etc.
- Do **not** include `fs:write-all`, `fs:allow-home-write-recursive`, or `fs:scope` with `$HOME` — unnecessary broad access. The dialog flow never needs it.

### 5.3 Optional: automatic rolling backups inside the app data dir

If you want the app to silently write e.g. `$APPDATA/tt-payslip-backups/backup-YYYY-MM-DD.json` (in addition to manual Save-As), add a second capability or extend `default.json`. Static scope + write command + mkdir are required because dialog runtime scope is not involved:

```json
{
  "identifier": "fs:allow-write-text-file",
  "allow": [{ "path": "$APPDATA/backups/**" }]
},
{
  "identifier": "fs:allow-read-text-file",
  "allow": [{ "path": "$APPDATA/backups/**" }]
},
{
  "identifier": "fs:allow-mkdir",
  "allow": [{ "path": "$APPDATA/backups" }]
}
```

with JS: `writeTextFile('backups/backup-2026-12.json', json, { baseDir: BaseDirectory.AppData })`. `$APPDATA` resolves to `appDataDir()`; `fs:default` already allows creating the root app dir. Keep manual JSON export as the canonical backup — the dialog path is the portable one.

Note: `src-tauri/capabilities/*.json` files are all enabled automatically unless `app.security.capabilities` is set in `tauri.conf.json` (we leave it unset). The `$schema` file is generated on first build into `src-tauri/gen/schemas/desktop-schema.json`; until then editors show a harmless missing-schema warning.

Sources: <https://v2.tauri.app/plugin/dialog/#default-permission>, <https://v2.tauri.app/plugin/file-system/#permissions>, <https://v2.tauri.app/security/capabilities/>, plugin `permissions/default.toml` and `permissions/autogenerated/commands/*.toml`.

---

## 6. Shared web/desktop runtime detection + Save-As helpers

### 6.1 Detection

`@tauri-apps/api@2.13.0`'s `isTauri()` implementation is:

```js
function isTauri() {
    return !!(globalThis || window).isTauri;
}
```

Tauri injects `window.isTauri = true` (see `crates/tauri/src/manager/webview.rs`) and `window.__TAURI_INTERNALS__`. The import of `@tauri-apps/api/core` is safe in browsers (it only references `window.__TAURI_INTERNALS__` when an API function is actually called; `isTauri()` itself never touches it). No top-level crash risk.

Create `src/lib/desktop.ts`:

```ts
import { isTauri } from '@tauri-apps/api/core';

/** True only inside the Tauri desktop webview; false in browsers, SSR, and unit tests. */
export function isDesktop(): boolean {
  try {
    if (isTauri()) return true;
  } catch {
    /* fall through to defensive checks */
  }
  // Defensive: covers older/newer API versions and direct-injection cases.
  const g = globalThis as unknown as { isTauri?: boolean; __TAURI_INTERNALS__?: unknown };
  return g.isTauri === true || typeof g.__TAURI_INTERNALS__ === 'object' && g.__TAURI_INTERNALS__ !== null;
}
```

Rules for 100% shared React code:
- **Never** statically import plugin functions at module top level in components; import `@tauri-apps/api/core` statically (safe) and dynamically `import('@tauri-apps/plugin-dialog')` / `import('@tauri-apps/plugin-fs')` only inside `if (isDesktop())`. Vite code-splits them into a separate chunk; browsers never fetch or evaluate them.
- Gate all `invoke(...)`-based features (including `@tauri-apps/plugin-opener`, updater, store) behind `isDesktop()`.
- Browser-only APIs (`showSaveFilePicker`, `<a download>`, `<input type="file">`, `navigator.clipboard`, `window.print()`) stay in the `else` branch.
- In the web build, `isDesktop()` is a runtime constant `false`; no build-mode env flag is needed, and the same `dist/` is used by both the web deployment and `src-tauri` (Tauri embeds `../dist`).

### 6.2 Complete helper module (copy-ready)

```ts
// src/lib/desktop.ts
import { isTauri } from '@tauri-apps/api/core';

export type FileFilter = { name: string; extensions: string[] }; // extensions WITHOUT leading dot

export type SaveResult =
  | { status: 'saved'; via: 'tauri' | 'browser'; path?: string; fileName: string }
  | { status: 'cancelled' }
  | { status: 'error'; message: string };

export type OpenTextResult =
  | { status: 'opened'; path: string; text: string }
  | { status: 'cancelled' }
  | { status: 'error'; message: string };

export function isDesktop(): boolean {
  try {
    if (isTauri()) return true;
  } catch {
    /* ignore */
  }
  const g = globalThis as unknown as { isTauri?: boolean; __TAURI_INTERNALS__?: unknown };
  return g.isTauri === true || (typeof g.__TAURI_INTERNALS__ === 'object' && g.__TAURI_INTERNALS__ !== null);
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function ensureExtension(name: string, extensions: string[]): string {
  if (extensions.length === 0) return name;
  const lower = name.toLowerCase();
  // Treat any of the offered extensions as acceptable; otherwise append the first.
  if (extensions.some((ext) => lower.endsWith(`.${ext.toLowerCase()}`))) return name;
  return `${name}.${extensions[0]}`;
}

function baseName(path: string): string {
  const parts = path.split(/[\\/]/);
  return parts[parts.length - 1] || path;
}

/** Browser-only fallback: Blob + object URL + synthetic <a download>. */
function browserDownload(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser time to start the download before revoking.
  window.setTimeout(() => URL.revokeObjectURL(url), 15_000);
}

/**
 * Save binary data (PDF, JSON bytes, …).
 * - Tauri: native Save-As dialog + fs writeFile to the user-chosen path.
 * - Browser: Blob download to the browser's Downloads folder.
 * Never throws; inspect `status`.
 */
export async function saveBinaryFile(opts: {
  suggestedName: string;
  data: Uint8Array | Blob;
  mimeType: string;
  filters: FileFilter[];
  title?: string;
}): Promise<SaveResult> {
  const { suggestedName, data, mimeType, filters, title } = opts;
  const extensions = filters[0]?.extensions ?? [];
  const safeName = ensureExtension(suggestedName, extensions);

  // Materialize bytes once; slice() copies into a plain ArrayBuffer-backed Uint8Array.
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(await data.arrayBuffer());

  if (isDesktop()) {
    let chosen: string | null = null;
    try {
      const [{ save }, { writeFile }] = await Promise.all([
        import('@tauri-apps/plugin-dialog'),
        import('@tauri-apps/plugin-fs'),
      ]);

      chosen = await save({
        title: title ?? 'Save file',
        defaultPath: safeName,
        filters,
      });
      if (!chosen) return { status: 'cancelled' };

      // Some native dialogs do not append the extension when the user edits the name.
      const targetPath = ensureExtension(chosen, extensions);

      // `chosen` was just registered in the fs runtime scope by dialog.save().
      await writeFile(targetPath, bytes);
      return { status: 'saved', via: 'tauri', path: targetPath, fileName: baseName(targetPath) };
    } catch (err) {
      return { status: 'error', message: errorMessage(err) };
    }
  }

  // Browser fallback. Construct the Blob from an explicit ArrayBuffer for strict TS DOM typings.
  try {
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    const blob = data instanceof Blob ? data : new Blob([buffer], { type: mimeType });
    browserDownload(safeName, blob);
    return { status: 'saved', via: 'browser', fileName: safeName };
  } catch (err) {
    return { status: 'error', message: errorMessage(err) };
  }
}

/** Save UTF-8 text (e.g. the JSON backup). Uses the same byte path as PDFs, so only `fs:allow-write-file` is needed. */
export async function saveTextFile(opts: {
  suggestedName: string;
  text: string;
  filters: FileFilter[];
  mimeType?: string;
  title?: string;
}): Promise<SaveResult> {
  return saveBinaryFile({
    suggestedName: opts.suggestedName,
    data: new TextEncoder().encode(opts.text),
    mimeType: opts.mimeType ?? 'application/json',
    filters: opts.filters,
    title: opts.title,
  });
}

/**
 * Native Open dialog + read UTF-8 text (for restoring a JSON backup in the desktop app).
 * Browsers should use a hidden <input type="file" accept=".json"> + File.text() instead.
 */
export async function openTextFileDesktop(opts: {
  filters: FileFilter[];
  title?: string;
}): Promise<OpenTextResult> {
  if (!isDesktop()) {
    return { status: 'error', message: 'Native file picker is only available in the desktop app.' };
  }
  try {
    const [{ open }, { readTextFile }] = await Promise.all([
      import('@tauri-apps/plugin-dialog'),
      import('@tauri-apps/plugin-fs'),
    ]);
    const selected = await open({
      title: opts.title ?? 'Open file',
      multiple: false,
      directory: false,
      filters: opts.filters,
    });
    const path = Array.isArray(selected) ? selected[0] : selected;
    if (!path) return { status: 'cancelled' };
    // `path` was registered in the fs runtime scope by dialog.open().
    const text = await readTextFile(path);
    return { status: 'opened', path, text };
  } catch (err) {
    return { status: 'error', message: errorMessage(err) };
  }
}

/** Read any file the user picks in the browser (web fallback for restore). */
export function pickTextFileInBrowser(accept = '.json,application/json'): Promise<{ name: string; text: string } | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.display = 'none';
    input.onchange = async () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) return resolve(null);
      try {
        resolve({ name: file.name, text: await file.text() });
      } catch (err) {
        reject(err);
      }
    };
    // User cancels file dialog: 'cancel' event is supported in modern browsers.
    input.addEventListener('cancel', () => {
      input.remove();
      resolve(null);
    });
    document.body.appendChild(input);
    input.click();
  });
}
```

### 6.3 Wiring PDF libraries to the helper

**`@react-pdf/renderer` (v4.x):**

```ts
import { pdf } from '@react-pdf/renderer';
import { saveBinaryFile } from './desktop';

const blob = await pdf(<PayslipDocument data={payslip} />).toBlob();
const result = await saveBinaryFile({
  suggestedName: `payslip-${payslip.employeeId}-${payslip.periodKey}.pdf`,
  data: blob,                       // Blob accepted directly; converted to Uint8Array internally
  mimeType: 'application/pdf',
  filters: [{ name: 'PDF document', extensions: ['pdf'] }],
  title: 'Save payslip PDF',
});
```

**`jsPDF` (+ `jspdf-autotable`):**

```ts
import { jsPDF } from 'jspdf';
import { saveBinaryFile } from './desktop';

const doc = new jsPDF({ unit: 'pt', format: 'a4' }); // …draw…
const bytes = new Uint8Array(doc.output('arraybuffer'));
const result = await saveBinaryFile({
  suggestedName: `payslip-${payslip.employeeId}-${payslip.periodKey}.pdf`,
  data: bytes,
  mimeType: 'application/pdf',
  filters: [{ name: 'PDF document', extensions: ['pdf'] }],
  title: 'Save payslip PDF',
});
```

**JSON backup:**

```ts
const result = await saveTextFile({
  suggestedName: `tt-payslip-backup-${new Date().toISOString().slice(0, 10)}.json`,
  text: JSON.stringify(backupPayload, null, 2),
  filters: [{ name: 'TT Payslip backup', extensions: ['json'] }],
  title: 'Export backup',
});
```

UI handling (same in web and desktop):

```ts
if (result.status === 'saved') toast.success(`Saved ${result.fileName}`);
else if (result.status === 'error') toast.error(`Could not save file: ${result.message}`);
// 'cancelled' → no toast needed
```

Behavior notes:
- `save()` returns `Promise<string | null>`; `null` means the user cancelled. On desktop the path is a plain OS path (no `file://` prefix) on Windows/macOS/Linux.
- `save()`'s `filters[].extensions` must be **without** the leading dot (e.g. `['pdf']`, not `['.pdf']`).
- Dialog filters are advisory UI hints on macOS/Linux; users can still type another extension, hence the defensive `ensureExtension`.
- The runtime fs grant is per-window and per-launch: it is not persisted, and each new save re-grants the newly chosen path (`tauri-plugin-persisted-scope` would persist grants; not needed here).
- `dialog:allow-open` + `fs:allow-read-text-file` are only required if you ship desktop backup restore; otherwise drop both from `default.json`.
- Do not keep a static `fs` scope for the "save" path. Do **not** use `@tauri-apps/plugin-opener` to "open" the saved PDF unless you explicitly add the plugin + `opener:allow-open-path` capability (out of scope for MVP; a "Saved to …" toast is enough).

---

## 7. Vite configuration for Tauri

Current official Vite guide (updated 2026-12-08, "accurate as of Vite 8") uses `5173`, while `create-tauri-app`'s React-TS template uses **`1420` with `strictPort: true`**, `hmr.port 1421` for device debugging, and ignores `src-tauri` in the watcher. Either is fine; we standardize on 1420 so the Tauri dev window and web dev server never fight over a port.

Merge these settings into the existing `vite.config.ts` (keep React/Tailwind plugins unchanged):

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import process from 'node:process'; // requires @types/node (or the ts-expect-error comment from the template)

const host = process.env.TAURI_DEV_HOST;

export default defineConfig({
  plugins: [react()],
  // Tauri: don't hide Rust compile errors with Vite's clear screen
  clearScreen: false,
  // Expose VITE_* and Tauri-injected TAURI_ENV_* variables to import.meta.env
  envPrefix: ['VITE_', 'TAURI_ENV_'],
  server: {
    port: 1420,           // MUST match build.devUrl in tauri.conf.json
    strictPort: true,     // fail loudly instead of silently moving to 1421
    host: host || false,
    hmr: host ? { protocol: 'ws', host, port: 1421 } : undefined,
    watch: { ignored: ['**/src-tauri/**'] },
  },
  build: {
    // Tauri uses WebKit on macOS/Linux and Chromium (WebView2) on Windows.
    // 'safari13' is the conservative official default; raise to 'safari15' if you only support macOS 12+.
    target: process.env.TAURI_ENV_PLATFORM === 'windows' ? 'chrome105' : 'safari13',
    minify: !process.env.TAURI_ENV_DEBUG,
    sourcemap: !!process.env.TAURI_ENV_DEBUG,
  },
});
```

- `beforeDevCommand: "npm run dev"` in `tauri.conf.json` starts Vite; `beforeBuildCommand: "npm run build"` produces `dist/`; `frontendDist: "../dist"` embeds it.
- Web deployment uses the exact same `npm run build` output. Nothing in the React app branches on build mode.
- Vite 8 requires Node `^20.19.0 || >=22.12.0`; use Node 24 LTS.
- Assets referenced at runtime by string path (e.g. `new URL(...)` or `/pdf-worker.js`) must exist in `dist/`; Vite only emits statically referenced assets. Import font/logo assets via ES imports or `public/`.

Sources: <https://v2.tauri.app/start/frontend/vite/>, `create-tauri-app` `template-react-ts/vite.config.ts.lte`.

---

## 8. Local macOS prerequisites & day-to-day commands

Official prerequisites: Rust via `rustup`, Xcode (or Xcode Command Line Tools), Node.js LTS. Linux needs `libwebkit2gtk-4.1-dev` etc.; Windows needs MSVC Build Tools + WebView2 (preinstalled on Win 10 ≥1803 / Win 11).

```bash
# 1) Xcode Command Line Tools (or install full Xcode from the App Store, then `sudo xcode-select -s /Applications/Xcode.app`)
xcode-select --install
xcode-select -p                 # verify: /Library/Developer/CommandLineTools or /Applications/Xcode.app/Contents/Developer

# 2) Rust via rustup (official install command from v2.tauri.app/start/prerequisites)
curl --proto '=https' --tlsv1.2 https://sh.rustup.rs -sSf | sh
source "$HOME/.cargo/env"       # or open a new terminal
rustup default stable
rustup update stable
rustc --version                 # must be >= 1.94 (tauri-plugin-dialog 2.9 / plugin-fs 2.8 MSRV)
cargo --version

# 3) Universal macOS build targets (needed for `--target universal-apple-darwin` / Intel + Apple Silicon DMG)
rustup target add aarch64-apple-darwin x86_64-apple-darwin

# 4) Node.js (Vite 8 needs Node ^20.19 || >=22.12; use 24 LTS)
node -v                         # e.g. v24.x
npm -v
# If missing: `brew install node@24` (then add /opt/homebrew/opt/node@24/bin to PATH) or use nvm.

# 5) Project setup
npm install                     # installs @tauri-apps/cli + plugins + React/Vite
npm run tauri info              # prints detected Rust/Node/Xcode/webview versions
npm run tauri icon ./app-icon.png   # one-time: generate src-tauri/icons/*

# 6) Develop (starts Vite on :1420, compiles Rust; first compile takes several minutes)
npm run tauri dev

# 7) Local release build (outputs under src-tauri/target/release/bundle/)
npm run tauri build
#   macOS: bundle/macos/TT Payslip.app + bundle/dmg/TT Payslip_0.1.0_<arch>.dmg
# Optional single-format builds:
npm run tauri build -- --bundles dmg
npm run tauri build -- --target universal-apple-darwin
```

Notes:
- `tauri` CLI is a devDependency, so `npm run tauri <cmd>` always uses the pinned local version.
- `npm run tauri dev` runs `beforeDevCommand` itself; don't start Vite separately unless debugging.
- The first `tauri dev` compiles the Rust dependency tree (~2–6 min on Apple Silicon); subsequent builds are incremental.
- Xcode is only needed for native compilation tooling; no Apple Developer account is required for unsigned/ad-hoc local builds.
- If `xcrun: error: invalid active developer path` appears, re-run `xcode-select --install`.
- To diagnose missing libraries/versions: `npm run tauri info`.

Sources: <https://v2.tauri.app/start/prerequisites/>, <https://v2.tauri.app/develop/>.

---

## 9. GitHub Actions release workflow (`.github/workflows/release-desktop.yml`)

Produces:
- **macOS**: one universal `.dmg` (arm64 + x86_64). (Alternative: two matrix entries with `--target aarch64-apple-darwin` and `--target x86_64-apple-darwin`, per Tauri docs "Example Workflow".)
- **Windows**: NSIS `*-setup.exe` and WiX `.msi` (from `targets: "all"`).
- **Linux**: `.AppImage` and `.deb` (plus `.rpm`, since `targets: "all"` builds every host-supported format).

```yaml
name: release-desktop

on:
  push:
    tags:
      - 'v*'
  workflow_dispatch:

# Required so tauri-action can create the GitHub Release and upload assets.
permissions:
  contents: write

concurrency:
  group: release-desktop-${{ github.ref }}
  cancel-in-progress: false

jobs:
  build-and-release:
    name: ${{ matrix.name }}
    strategy:
      fail-fast: false
      matrix:
        include:
          - name: macOS universal (.dmg)
            platform: macos-latest
            args: '--target universal-apple-darwin'
          - name: Linux x64 (.AppImage, .deb)
            platform: ubuntu-22.04
            args: ''
          - name: Windows x64 (.exe, .msi)
            platform: windows-latest
            args: ''

    runs-on: ${{ matrix.platform }}
    steps:
      - name: Checkout
        uses: actions/checkout@v7

      - name: Setup Node (LTS)
        uses: actions/setup-node@v6
        with:
          node-version: 24
          cache: npm

      - name: Install Rust stable
        uses: dtolnay/rust-toolchain@stable
        with:
          # Only the macOS job needs extra targets (for the universal binary).
          targets: ${{ matrix.platform == 'macos-latest' && 'aarch64-apple-darwin,x86_64-apple-darwin' || '' }}

      - name: Cache Rust build artifacts
        uses: Swatinem/rust-cache@v2
        with:
          workspaces: './src-tauri -> target'

      - name: Install Linux system dependencies
        if: matrix.platform == 'ubuntu-22.04'
        run: |
          sudo apt-get update
          sudo apt-get install -y \
            libwebkit2gtk-4.1-dev \
            libappindicator3-dev \
            librsvg2-dev \
            patchelf \
            xdg-utils

      - name: Install frontend dependencies
        run: npm ci

      # Optional gate: add lint/unit tests before spending build minutes.
      # - name: Typecheck & test
      #   run: |
      #     npm run typecheck
      #     npm test

      - name: Build and publish Tauri app
        uses: tauri-apps/tauri-action@v1
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          # ----- Optional macOS signing + notarization (uncomment when secrets exist) -----
          # APPLE_CERTIFICATE: ${{ secrets.APPLE_CERTIFICATE }}
          # APPLE_CERTIFICATE_PASSWORD: ${{ secrets.APPLE_CERTIFICATE_PASSWORD }}
          # APPLE_SIGNING_IDENTITY: ${{ secrets.APPLE_SIGNING_IDENTITY }}
          # APPLE_ID: ${{ secrets.APPLE_ID }}
          # APPLE_PASSWORD: ${{ secrets.APPLE_PASSWORD }}
          # APPLE_TEAM_ID: ${{ secrets.APPLE_TEAM_ID }}
        with:
          # `__VERSION__` is replaced by the version in tauri.conf.json.
          tagName: v__VERSION__
          releaseName: 'TT Payslip v__VERSION__'
          releaseBody: |
            Desktop installers for TT Payslip v__VERSION__.

            - macOS (Apple Silicon + Intel): `.dmg`
            - Windows x64: `*-setup.exe` (NSIS) and `.msi`
            - Linux x64: `.AppImage` and `.deb`

            These builds are currently unsigned. See the README for first-launch instructions
            (macOS: right-click → Open, or System Settings → Privacy & Security → Open Anyway;
            Windows: More info → Run anyway).
          releaseDraft: true
          prerelease: false
          args: ${{ matrix.args }}
```

### 9.1 Why `@v1`, and notes on the workflow

- **`tauri-apps/tauri-action@v1`** (latest `action-v1.0.1`, 2026-12-17) is what the official docs and action README now use. If your organization requires the old major, `tauri-apps/tauri-action@v0` (`v0.6.2`) still supports Tauri v2 stable, but it is in maintenance; v1 breaking changes include dropping Tauri v1/alpha/beta/rc, removing `includeRelease`/`includeDebug`, and failing when `draft: true` is set for a non-draft release. Pin a full commit SHA instead of a floating tag if you need supply-chain pinning.
- **Trigger/tag coupling:** the workflow triggers on tags `v*` and passes `tagName: v__VERSION__`. Pushing tag `v0.1.0` with `"version": "0.1.0"` in `tauri.conf.json` matches. For `workflow_dispatch` on a branch, tauri-action creates the `v<version>` tag at the default `releaseCommitish` (current commit) and a draft release.
- **`releaseDraft: true`** lets you review the assets before clicking Publish. All three matrix jobs upload into the same draft release; `tauri-action` tolerates the release already existing (that is the documented matrix pattern).
- **`args`** is appended verbatim to `tauri build`. `--target universal-apple-darwin` requires both Rust targets installed (done in the Rust step).
- **Precondition:** commit `package-lock.json` (for `npm ci` and `cache: npm`). If you use pnpm instead, switch to `pnpm/action-setup` + `cache: pnpm` + `pnpm install --frozen-lockfile`.
- **Linux deps:** exact list from the official Tauri GitHub pipeline guide (`libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf xdg-utils`); the prerequisites page additionally lists `build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev`. On Ubuntu 22.04/24.04 `libappindicator3-dev` resolves to the Ayatana implementation; if apt ever fails to find it, substitute `libayatana-appindicator3-dev`. Runner `ubuntu-22.04` is what the Tauri docs currently use; `ubuntu-24.04` should work with the same packages (not yet the documented default).
- **Windows MSI:** built with WiX; `windows-latest` has VBSCRIPT enabled (required by `light.exe`). `.exe` is the NSIS installer (`TT Payslip_<version>_x64-setup.exe`); `.msi` is `TT Payslip_<version>_x64_en-US.msi`. Both use per-user install by default (`nsis.installMode: "currentUser"`), so no admin prompt.
- **Artifacts** land in `src-tauri/target/<target>/release/bundle/{dmg,macos,nsis,msi,deb,appimage,rpm}/`. To also download them from the workflow run without publishing a release, add `uploadWorkflowArtifacts: true` to the action `with:` block (available in v1; considered temporary until GitHub artifact attestation/immutable release improvements land) — or omit `tagName` in a separate build-only workflow.
- **Optional post-build smoke test:** none by default; the build itself fails if `npm run build` or Rust compilation fails.

Sources: <https://v2.tauri.app/distribute/pipelines/github/>, <https://github.com/tauri-apps/tauri-action> (README + `examples/publish-to-auto-release.yml`, `examples/publish-to-auto-release-universal-macos-app-with-signing-certificate.yml`), <https://github.com/tauri-apps/tauri-action/releases/tag/action-v1.0.0>, <https://v2.tauri.app/distribute/windows-installer/>.

### 9.2 Signing (all optional for an internal/community MVP)

**macOS — code signing + notarization**

Unsigned caveat: Apple Silicon refuses to launch *quarantined* apps without a valid signature; an unsigned app copied from a browser download can show *"TT Payslip is damaged and can't be opened"*. Ad-hoc signing (`"signingIdentity": "-"` in our config, or `APPLE_SIGNING_IDENTITY="-"`) avoids the "damaged" dialog but still requires the user to allow it (right-click → Open, or System Settings → Privacy & Security → Open Anyway). Ad-hoc signed builds are **not** notarized and show "developer cannot be verified".

Full signing/notarization (Apple Developer Program, $99/yr):
1. Create a **Developer ID Application** certificate (only the Account Holder can create it; it can be associated with a different Apple ID via CSR email).
2. Export as `.p12` with a password; base64 it: `openssl base64 -A -in cert.p12 -out cert-base64.txt`.
3. Add secrets: `APPLE_CERTIFICATE` (base64 of `.p12`), `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY` (common name from `security find-identity -v -p codesigning`, e.g. `Developer ID Application: Your Name (TEAMID)`), and either:
   - Apple ID auth: `APPLE_ID`, `APPLE_PASSWORD` (app-specific password), `APPLE_TEAM_ID`; or
   - App Store Connect API key: `APPLE_API_ISSUER`, `APPLE_API_KEY` (Key ID), `APPLE_API_KEY_PATH` (path to `.p8` file; write it from a secret in a prior step).
4. Tauri imports `APPLE_CERTIFICATE` itself in the bundler (`crates/tauri-bundler/src/bundle/macos/sign.rs`) — no manual keychain step is required for simple signing. If you prefer the docs' explicit keychain import (`security create-keychain build.keychain`, `security import …`, `security set-key-partition-list …`), use the `publish-to-auto-release-universal-macos-app-with-signing-certificate.yml` example verbatim; it sets `APPLE_SIGNING_IDENTITY` to the imported identity.
5. `APPLE_SIGNING_IDENTITY` env **overrides** `bundle.macOS.signingIdentity` from config (verified in `tauri-cli/src/interface/rust.rs`). Because our base config has `"signingIdentity": "-"`, a signed CI run **must** set `APPLE_SIGNING_IDENTITY`; otherwise the bundler errors that the certificate does not match identity `"-"`.
6. Gotcha: do **not** leave `APPLE_CERTIFICATE`/`APPLE_CERTIFICATE_PASSWORD` set to empty strings — the bundler checks for presence of the env vars, and empty values make it attempt to import an empty certificate and fail. Only add the `env:` lines after creating the GitHub secrets (as commented in the workflow).

**Windows — Authenticode signing**

- Unsigned caveat: SmartScreen shows *"Windows protected your PC"* → **More info → Run anyway**. Windows 11 with Smart App Control enabled blocks unsigned apps outright. Signing with an OV or EV code-signing certificate builds reputation over time (EV no longer grants instant reputation since 2024).
- OV certificate (pre-June-2023 guide path): convert to `.pfx`, import on the runner (`Import-PfxCertificate -FilePath certificate.pfx -CertStoreLocation Cert:\CurrentUser\My -Password (ConvertTo-SecureString …)`), then set in `tauri.conf.json`:
  ```json
  "bundle": {
    "windows": {
      "certificateThumbprint": "<SHA1 thumbprint>",
      "digestAlgorithm": "sha256",
      "timestampUrl": "http://timestamp.comodoca.com"
    }
  }
  ```
  This requires the thumbprint in config (not an env var); keep a `src-tauri/tauri.windows.conf.json` merged via `tauri-action`'s `args: --config src-tauri/tauri.windows.conf.json` or set it in config when releasing.
- Modern alternative: Azure Artifact Signing (formerly Azure Trusted Signing) via `bundle.windows.signCommand` (e.g. `artifact-signing-cli -e https://<region>.codesigning.azure.net -a <account> -c <profile> -d "TT Payslip" %1`) with `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`, `AZURE_TENANT_ID` secrets. Docs: <https://v2.tauri.app/distribute/sign/windows/>.
- No Windows signing is required to run the app on Windows 10/11 (except Smart App Control).

**Linux** — no signing needed for `.deb`/`.AppImage` distribution outside stores. AppImage on Ubuntu 22.04+ may need `libfuse2` (or run with `--appimage-extract-and-run`); `sudo apt install ./TT-Payslip_<version>_amd64.deb` installs the `.deb`. AppImage `chmod +x` may be required after download from some browsers. Docs: <https://v2.tauri.app/distribute/sign/linux/>.

Sources: <https://v2.tauri.app/distribute/sign/macos/>, <https://v2.tauri.app/distribute/sign/windows/>, `tauri-bundler/src/bundle/macos/sign.rs`, `tauri-cli/src/interface/rust.rs`.

---

## 10. Tauri v2 gotchas & decisions for this app

1. **CSP for fonts / DataURLs / Blob URLs**
   - Bundled fonts (`@fontsource/*` imported in TS/CSS) are emitted under `dist/assets/` and served from the app origin → `font-src 'self'`. Inline `data:` fonts (Vite inlines small assets) need `font-src 'self' data:`.
   - Company logo as DataURL in `<img src="data:image/png;base64,...">` → `img-src data:`. PDF preview / `URL.createObjectURL` images → `img-src blob:`.
   - **`@react-pdf/renderer` needs `script-src 'wasm-unsafe-eval'`** because of its yoga WASM layout engine; its `<PDFViewer>` iframe needs `frame-src blob:`.
   - Tauri's automatic nonce/hash injection into `style-src` makes `'unsafe-inline'` ineffective; keep `dangerousDisableAssetCspModification: ["style-src"]` unless you eliminate every inline style prop.
   - `script-src` must never include `data:` or `blob:` (Tauri docs: bypasses nonce/hash protection).
   - During `tauri dev` on desktop, the webview loads the Vite URL directly, so the prod CSP mostly applies to builds; still configure `devCsp` for built-in dev server / mobile paths and for Tauri versions that proxy the dev server.

2. **IndexedDB / localStorage persistence on WKWebView (macOS)**
   - WKWebView supports IndexedDB and localStorage; Tauri uses the default persistent `WKWebsiteDataStore`. On unsandboxed macOS apps the data lives under `~/Library/WebKit/<identifier>/WebsiteData/` (e.g. `IndexedDB.sqlite3`, `LocalStorage`). In `tauri dev` the folder may be named after the executable/app instead of the identifier. Windows WebView2 stores under `%LOCALAPPDATA%\<identifier>\EBWebView\`; Linux WebKitGTK under `~/.local/share/<identifier>/`.
   - **Dev ≠ production storage:** dev origin is `http://localhost:1420`, production origin is `tauri://localhost` (macOS/Linux) or `http://tauri.localhost` (Windows; `https://tauri.localhost` if `useHttpsScheme: true`). IndexedDB is per-origin, so data created in `tauri dev` is **not** visible in the installed app and vice versa. Do all real data entry in the built app (or export/import JSON) when testing; never assume dev data carries over.
   - **Changing `identifier` (or `useHttpsScheme`) relocates/loses storage.** The schema explicitly warns that changing `useHttpsScheme` between releases makes old IndexedDB/localStorage inaccessible. Freeze `identifier` before first public release.
   - **Durability caveat:** Tauri maintainers have cautioned that WebView-managed storage internals can change across Tauri major versions (tauri#11252) and data can be cleared by uninstallers (NSIS offers "delete app data") or by OS/webview resets. Keep Dexie/IndexedDB as the primary working store, but ship the JSON export/import (native Save-As/Open) from day one and nudge users to back up; don't put the only copy of payroll history in localStorage.
   - Storing the logo as compressed DataURL/Blob inside IndexedDB avoids `assetProtocol` entirely (no extra CSP origin, no scope config). Only enable `app.security.assetProtocol` if you need to display arbitrary user files from disk by path.

3. **Asset protocol (not enabled by default)**
   `app.security.assetProtocol` defaults to `{ "enable": false, "scope": [] }`. If ever enabled to show files from disk, also allow it in CSP (`img-src … asset: http://asset.localhost`) and add path scope; note the schema warning that on Linux `<audio>`/`<video>` loaded via `asset://` bypass scope restrictions. Not needed for our DataURL/Blob approach.

4. **Dev server port**
   Tauri has no implicit dev port. `create-tauri-app` Vite template hardcodes `1420` + `strictPort: true`; the official Vite guide now shows `5173`. Pick one, keep `devUrl` and `server.port` identical, and keep `strictPort: true` so a port collision fails fast instead of loading a different app inside the Tauri window.

5. **`save()` returns plain paths; browser download has no path**
   In WKWebView, `<a download>` does not behave like Safari/Chrome (no Save-As sheet) and blob URLs are ephemeral — that is why the native dialog + fs write path exists. In the browser, the blob download goes to the browser's Downloads folder (or triggers the browser's own save prompt if "Ask where to save" is enabled). UI copy should say "Saved to your Downloads folder" for web and use the returned path/fileName for desktop.

6. **Uint8Array sizes & IPC**
   `writeFile` sends bytes as raw binary over Tauri IPC; typical payslip PDFs (50–500 KB) and JSON backups (KB–low MB) are fine. No base64 conversion is needed in our helper (`writeTextFile` would encode strings; `writeFile` is the right call for both PDF and UTF-8 JSON bytes).

7. **Dialog filters don't enforce extensions**
   On macOS/Linux users can override the extension in the Save panel; call `ensureExtension` before writing (done in the helper), otherwise the file could be saved as `payslip` with no `.pdf` and fail to open by association.

8. **Custom protocol / IPC on Windows vs macOS/Linux**
   Prod app origin is `http://tauri.localhost` on Windows and `tauri://localhost` on macOS/Linux (`useHttpsScheme` changes Windows to `https://tauri.localhost`). Absolute asset URLs like `/images/x.png` work in both web and Tauri because Tauri serves `dist` at the origin root; avoid hard-coding `http://localhost:...` anywhere.

9. **Version/tag coupling**
   `tauri-action` uses `__VERSION__` from `tauri.conf.json` (or `Cargo.toml`/`package.json` fallback). Keep `version` in `tauri.conf.json` as the single source of truth (the recommended approach in the distribute docs) and tag releases `v<that version>`.

10. **First-build friction**
    - Rust toolchain below 1.94 fails compiling `tauri-plugin-dialog`/`fs` (`rust-version` check). Run `rustup update stable`.
    - Linux missing `libwebkit2gtk-4.1-dev` (note **4.1**, not 4.0 used by Tauri v1) fails the build with a `pkg-config` error.
    - Windows needs MSVC Build Tools ("Desktop development with C++"); the MSI target additionally needs the optional VBSCRIPT feature (present by default on `windows-latest`).
    - `identifier` left at `com.tauri.dev` makes `tauri build` fail by design.
    - `frontendDist` is relative to `src-tauri/` (`../dist`), not the repo root.

11. **What is intentionally out of scope**
    - Auto-updater (`tauri-plugin-updater` + signing keys + `createUpdaterArtifacts`): add later if needed; it requires its own signing keypair and release JSON.
    - Deep links, single-instance, tray icon, system store plugin: not required.
    - Code signing: optional; workflow documents env/secrets to enable.

---

## 11. Verification checklist for implementation

- [ ] `npm install` succeeds; `package-lock.json` committed.
- [ ] `src-tauri/Cargo.toml` pins `rust-version = "1.94"`, `tauri = "2"`, `tauri-plugin-dialog = "2"`, `tauri-plugin-fs = "2"`; `Cargo.lock` committed.
- [ ] `tauri.conf.json` validates against `https://schema.tauri.app/config/2`; `identifier` is not `com.tauri.dev`; `frontendDist` is `../dist`; `devUrl` matches Vite's port (1420).
- [ ] `src-tauri/icons/` generated via `npm run tauri icon` and all five files listed in `bundle.icon` exist.
- [ ] `capabilities/default.json` contains exactly: `core:default`, `dialog:allow-save`, `dialog:allow-open`, `fs:allow-write-file`, `fs:allow-read-text-file` (+ optional `dialog:allow-message`).
- [ ] `npm run build` (web) works with **no** Tauri runtime; clicking "Export PDF" triggers a browser download; no console errors about Tauri IPC.
- [ ] `npm run tauri dev`: Export PDF opens the native Save panel; choosing a path writes the file; cancelling returns silently; JSON backup export/restore works via native dialogs.
- [ ] Deleting `dialog:allow-save` or `fs:allow-write-file` produces a clear permission error surfaced by the helper's `{ status: 'error' }` branch (negative test).
- [ ] `npm run tauri build` on macOS produces `.app` + `.dmg` under `src-tauri/target/release/bundle/`.
- [ ] Data written in the installed app survives quit/relaunch; confirm awareness that dev-server data does not migrate (test in the built app).
- [ ] Push a `v0.1.0` tag (or run `workflow_dispatch`): all three matrix jobs are green; draft GitHub Release has `.dmg`, `*-setup.exe`, `.msi`, `.AppImage`, `.deb` (and `.rpm`).
- [ ] Unsigned install notes included in release body / README (macOS right-click → Open or Open Anyway; Windows More info → Run anyway).

---

## 12. Source URLs

**Tauri v2 docs**
- Prerequisites: <https://v2.tauri.app/start/prerequisites/>
- Project structure: <https://v2.tauri.app/start/project-structure/>
- Frontend configuration — Vite: <https://v2.tauri.app/start/frontend/vite/>
- Develop: <https://v2.tauri.app/develop/>
- App icons: <https://v2.tauri.app/develop/icons/>
- Config reference: <https://v2.tauri.app/reference/config/> (schema: `https://github.com/tauri-apps/tauri/blob/dev/crates/tauri-schema-generator/schemas/config.schema.json`, also served at `https://schema.tauri.app/config/2`)
- Dialog plugin: <https://v2.tauri.app/plugin/dialog/> and JS API <https://v2.tauri.app/reference/javascript/dialog/>
- File System plugin: <https://v2.tauri.app/plugin/file-system/> and JS API <https://v2.tauri.app/reference/javascript/fs/>
- Core JS API (`isTauri`): <https://v2.tauri.app/reference/javascript/api/namespacecore/>
- Path JS API: <https://v2.tauri.app/reference/javascript/api/namespacepath/>
- Capabilities: <https://v2.tauri.app/security/capabilities/>
- CSP: <https://v2.tauri.app/security/csp/>
- Distribute overview: <https://v2.tauri.app/distribute/>
- Windows Installer: <https://v2.tauri.app/distribute/windows-installer/>
- GitHub pipeline: <https://v2.tauri.app/distribute/pipelines/github/>
- macOS signing/notarization: <https://v2.tauri.app/distribute/sign/macos/>
- Windows signing: <https://v2.tauri.app/distribute/sign/windows/>
- Linux signing: <https://v2.tauri.app/distribute/sign/linux/>

**Source code / packages**
- `tauri-action` README and examples: <https://github.com/tauri-apps/tauri-action> (tags `action-v1.0.0`, `action-v1.0.1`, `action-v0.6.2`)
- create-tauri-app v2 templates: <https://github.com/tauri-apps/create-tauri-app/tree/dev/templates>
- Dialog plugin source (`commands.rs` runtime scope grant): <https://github.com/tauri-apps/plugins-workspace/tree/v2/plugins/dialog>
- FS plugin permissions: <https://github.com/tauri-apps/plugins-workspace/tree/v2/plugins/fs/permissions>
- Tauri source: `crates/tauri/src/manager/mod.rs` (`csp`, `set_csp`), `crates/tauri-utils/src/html2.rs`, `crates/tauri-bundler/src/bundle/macos/sign.rs`, `crates/tauri-cli/src/interface/rust.rs`
- npm registry: `@tauri-apps/api@2.13.0`, `@tauri-apps/cli@2.13.1`, `@tauri-apps/plugin-dialog@2.9.0`, `@tauri-apps/plugin-fs@2.8.0`
- crates.io: `tauri@2.13.1`, `tauri-build@2.8.1`, `tauri-plugin-dialog@2.9.0`, `tauri-plugin-fs@2.8.0`
- Tauri storage guidance discussion: <https://github.com/tauri-apps/tauri/issues/11252>
