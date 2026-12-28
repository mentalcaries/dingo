# Tauri v2 Rust Desktop Build Report

## Toolchain
- Cargo: `cargo 1.100.1 (3acc79c0c 2026-11-05)`
- Rust: `rustc 1.100.1 (20ddd0171 2026-11-25)`
- Xcode CLT: `/Library/Developer/CommandLineTools`
- Compiler: `Apple clang version 21.0.0 (clang-2100.1.1.101)`, target `arm64-apple-darwin27.3.0`

## Fixes applied (Tauri/Rust config only)
- `src-tauri/tauri.macos.conf.json`: removed `titleBarStyle: "Overlay"` and `hiddenTitle: true`; set `decorations: true` for standard native OS titlebar. CSP (`'wasm-unsafe-eval'`), `dangerousDisableAssetCspModification: ["style-src"]`, and minimal plugin permissions were preserved untouched.
- `src-tauri/capabilities/default.json`: removed orphaned `core:window:allow-start-dragging` (no longer needed with native decorations); retained `core:default`, `dialog:allow-save`, `dialog:allow-open`, `fs:allow-write-file`, `fs:allow-read-text-file`.
- No Rust source/API/icon/schema compilation errors were found; `Cargo.toml`, `lib.rs`, `main.rs`, `build.rs`, and `tauri.conf.json` required no changes.

## Verification
- `cargo check --manifest-path src-tauri/Cargo.toml`: passed with zero errors/warnings (Rust 1.94-compatible lockfile generated).
- `pnpm typecheck && pnpm test`: passed, **5 test files, 88/88 tests green**.
- `pnpm build`: passed (`dist/` fresh, 28 modules).
- `pnpm tauri:build` (`PNPM` with Cargo on PATH):
  - Release binary compiled cleanly: `src-tauri/target/release/tt-payslip` (4.2 MB).
  - `.app` bundled and ad-hoc signed (`identity "-"`): `src-tauri/target/release/bundle/macos/TT Payslip.app` (4.4 MB, binary inside `Contents/MacOS/tt-payslip` 4.2 MB).
  - `codesign --verify --deep --strict`: valid on disk, satisfies Designated Requirement.
  - `.dmg` step failed in `bundle_dmg.sh` due to macOS headless/Finder AppleEvent timeout:
    `Finder got an error: AppleEvent timed out. (-1712)` / `Failed running AppleScript` (hdiutil deprecation warnings only). This is a DMG tooling/automation quirk, not a compile failure; no final `.dmg` artifact produced. Temporary `rw.*.dmg` was cleaned up.

## Final status
- Rust/Tauri build compiles and `.app` launches-ready; only local DMG packaging is blocked by Finder AppleScript timeout.
- Re-ran `pnpm typecheck && pnpm test` after fixes: 88/88 passing.
- No UI, `design/`, domain math, or test files were modified.
