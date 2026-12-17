# Replica pages

A replica page recreates another product's UI on HX-UI, such as `#/landing/multica`. Every replica follows the same layout, so the next one is a copy of the pattern, not a new arrangement.

## Rule

1. One folder per brand: `site/src/landing/<brand>/` holds `manifest.ts`, `tokens.css` and the page code. The mapping doc is `docs/refs/<brand>.md`, in the format below.
2. Brand colour values live only in `site/src/landing/<brand>/tokens.css`. It declares custom properties and nothing else, inside `[data-landing="<brand>"]` (light) and `.dark [data-landing="<brand>"], [data-landing="<brand>"].dark` (dark). It overrides base tokens and registered `--hx-<component>-*` vars, plus page-local vars for surfaces the base tokens lack. Page code and library components carry no raw colour (hex, rgb, hsl, oklch). The page root carries `data-landing`, and so does `<html>` while the page is mounted, so portals pick the tokens up. When a brand is also a library skin (`multica`), its base palette lives in the skin (`src/styles/theme.css`), the page root and `<html>` also carry `data-skin`, and `tokens.css` keeps only page-local vars
3. A library component that looks different on one brand gets component vars first (radius, padding, line height, colour) named `--hx-<component>-*`, defaulting to base tokens. Add a variant only when the structure differs, and name it by structure, never by brand. A component only one brand uses goes through the biz metadata in CONTRIBUTING.md.
4. Parity runs through `scripts/parity/run.ts`, which reads the manifest: `node scripts/parity/run.ts <brand> [--ref <dir>]`. A reference capture uses the same layout as its output, `<theme>-<width>/<state>.png`.
5. `npm run check:biz` enforces 1 and 2: raw colours under `site/src/landing/` only in `<brand>/tokens.css`, tokens.css declares only custom properties inside `[data-landing="<brand>"]` selectors, every brand folder has `manifest.ts` (with a matching `slug`) and `docs/refs/<brand>.md`.

## Manifest

`LandingManifest` in `site/src/landing/manifest.ts`: slug, title, reference (url, version, capture date), `load`, a `ready` selector, viewports, themes, and the parity states with the path and steps that reach each. The docs app routes `#/landing/<slug>` from the manifests; nothing else registers a replica.

## Mapping doc format

`docs/refs/<brand>.md` opens with this table:

| Field | Value |
|---|---|
| Reference | url, version, capture date (same as the manifest) |
| Route | `#/landing/<brand>` |
| Code | `site/src/landing/<brand>/` |
| Parity | the `scripts/parity/run.ts` command and where the reference capture lives |

Then one row per reference element:

| Reference | Ours | HX-UI parts | Tokens and vars | Status |
|---|---|---|---|---|
| what the reference shows | file in the brand folder | library components used | tokens.css vars or `--hx-*` vars it sets | matched, approximated (say how) or not recreated |
