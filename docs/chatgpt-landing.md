# ChatGPT landing page: reference inventory and mapping

Page: `#/landing/chatgpt` (alias of `#/pages/chatgpt-landing/full`), built only from `@hx/ui` components. Where a component did not match chatgpt.com it was changed in the library, not wrapped or reskinned.

## Reference

- Baseline: chatgpt.com, signed out, headless Chromium (fresh context, no cookies, no profile), light and dark, viewports 1440x900, 820x900, 390x844. Script and shots live outside the repo in `.tmp-check/parity/chatgpt/so/` (`capture-so.mjs`, `out/shots/<state>-<scheme>-<width>.png`, `out/dump/` element dumps and computed tokens).
- Palette: ChatGPT's own gray ramp read from its stylesheet (`--gray-0` #fff ... `--gray-1000` #0d0d0d). Light: surface #fcfcfc / #ffffff, text #0d0d0d / #5d5d5d / #8f8f8f, hover #0000000d, border #0000001a. Dark: ChatGPT's signed-in grays, main #212121 (`--gray-800`), sidebar #181818 (`--gray-900`), composer and bubbles #303030 (`--gray-700`), menus #353535, text #fff / #afafaf.
- Signed-out chatgpt.com currently paints dark mode #000. The page does not copy that; the owner asked for ChatGPT's dark grays, so dark regions diff against the signed-out shots by background only, recorded per region in the PR comment.
- Signed-in-only surfaces (history list, projects, GPTs, library, full settings tabs, search chats, share links, profile menu, plan card) were not captured in this run; they follow ChatGPT's published layout and are listed below as `not captured`.

## Status

- `lib`: existing component used as is
- `ext`: component changed in this PR so it matches
- `page`: page-level composition of library parts (layout, copy, sample data)
- `not captured`: signed-in-only on chatgpt.com, built without a baseline shot

## Inventory

Baseline column: `so` captured signed out (`out/shots/<state>-<scheme>-<width>.png`), `n/a` signed-in only on chatgpt.com (not captured, built from ChatGPT's signed-in layout).

| Area | ChatGPT element | HX-UI component | Status | Baseline |
| --- | --- | --- | --- | --- |
| Shell | 260px sidebar + main, drawer under 768px | `SidebarProvider` (`--sidebar-width: 260px`), `Sidebar`, `SidebarInset` | lib | so `shell`, `sidebar-drawer` |
| Shell | Header: model picker, upgrade offer, temporary chat, share, more | `DropdownMenu`, `Button`, `Tooltip` | page | so `shell` (signed-out header has Log in / Sign up instead) |
| Sidebar | Logo + collapse toggle with tooltip | `SidebarHeader`, `SidebarTrigger`, `Tooltip` | lib | so `tooltip` |
| Sidebar | Collapsed rail, logo turns into the open icon on hover | `Sidebar collapsible="icon"` | lib | so `sidebar-collapsed`, `rail-hover` |
| Sidebar | Rows 36px, 10px radius, 18px icons: new chat, search chats, images, library, GPTs | `SidebarMenuButton size="md"` | ext | so `nav-hover` |
| Sidebar | Projects: new project, project rows | `SidebarGroup`, `SidebarMenuButton` | lib | n/a |
| Sidebar | History grouped by 今天 / 昨天 / 前 7 天 / 前 30 天 | `SidebarGroup`, `SidebarGroupLabel` | lib | n/a |
| Sidebar | Row "..." menu: share, rename, move to project (submenu), archive, delete | `SidebarMenuAction showOnHover`, `DropdownMenu size="lg"`, `DropdownMenuSub` | ext | n/a |
| Sidebar | Inline rename (Enter saves, Esc cancels) | `Input` | lib | n/a |
| Sidebar | Delete confirm | `ConfirmDialog tone="destructive"` | lib | n/a |
| Sidebar | Profile button with plan line, upgrade pill, profile menu | `Avatar`, `SidebarMenuButton`, `DropdownMenu` | lib | n/a |
| Composer | Pill while one line fits, two rows once text wraps or has a newline | `PromptInput collapsible="content"` | ext | so `composer-focus`, `composer-typed`, `composer-multiline` |
| Composer | "+" menu: photos and files, create image, think, deep research, web search, more submenu | `PromptInput addButton`, `DropdownMenu size="lg"` | ext | so `attach-menu` |
| Composer | Selected tool chip, removable | `ComposerChip asChild` | lib | n/a |
| Composer | Dictation mic in the pill, transcript lands on stop | `PromptInput status` (now shown in the pill) | ext | so `dictation-hover` |
| Composer | Voice mode button (blue circle) while empty, voice mode sheet | `PromptInput idleAction`, `Dialog` | ext | so `voice-hover` |
| Composer | Send (blue) / stop, Enter sends, Shift+Enter new line, max height then scroll | `PromptInput submitTone="brand"`, `busy` | ext | so `composer-typed`, `chat-stop-hover` |
| Home | Heading, suggestion chips | `Button`-like pills | page | so `shell`, `chip-hover` |
| Home | Temporary chat state | page state | page | n/a |
| Messages | User bubble, 18px radius, blue tint with blue text | `UserMessage tail={false} tone="brand"` | ext | so `chat-done`, `chat-user-hover` |
| Messages | Edit user message in place (cancel / send, Esc, Enter) | `UserMessage editing` | ext | n/a |
| Messages | Assistant markdown, headings, lists | `AssistantMessage`, `Markdown` | lib | so `chat-done` |
| Messages | Code block without line numbers, light / dark theme | `Markdown codeLineNumbers={false}`, `codeTheme="auto"` | ext | so `chat-codeblock` |
| Messages | Table | `Markdown` GFM table | lib | so `chat-table` |
| Messages | Actions: copy, good, bad, share, try again menu, more (branch, read aloud) | `AssistantMessage actionSize="md"`, `IconButton size="md"`, `DropdownMenu` | ext | so `chat-assistant-actions` (signed out: copy, good, bad, share) |
| Messages | Streaming, thinking shimmer, stop | `TextShimmer`, `Markdown streaming`, `PromptInput busy` | lib | so `chat-streaming` |
| Messages | Scroll-to-bottom circle above the composer | `Conversation scrollButton="icon"` | ext | so `chat-top` |
| Header | Model picker: Auto / Instant / Thinking / Pro, upgrade row | `DropdownMenu size="lg"` | page | n/a |
| Dialogs | Share: preview, create link, copy | `Dialog`, `Button` | page | so `chat-share` (signed out shows a tooltip only) |
| Dialogs | Settings with tabs: 常规, 通知, 个性化, 应用, 数据管理, 安全, 账户 | `Dialog`, `Tabs orientation="vertical"`, `Select`, `Switch` | lib | so `settings` (signed out: a page with two cards) |
| Dialogs | Log in / sign up | `Dialog`, `Button`, `Input` | page | so `login-dialog` |
| Dialogs | Search chats | `CommandDialog` | lib | n/a |
| Dialogs | Keyboard shortcuts | `Dialog`, `Kbd`, `KbdGroup` | lib | n/a (Ctrl+/ is not bound signed out) |
| Dialogs | Upgrade plans: personal / business | `Dialog`, `Tabs`, `Button` | page | n/a |
| Feedback | Toasts: feedback, copied, archived with undo, deleted, branched | `Toaster` (sonner) | lib | n/a |
| Feedback | Tooltips | `Tooltip` | lib | so `tooltip`, `dictation-hover` |
| Keyboard | Ctrl+Shift+O, Ctrl+K, Ctrl+Shift+S, Ctrl+/, Shift+Esc, Ctrl+Shift+C, Ctrl+Shift+Backspace, Esc stops | page key handler | page | n/a |
| Mobile | 390: menu button, drawer, full-width composer pinned to the bottom | `Sidebar` mobile sheet | lib | so `*-390` |

## Library changes

- `PromptInput`: `collapsible="content"`, `addButton`, `idleAction`, `submitTone`
- `UserMessage`: `tail`, `tone`, `actionSize`, `editing` with `onEditSubmit` / `onEditCancel`
- `AssistantMessage`: `actionSize`; `IconButton` / `CopyIconButton`: `size="md"`
- `Conversation`: `scrollButton="icon"`
- `Markdown`: `codeLineNumbers`
- `DropdownMenuContent` / `DropdownMenuSubContent`: `size="lg"`
- `SidebarMenuButton`: `size="md"`

All are opt-in props; existing callers render as before.
