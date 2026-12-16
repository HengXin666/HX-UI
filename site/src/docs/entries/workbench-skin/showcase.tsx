import * as React from "react";
import { AlarmClock, Archive, Bell, Bot, CircleHelp, CircleUserRound, ClipboardCheck, Columns3, FileText, Folder, FolderMinus, Layers, ListFilter, MessageSquareText, Plus, Search, Settings, Sparkles, SquarePen } from "lucide-react";
import {
  AgentsWorkingPill,
  AppRail,
  ChatDock,
  ChatLauncher,
  HeaderActions,
  HeaderMain,
  HeaderIconButton,
  InboxTabs,
  IssueStatusIcon,
  PageHeader,
  PanelIconButton,
  PanelList,
  PanelMore,
  PanelRow,
  PanelSection,
  RailAccount,
  RailActions,
  RailFooter,
  RailIconButton,
  RailNav,
  RailNavItem,
  RailWorkspace,
  SpacePanel,
  ViewPicker,
  WorkbenchShell,
  useWorkbench,
} from "@/workbench";
import { AutoGlyph, TeamGlyph } from "./glyphs";
import { WorkbenchCanvasView, type WorkbenchCanvas } from "./views";
import { loadWorkbenchFonts } from "./fonts";
import { ACCOUNT, INBOX, INBOX_MORE, INBOX_TOTAL, PINNED, PINNED_MORE, PINNED_PROJECT, PRODUCT, VIEWS, WORKING_AGENTS, WORKSPACE } from "./data";

const VIEW_ICON = [ClipboardCheck, CircleUserRound, Bot, Bell, Layers, Layers] as const;

function Rail() {
  return (
    <AppRail>
      <RailWorkspace initial={WORKSPACE.initial} />
      <RailActions>
        <RailIconButton label="New issue" icon={<SquarePen size={18} aria-hidden="true" />} />
        <RailIconButton label="Search..." icon={<Search size={18} aria-hidden="true" />} />
      </RailActions>
      <RailNav>
        <RailNavItem href="#/showcase/workbench" active label="Work" badge={INBOX_TOTAL} icon={<ClipboardCheck size={20} aria-hidden="true" />} />
        <RailNavItem href="#/showcase/workbench" label="Docs" icon={<FileText size={20} aria-hidden="true" />} />
        <RailNavItem href="#/showcase/workbench" label="Team" icon={<TeamGlyph size={20} />} />
        <RailNavItem href="#/showcase/workbench" label="Chat" icon={<MessageSquareText size={20} aria-hidden="true" />} />
        <RailNavItem href="#/showcase/workbench" label="Auto" icon={<AutoGlyph size={20} />} />
      </RailNav>
      <RailFooter>
        <RailIconButton label="Help" icon={<CircleHelp size={18} aria-hidden="true" />} />
        <RailIconButton label="Settings" icon={<Settings size={18} aria-hidden="true" />} />
        <RailAccount initial={ACCOUNT.initial} />
      </RailFooter>
    </AppRail>
  );
}

const plus = (label: string) => (
  <button key={label} type="button" aria-label={label} className="flex size-6 items-center justify-center rounded-[var(--wb-radius-md)] border border-transparent text-muted-foreground outline-none hover:bg-wb-surface-hover hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50">
    <Plus size={12} aria-hidden="true" />
  </button>
);

function Panel() {
  const { tier } = useWorkbench();
  const [tab, setTab] = React.useState("inbox");
  return (
    <SpacePanel title="Work">
      <PanelSection title="Pinned">
        <PanelList>
          {PINNED.slice(0, 3).map((i) => (
            <PinnedRow key={i.id} issue={i} />
          ))}
          <PanelRow padEnd="lg" dimmed leading={<Folder size={16} aria-hidden="true" className="shrink-0" />} title={PINNED_PROJECT} href="#/showcase/workbench" />
          <PinnedRow issue={PINNED[3]} />
        </PanelList>
        <PanelMore>Show {PINNED_MORE} more...</PanelMore>
      </PanelSection>
      <PanelSection
        title={
          <InboxTabs
            value={tab}
            onValueChange={setTab}
            tabs={[
              { id: "inbox", label: "Inbox", count: INBOX_TOTAL },
              { id: "snoozed", label: "Snoozed", icon: <AlarmClock size={14} aria-hidden="true" /> },
              { id: "archived", label: "Archived", icon: <Archive size={14} aria-hidden="true" /> },
            ]}
          />
        }
      >
        <PanelList>
          {INBOX.map((i) => (
            <PanelRow
              key={i.id}
              leading={<IssueStatusIcon status={i.status} />}
              title={i.title}
              href="#/showcase/workbench"
              unread={i.unread}
              dimmed={!i.unread}
              meta={i.age}
              hoverActions={
                <>
                  <PanelIconButton label="Snooze"><AlarmClock size={12} aria-hidden="true" /></PanelIconButton>
                  <PanelIconButton label="Archive"><Archive size={12} aria-hidden="true" /></PanelIconButton>
                </>
              }
            />
          ))}
        </PanelList>
        <PanelMore>Show {INBOX_MORE} more...</PanelMore>
        {tier === "compact" && <PanelMore>All notifications</PanelMore>}
      </PanelSection>
      <PanelSection title="Views" actions={plus("New view")}>
        <PanelList>
          {VIEWS.map((v, k) => {
            const Icon = VIEW_ICON[k];
            return (
              <PanelRow
                key={v}
                active={k === 0}
                dimmed={k !== 0}
                leading={<Icon size={16} aria-hidden="true" className="shrink-0" />}
                title={v}
                href="#/showcase/workbench"
              />
            );
          })}
        </PanelList>
        <PanelMore className="mt-px">All views</PanelMore>
      </PanelSection>
      <PanelSection title="Projects" actions={plus("New project")}>
        <PanelList>
          <PanelRow dimmed leading={<FolderMinus size={16} aria-hidden="true" className="shrink-0" />} title="No project" />
        </PanelList>
      </PanelSection>
    </SpacePanel>
  );
}

function PinnedRow({ issue }: { issue: (typeof PINNED)[number] }) {
  return (
    <PanelRow
      padEnd="sm"
      leading={<span className="-m-1 flex size-[22px] shrink-0 items-center justify-center p-1"><IssueStatusIcon status={issue.status} /></span>}
      title={issue.title}
      href="#/showcase/workbench"
      trailing={
        <span aria-label={issue.activity} className="flex size-4 shrink-0 items-center justify-center">
          <span className="size-2 rounded-full bg-brand" />
        </span>
      }
    />
  );
}

export interface WorkbenchShowcaseProps {
  /** Space panel open on first render; unset follows the viewport (open from 1024px) */
  panel?: boolean;
  /** Drawer nav open on first render (below 768px) */
  drawer?: boolean;
  /** Open the "Display settings" tooltip with the button focused, as in the baseline shots */
  tip?: boolean;
  /** Recent chat chips in the dock */
  chips?: boolean;
  /** What the canvas holds under the header; empty (the parity baseline) by default */
  canvas?: WorkbenchCanvas;
}

/** The workbench app shell with the Northwind Labs demo data; the canvas holds the list, board or issue detail, or stays empty as in the baseline shots */
export function WorkbenchShowcase({ panel, drawer, tip, chips, canvas = "empty" }: WorkbenchShowcaseProps) {
  const display = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => void loadWorkbenchFonts(), []);
  React.useEffect(() => {
    if (tip) display.current?.focus({ focusVisible: true } as FocusOptions);
  }, [tip]);
  return (
    <WorkbenchShell
      rail={<Rail />}
      panel={<Panel />}
      defaultPanelOpen={panel}
      defaultDrawerOpen={drawer}
      dock={
        <ChatDock
          askIcon={<Sparkles size={14} aria-hidden="true" />}
          askLabel={`Ask ${PRODUCT}`}
          chips={chips ? [{ id: "c1", title: "Why is cloud-pool-b slow?", live: true }, { id: "c2", title: "Release notes draft" }] : undefined}
        />
      }
      launcher={<ChatLauncher aria-label={`Ask ${PRODUCT}`} />}
    >
      <PageHeader>
        <HeaderMain>
          <ViewPicker icon={<ClipboardCheck size={16} aria-hidden="true" />} label="All issues" />
          <HeaderIconButton wide label="Filter" icon={<ListFilter size={16} aria-hidden="true" />} />
        </HeaderMain>
        <HeaderActions>
          <AgentsWorkingPill agents={WORKING_AGENTS} />
          <HeaderIconButton ref={display} label="Display" tip="Display settings" tipOpen={tip || undefined} icon={<Columns3 size={18} aria-hidden="true" />} />
          <HeaderIconButton label="New issue" icon={<SquarePen size={18} aria-hidden="true" />} />
        </HeaderActions>
      </PageHeader>
      <WorkbenchCanvasView canvas={canvas} />
    </WorkbenchShell>
  );
}
