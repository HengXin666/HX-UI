/**
 * @hx/ui/workbench: a component family of its own, the multi-agent workbench: app shell (rail, space panel, page header, chat dock, drawer nav) and issue views (list, board, filter bar, detail properties)
 * Not a site skin: WorkbenchShell sets data-workbench on its root and the measured tokens (workbench.css inside theme.css) apply only there; type is Inter, see the workbench docs for loading it
 */
export { WorkbenchShell, NavDrawer, SidebarToggle, useWorkbench, useWorkbenchPortal, type WorkbenchShellProps, type WorkbenchTier } from "./shell";
export { AppRail, RailWorkspace, RailActions, RailIconButton, RailNav, RailNavItem, RailFooter, RailAccount, type RailWorkspaceProps, type RailIconButtonProps, type RailNavItemProps, type RailAccountProps } from "./app-rail";
export { SpacePanel, PanelSection, PanelList, PanelRow, PanelIconButton, PanelMore, InboxTabs, type SpacePanelProps, type PanelSectionProps, type PanelRowProps, type InboxTab, type InboxTabsProps } from "./space-panel";
export { PageHeader, HeaderMain, HeaderActions, ViewPicker, HeaderIconButton, WbTooltipContent, AgentsWorkingPill, type ViewPickerProps, type HeaderIconButtonProps, type WorkingAgent, type AgentsWorkingPillProps } from "./page-header";
export { wbIconButton, wbIconButtonSm } from "./classes";
export { ChatDock, ChatLauncher, type ChatChip, type ChatDockProps } from "./chat-dock";
export { IssueStatusIcon, ISSUE_STATUS_LABEL, type IssueStatus, type IssueStatusIconProps } from "./status-icon";
export { IssuePriorityIcon, ISSUE_PRIORITY_LABEL, type IssuePriority, type IssuePriorityIconProps } from "./priority-icon";
export { ActorAvatar, UnassignedAvatar, PropertyChip, type ActorAvatarProps, type PropertyChipProps } from "./actor";
export { IssueList, IssueGroup, IssueRow, IssueRowCell, type IssueGroupProps, type IssueRowProps, type IssueRowCellProps } from "./issue-list";
export { Board, BoardColumn, BoardCard, type BoardColumnProps, type BoardCardProps } from "./board";
export { FilterBar, FilterChip, type FilterBarProps, type FilterChipProps } from "./filter-bar";
export { DetailLayout, PropertySection, PropertyList, PropertyRow, PropertyValue, type DetailLayoutProps, type PropertySectionProps, type PropertyRowProps, type PropertyValueProps } from "./properties";
