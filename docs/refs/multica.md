# Multica replica

| Field | Value |
|---|---|
| Reference | https://multica.ai, v0.16.0 self-hosted with zh-Hans locale, captured 2026-12-15 |
| Route | `#/landing/multica` |
| Code | `site/src/landing/multica/` |
| Parity | `node scripts/parity/run.ts multica --ref <capture dir>`; the reference capture is local and untracked (Multica's license does not allow hosting it) |

| Reference | Ours | HX-UI parts | Tokens and vars | Status |
|---|---|---|---|---|
| App shell: icon rail, side panel, raised content surface, bottom bar | `index.tsx`, `shell.tsx`, `work-panel.tsx`, `panel-kit.tsx` | Tooltip | `--mz-shell`, `--mz-canvas`, `--mz-surface-border`, `--mz-surface-shadow`, `--mz-rail-active`, `--sidebar*` | matched |
| Issue board with drag between columns | `board.tsx`, `card.tsx`, `dnd.ts` | | `--mz-surface`, `--mz-hover`, `--mz-label-*` | matched |
| Grouped issue list | `list.tsx`, `issues.tsx` | | `--mz-hover`, `--mz-selected` | matched |
| Filter and display menus | `filters.tsx`, `filter-menu.tsx`, `display-menu.tsx` | DropdownMenu, Popover, Switch | `--mz-menu-shadow`, `--popover` | matched |
| Issue page: properties, checklist, subtasks, comments | `issue.tsx`, `issue-side.tsx`, `pickers.tsx` | Popover, Command | `--mz-label-*`, `--mz-success`, `--mz-warning`, `--mz-info`, `--mz-priority-high` | matched |
| Create issue dialog | `create-dialog.tsx` | Dialog (`overlayClassName`), Switch | `--mz-raised`, `--mz-scrim`, `--mz-floating-shadow`, `--mz-brand` | matched |
| Command palette | `palette.tsx` | Dialog, Command | `--mz-raised`, `--mz-floating-shadow` | matched |
| Inbox, projects, views | `pages-work.tsx`, `page-kit.tsx` | | `--mz-hover`, `--mz-faint` | matched |
| Agents, squads, skills, runtimes, members, usage | `pages-team.tsx` | Select, Slider | `--mz-warning`, `--mz-warning-text` | matched |
| Agent avatars | `icons.tsx` `AgentFace` | | `--mz-agent-face-*` on the agent's hue | approximated: drawn for this page, Multica's own glyphs are not copied |
| Icons | `icons.tsx` | lucide | `currentColor` | approximated: lucide glyphs under Multica's icon names |
| Chat, autopilots, docs | `pages-misc.tsx` | | `--mz-hover` | matched |
| Settings, 16 tabs | `settings.tsx`, `settings-data.ts` | Select, Switch | `--mz-label-*` | matched |
| Advanced filter mode, table and swimlane layouts, execution log detail | | | | not recreated |
