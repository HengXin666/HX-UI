# HX-UI (@hx/ui 2.x) for agents

This repository is `@hx/ui` 2.x. User docs: [docs/guide.md](./docs/guide.md); overview: [README.md](./README.md).
The legacy 0.18 / 1.x line lives only on branch `legacy/v1` (archived, no changes).

## Commands

```bash
npm ci
npx tsc -b            # typecheck src/ + site/
npm run check         # size budgets + "use client" boundary (scripts/check-client.ts) + base component logic (scripts/ui-check.ts: Tree keys / selection)
npm run check:bp      # blueprint logic + editor regression (34 checks)
npm run check:agent   # agent extension logic: fences, code groups, partial JSON, event reducer, diff, ANSI
npm run check:biz     # no new raw colors in src (scripts/color-baseline.json ratchet) + biz entries: demo, token-only, themeVars declared (part of npm run check)
npx vite build        # docs site -> dist-site/
npm run pack:check    # build:lib (runs check-client --dist) + npm pack + scripts/verify-pack.ts
```

CI runs the same list in `.github/workflows/ci.yml`. Release: push tag `v<version>` matching package.json; `release.yml` builds and attaches the tgz.

## Boundaries

- `"use client"` goes at the top of every module that calls hooks, uses context, JSX event handlers, browser globals, or imports motion/react, recharts, three, @react-three/*. Pure utilities, constants, types, blueprint core (src/blueprint/*.ts) stay without it.
- Constants and helpers exported from an aggregate entry (".", "./theme", "./data", "./blueprint/ui" ...) must live in a module without the directive (hooks/theme-script.ts, data/charts/helpers.ts, blueprint/ui/shortcuts.ts). check-client enforces it.
- Framework-free modules that touch browser APIs only inside functions carry `// hx:server-safe <reason>` instead of the directive.
- Colors only through tokens; animate transform / opacity / filter; respect reduced motion (README "规则").
- New runtime dependencies need a reason; check `scripts/verify-pack.ts` output for the bare-import list.

## Business-specific components (业务特化)

Every frontend in the user's repos must use HX-UI. A component a consumer repo is missing goes into HX-UI first, never as a one-off in the consumer. Full rules, PR template and checklist: [CONTRIBUTING.md](./CONTRIBUTING.md#业务特化组件).

- Classification is metadata only: the doc entry carries `biz: { consumers, why, issue, promote?, brand?, themeVars }`. No separate folder; the component lives where its kind lives (`src/components/ui`, `src/interactions` ...). The docs site lists it under the 4th section 业务特化 (`#/biz`). Promotion to 通用 = delete the `biz` field.
- Colors only through tokens and theme variables; no raw hex / rgb / hsl / oklch in the component. Component variables are `--hx-<component>-*`, default to base tokens, and are declared in `biz.themeVars` (like a VS Code `contributes.colors` entry), so a host theme or plugin overrides them.
- Quality bar: light and dark checked in a browser, keyboard reachable, reduced-motion end state, 150-250ms state transitions, a real-scenario doc demo.
- Ship: issue, PR with `## Why` + consumer + `Closes #N`, release (version bump + tag). Then the consumer upgrades to the released version and deletes its local copy in the same follow-up; keeping a private copy after release is not allowed.
