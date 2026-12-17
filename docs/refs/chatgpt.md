# ChatGPT replica

| Field | Value |
|---|---|
| Reference | https://chatgpt.com, web, signed out, zh-CN, captured 2026-12-16 (same as `manifest.ts`) |
| Route | `#/landing/chatgpt` (the docs entry `#/pages/chatgpt-landing` embeds it) |
| Code | `site/src/landing/chatgpt/` (`manifest.ts`, `tokens.css`, page code) |
| Parity | `node scripts/parity/run.ts chatgpt --ref <dir>`; the chatgpt.com capture (signed out, headless Chromium, 1440x900 / 820x900 / 390x844, light and dark) lives outside the repo in `.tmp-check/parity/chatgpt/so/out/shots/` |

Colours live only in `tokens.css`: ChatGPT's gray ramp (`--gray-0` #fff ... `--gray-1000` #0d0d0d) on the base tokens, dark in the signed-in grays (main #212121, sidebar #181818, composer and bubbles #303030, menus #353535), never #000. Signed-out chatgpt.com paints dark mode #000, so dark diffs against the reference capture are background only. Signed-in surfaces (history, projects, settings tabs, share link, profile menu, plans, search chats, attachments) have no reference shot and follow ChatGPT's published layout.

## Elements

| Reference | Ours | HX-UI parts | Tokens and vars | Status |
|---|---|---|---|---|
| 260px sidebar, drawer under 768px | `page.tsx`, `chat-sidebar.tsx` | `SidebarProvider`, `Sidebar collapsible="icon"`, `SidebarInset` | `--sidebar*` | matched |
| Sidebar rows 36px, 10px radius, 18px icons | `chat-sidebar.tsx` | `SidebarMenuButton size="md"` | `--sidebar-accent` | matched |
| Logo, collapse toggle, collapsed rail | `chat-sidebar.tsx`, `logo.tsx` | `SidebarTrigger`, `Tooltip` | | matched |
| History groups, row menu (share, rename, move, archive, delete), inline rename, delete confirm | `chat-sidebar.tsx`, `use-chats.ts` | `SidebarGroup`, `SidebarMenuAction`, `DropdownMenu size="lg"`, `Input`, `ConfirmDialog` | `--hx-menu-shadow` | approximated (no reference shot) |
| Profile button, plan line, profile menu | `chat-sidebar.tsx` | `Avatar`, `DropdownMenu size="lg"` | avatar part: `--muted`, `--foreground` | approximated (no reference shot) |
| Header: model picker, upgrade pill, temporary chat, share, more | `topbar.tsx` | `DropdownMenu`, `Button`, `Tooltip` | upsell-pill part: `--brand`, `--brand-soft`, `--accent` | matched (signed-out header shows log in instead) |
| Composer pill 52px from sm up, two rows once text wraps | `composer.tsx` | `PromptInput collapsible="content"` | `--hx-prompt-pill-padding-sm` | matched; 390 pill is 50px vs 48px |
| "+" menu: photos and files, image, think, deep research, web search, more | `composer.tsx` | `PromptInput addButton` render prop with `pickFiles`, `DropdownMenu size="lg"` | | matched |
| Tool chip, file chips | `composer.tsx` | `ComposerChip`, `PromptInput` attachments | `--brand` | approximated (upload needs sign-in) |
| Dictation mic, voice-mode button, voice sheet | `composer.tsx`, `dialogs.tsx` | `PromptInput status` / `idleAction`, `Dialog` | `--chatgpt-orb-highlight`, `--chatgpt-orb-deep` | matched |
| Blue send / stop | `composer.tsx` | `PromptInput busy` | `--hx-prompt-submit-bg`, `--hx-prompt-submit-fg`, `--hx-prompt-submit-size` | matched |
| Home heading, suggestion chips, temporary chat | `page.tsx` | page markup | | matched |
| User bubble: 18px radius, blue tint, blue text | `thread.tsx` | `UserMessage` | `--hx-agent-bubble`, `--hx-agent-bubble-fg`, `--hx-agent-bubble-radius`, `--hx-agent-bubble-padding`, `--hx-agent-bubble-text`, `--hx-agent-bubble-leading` | matched |
| Edit a user message in place | `thread.tsx` | `UserMessage editing` | | approximated (no reference shot) |
| Reply markdown, 768px text column | `thread.tsx` | `AssistantMessage`, `Markdown`, `Conversation` | | matched |
| Code card: 24px radius, muted surface, language top left, copy always shown, 26px lines | `thread.tsx` | `Markdown codeVariant="card" codeLineNumbers={false}` | `--hx-code-radius`, `--hx-code-line-height`, `--muted` | matched; highlighting stays One Light / One Dark Pro |
| Reply table: full width, row hairlines | `thread.tsx` | `AssistantMessage` (DSH turn table) | | approximated: 13px cells, 10px 16px padding, 500 header (chatgpt.com 14px, 8px, 600) |
| Action row: copy, good, bad, share, try again, more (branch, read aloud) | `thread.tsx` | `AssistantMessage actions`, `IconButton size="md"`, `DropdownMenu size="lg"` | `--hx-agent-action-size`, `--hx-agent-action-icon`, `--hx-agent-action-radius` | matched |
| Streaming, thinking shimmer, stop, scroll-to-bottom circle | `thread.tsx` | `TextShimmer`, `Conversation scrollButton="icon"` | | matched |
| Pill tooltips: 24px radius, black 82% (dark #383838 78%), 13px semibold, no arrow | all | `TooltipContent arrow={false}` | `--hx-tooltip-*` | matched (values from computed styles) |
| Share, settings tabs, log in, search chats, shortcuts, plans | `dialogs.tsx`, `settings-dialog.tsx` | `Dialog`, `Tabs`, `Select`, `Switch`, `CommandDialog`, `Kbd` | upsell-plan part: `--brand`, `--brand-soft`, `--brand-foreground`, `--accent` | approximated (no reference shot) |
| Toasts | page | `Toaster` | | approximated |
| Shortcuts: Ctrl+Shift+O, Ctrl+K, Ctrl+Shift+S, Ctrl+/, Shift+Esc, Ctrl+Shift+C, Ctrl+Shift+Backspace | `page.tsx` | page key handler | | matched |

## Library decisions

Each prop #171 added for this page, and what it became under the #181 rule. "var" means a `--hx-<component>-*` var whose default keeps the library look and which `tokens.css` overrides; "structure" means a variant whose DOM differs, named by that structure.

| #171 prop | Decision | Now | Why |
|---|---|---|---|
| `TooltipContent variant="bubble"` | var + structure | `arrow={false}`; `--hx-tooltip-bg`, `-fg`, `-radius`, `-padding`, `-text`, `-leading`, `-weight`, `-shadow`, `-backdrop` | only the arrow is structure; radius, colour, type and blur are look |
| `Markdown codeVariant="card"` / `CodeBlock variant="card"` | structure + var | variant kept (caption row with language and an always-shown copy, no floating tools); `--hx-code-radius`, `--hx-code-line-height` | the caption row and tool placement change the DOM; 24px radius and 26px lines are look |
| `Markdown codeLineNumbers` | kept | | behaviour |
| `Markdown tableVariant="lines"` | removed | | reply tables render through the DSH turn table (already rule-lined), so the prop had no effect on the page |
| `UserMessage tone="brand"` | var | `--hx-agent-bubble`, `--hx-agent-bubble-fg`, `--hx-agent-bubble-radius`, `-padding`, `-text`, `-leading` | colour and shape only |
| `UserMessage` / `AssistantMessage actionSize="md"` | var | `--hx-agent-action-size`, `--hx-agent-action-icon`, `--hx-agent-action-radius` | size only; turn.css painted the row, so the prop had no effect |
| `UserMessage editing`, `onEditSubmit`, `onEditCancel` | kept | | behaviour |
| `PromptInput submitTone="brand"` | var | `--hx-prompt-submit-bg`, `--hx-prompt-submit-fg` | colour only |
| `PromptInput` 52px pill and 36px send in content mode | var | `--hx-prompt-pill-padding` / `--hx-prompt-pill-padding-sm`, `--hx-prompt-submit-size` | size only; no longer tied to `collapsible="content"` |
| `PromptInput collapsible="content"`, `addButton` (node or `pickFiles` render prop), `idleAction` | kept | | behaviour and slots |
| `Conversation scrollButton="icon"`, text-column width | kept | | structure (icon-only circle) and layout |
| `IconButton` / `CopyIconButton size="md"`, `CopyIconButton onCopied` | kept | | size step of a generic control, callback |
| `DropdownMenuContent` / `SubContent size="lg"` | kept + var | `--hx-menu-shadow` (default `--shadow-float`) | density step; its shadow was the one raw colour in src |
| `SidebarMenuButton size="md"` | kept | | density step |

## Gaps

- Code card copy button hover: chatgpt.com fills it with a lighter circle; the card keeps the computed resting values
- Reply tables keep the DSH turn metrics (see Elements)
- The mobile composer pill is 50px against 48px; the signed-out mobile home centers the composer, the page pins it to the bottom as signed-in ChatGPT does
- Playwright Firefox with touch emulation sends a bare click without pointer events, so Radix menus ignore `click()`; the interaction run taps there, as a phone does
