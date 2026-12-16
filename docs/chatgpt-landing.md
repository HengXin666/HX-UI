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

| Area | ChatGPT element | HX-UI component | Status |
| --- | --- | --- | --- |
| Shell | Sidebar + main, 260px sidebar, resizes to drawer under 768px | `SidebarProvider`, `Sidebar`, `SidebarInset` | ext (width prop, drawer side) |
| Shell | Top bar: model picker left, share / temporary chat / login right | `Button`, `DropdownMenu` | page |
| Sidebar | Logo row with collapse toggle | `SidebarHeader`, `SidebarTrigger`, `Tooltip` | lib |
| Sidebar | Collapsed rail (icons only, logo swaps to open icon on hover) | `Sidebar collapsible="icon"` | ext |
| Sidebar | New chat, Search chats, Images, Library, GPTs, Projects rows | `SidebarMenuButton` | lib |
| Sidebar | History list with section labels (今天 / 前 7 天) | `SidebarGroup`, `SidebarGroupLabel` | not captured |
| Sidebar | History row hover "..." menu: share, rename, archive, delete | `SidebarMenuAction`, `DropdownMenu` | not captured |
| Sidebar | Inline rename input | `Input` | not captured |
| Sidebar | Delete confirm | `ConfirmDialog` | not captured |
| Sidebar | Signed-out footer card "Get responses tailored to you" + Log in | `Card`, `Button` | page |
| Sidebar | Profile button with plan line, profile menu | `Avatar`, `DropdownMenu` | not captured |
| Sidebar | Upgrade / plan row | `SidebarMenuButton`, `Dialog` | not captured |
| Composer | Pill composer, single row until text wraps, grows to 2 rows | `PromptInput` | ext (`collapsible="content"`) |
| Composer | "+" attach menu (photos & files, create image, deep research, more) | `PromptInput addButton`, `DropdownMenu` | ext |
| Composer | Tools chips after picking a tool (removable) | `ComposerChip` | lib |
| Composer | Dictation mic button | `PromptInput status` slot, `Tooltip` | ext (status visible in pill) |
| Composer | Voice button (filled circle, wave glyph) | `Button` | page |
| Composer | Send (arrow) / stop (square) | `PromptInput busy` | ext (ChatGPT sizes) |
| Composer | Multiline growth, max height then scroll | `PromptInput maxHeight` | lib |
| Composer | Suggestion chip "What can you do?" | `Button variant="outline"` pill | page |
| Messages | User bubble (right, #f4f4f4 / #303030, 18px radius) | `UserMessage` | ext (`bubble` corner) |
| Messages | User actions: copy, edit | `UserMessage onEdit` | lib |
| Messages | Edit user message in place, cancel / send | `UserMessage` edit mode | ext |
| Messages | Assistant markdown, headings, lists | `AssistantMessage`, `Markdown` | lib |
| Messages | Code block with language header and copy | `CodeBlock` | lib |
| Messages | Table | `Markdown` table | lib |
| Messages | Assistant actions: copy, good, bad, read aloud, share, try again, more | `AssistantMessage actions`, `IconButton` | page |
| Messages | Try again menu (switch model, branch in new chat) | `DropdownMenu` | page |
| Messages | Streaming: thinking shimmer, token stream, stop | `TextShimmer`, `Markdown` streaming | lib |
| Messages | Scroll-to-bottom button | `Conversation` | lib |
| Header | Model picker (ChatGPT / Plus, Auto / Instant / Thinking) | `DropdownMenu` radio items | page |
| Header | Temporary chat toggle and banner | `Button`, `Tooltip` | page |
| Dialogs | Share dialog with link and copy | `Dialog`, `CopyField` | not captured |
| Dialogs | Settings dialog with left tabs (General, Notifications, Personalization, ...) | `Dialog`, `Tabs orientation="vertical"`, `Switch`, `Select` | ext (vertical tabs) |
| Dialogs | Login / sign up dialog | `Dialog`, `Button`, `Input` | page |
| Dialogs | Search chats dialog | `CommandDialog` | not captured |
| Dialogs | Keyboard shortcuts dialog | `Dialog`, `Kbd` | page |
| Dialogs | Upgrade / plans dialog | `Dialog`, `Card`, `Tabs` | not captured |
| Feedback | Toasts (copied, link copied, chat archived) | `Toaster` (sonner) | lib |
| Feedback | Tooltips with shortcut | `Tooltip`, `Kbd` | lib |
| Keyboard | Ctrl+Shift+O new chat, Ctrl+K search, Ctrl+Shift+S toggle sidebar, Ctrl+/ shortcuts, Esc close | page key handler | page |
| Mobile | 390 layout: top bar with menu, drawer sidebar, full-width composer | `Sidebar` mobile sheet | lib |
