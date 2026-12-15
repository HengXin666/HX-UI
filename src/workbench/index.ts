/**
 * @hx/ui/workbench: app shell primitives of the workbench skin (data-skin="workbench"): rail, space panel, page header, chat dock, drawer nav
 * Styles come with the theme (workbench.css inside theme.css); type is Inter, see the workbench skin docs for loading it
 */
export { WorkbenchShell, NavDrawer, SidebarToggle, useWorkbench, useWorkbenchPortal, type WorkbenchShellProps, type WorkbenchTier } from "./shell";
export { AppRail, RailWorkspace, RailActions, RailIconButton, RailNav, RailNavItem, RailFooter, RailAccount, type RailWorkspaceProps, type RailIconButtonProps, type RailNavItemProps, type RailAccountProps } from "./app-rail";
export { SpacePanel, PanelSection, PanelList, PanelRow, PanelIconButton, PanelMore, InboxTabs, type SpacePanelProps, type PanelSectionProps, type PanelRowProps, type InboxTab, type InboxTabsProps } from "./space-panel";
export { PageHeader, HeaderMain, HeaderActions, ViewPicker, HeaderIconButton, WbTooltipContent, AgentsWorkingPill, type ViewPickerProps, type HeaderIconButtonProps, type WorkingAgent, type AgentsWorkingPillProps } from "./page-header";
export { wbIconButton } from "./classes";
export { ChatDock, ChatLauncher, type ChatChip, type ChatDockProps } from "./chat-dock";
export { IssueStatusIcon, ISSUE_STATUS_LABEL, type IssueStatus, type IssueStatusIconProps } from "./status-icon";
