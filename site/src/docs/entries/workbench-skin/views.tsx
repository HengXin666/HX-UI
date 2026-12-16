// Canvas contents of the workbench showcase: list, board and issue detail built from the @/workbench issue views
import * as React from "react";
import { CalendarDays, CircleDot, Folder, MoreHorizontal, Plus, SignalHigh, Tag, User } from "lucide-react";
import {
  ActorAvatar,
  Board,
  BoardCard,
  BoardColumn,
  DetailLayout,
  FilterBar,
  FilterChip,
  ISSUE_PRIORITY_LABEL,
  ISSUE_STATUS_LABEL,
  IssueGroup,
  IssueList,
  IssuePriorityIcon,
  IssueRow,
  IssueRowCell,
  IssueStatusIcon,
  PropertyChip,
  PropertyList,
  PropertyRow,
  PropertySection,
  PropertyValue,
  UnassignedAvatar,
  wbIconButtonSm,
} from "@/workbench";
import { BOARD_STATUSES, ISSUES, type DemoBoardIssue } from "./data";

export type WorkbenchCanvas = "empty" | "list" | "board" | "detail";

const HREF = "#/showcase/workbench";
const LIST_ORDER = ["in_progress", "in_review", "todo", "backlog", "done"] as const;

function Chips({ issue }: { issue: DemoBoardIssue }) {
  if (!issue.project && !issue.labels?.length) return null;
  return (
    <>
      {issue.project && <PropertyChip icon={<Folder size={12} aria-hidden="true" />}>{issue.project}</PropertyChip>}
      {issue.labels?.map((l) => <PropertyChip key={l} icon={<Tag size={12} aria-hidden="true" />}>{l}</PropertyChip>)}
    </>
  );
}

function Assignee({ issue, withName }: { issue: DemoBoardIssue; withName?: boolean }) {
  if (!issue.assignee) return <UnassignedAvatar />;
  return (
    <>
      <ActorAvatar name={issue.assignee.name} kind={issue.assignee.kind} />
      {withName && <span>{issue.assignee.name}</span>}
    </>
  );
}

function Filters() {
  const [on, setOn] = React.useState({ assignee: true, priority: true });
  return (
    <FilterBar onClear={() => setOn({ assignee: false, priority: false })}>
      {on.assignee && (
        <FilterChip
          icon={<User aria-hidden="true" />}
          label="Assignee"
          valueIcons={<><ActorAvatar name="Atlas" kind="agent" size={16} /><ActorAvatar name="Juno" kind="agent" size={16} /></>}
          value="Atlas, Juno"
          onRemove={() => setOn((s) => ({ ...s, assignee: false }))}
        />
      )}
      {on.priority && (
        <FilterChip
          icon={<SignalHigh aria-hidden="true" />}
          label="Priority"
          operator="is not"
          valueIcons={<IssuePriorityIcon priority="none" size={12} />}
          value="No priority"
          onRemove={() => setOn((s) => ({ ...s, priority: false }))}
        />
      )}
    </FilterBar>
  );
}

function ListView() {
  return (
    <>
      <Filters />
      <IssueList>
        {LIST_ORDER.map((s) => {
          const rows = ISSUES.filter((i) => i.status === s);
          return (
            <IssueGroup key={s} title={ISSUE_STATUS_LABEL[s]} icon={<IssueStatusIcon status={s} />} count={rows.length} onAdd={() => {}} defaultOpen={s !== "done"}>
              {rows.map((i, k) => (
                <IssueRow
                  key={i.id}
                  identifier={i.id}
                  title={i.title}
                  status={i.status}
                  priority={i.priority}
                  href={HREF}
                  selected={s === "in_progress" && k === 0}
                  chips={<Chips issue={i} />}
                  trailing={
                    <>
                      <IssueRowCell width={78} hideBelow="md">{i.due && <><CalendarDays size={12} aria-hidden="true" /><span>{i.due}</span></>}</IssueRowCell>
                      <span className="flex w-[26px] shrink-0 items-center justify-center"><Assignee issue={i} /></span>
                    </>
                  }
                />
              ))}
            </IssueGroup>
          );
        })}
      </IssueList>
    </>
  );
}

function BoardView() {
  return (
    <>
      <Filters />
      <Board>
        {BOARD_STATUSES.map((s) => {
          const cards = ISSUES.filter((i) => i.status === s);
          return (
            <BoardColumn
              key={s}
              title={ISSUE_STATUS_LABEL[s]}
              icon={<IssueStatusIcon status={s} />}
              count={cards.length}
              actions={
                <>
                  <button type="button" aria-label="Column options" className={wbIconButtonSm}><MoreHorizontal size={14} aria-hidden="true" /></button>
                  <button type="button" aria-label="New issue" className={wbIconButtonSm}><Plus size={14} aria-hidden="true" /></button>
                </>
              }
            >
              {cards.map((i, k) => (
                <BoardCard
                  key={i.id}
                  identifier={i.id}
                  title={i.title}
                  priority={i.priority}
                  description={i.description}
                  chips={<Chips issue={i} />}
                  assignee={<Assignee issue={i} withName />}
                  meta={i.due && <span className="flex items-center gap-1"><CalendarDays size={12} aria-hidden="true" />{i.due}</span>}
                  href={HREF}
                  selected={s === "in_progress" && k === 0}
                />
              ))}
            </BoardColumn>
          );
        })}
      </Board>
    </>
  );
}

function DetailView() {
  const issue = ISSUES.find((i) => i.id === "NW-33")!;
  return (
    <DetailLayout
      aside={
        <>
          <PropertySection title="Properties">
            <PropertyList>
              <PropertyRow label="Status"><PropertyValue icon={<IssueStatusIcon status={issue.status} />}>{ISSUE_STATUS_LABEL[issue.status]}</PropertyValue></PropertyRow>
              <PropertyRow label="Priority"><PropertyValue icon={<IssuePriorityIcon priority={issue.priority} />}>{ISSUE_PRIORITY_LABEL[issue.priority]}</PropertyValue></PropertyRow>
              <PropertyRow label="Assignee"><PropertyValue icon={<ActorAvatar name="Atlas" kind="agent" size={18} />}>Atlas</PropertyValue></PropertyRow>
              <PropertyRow label="Project"><PropertyValue icon={<Folder size={14} aria-hidden="true" />}>{issue.project}</PropertyValue></PropertyRow>
              <PropertyRow label="Due date"><PropertyValue empty icon={<CalendarDays size={14} aria-hidden="true" />}>Set due date</PropertyValue></PropertyRow>
            </PropertyList>
          </PropertySection>
          <PropertySection title="Labels" count={0} actions={<button type="button" aria-label="Add label" className={wbIconButtonSm}><Plus size={14} aria-hidden="true" /></button>}>
            <p className="px-[7px] text-wb-caption text-muted-foreground">No labels</p>
          </PropertySection>
          <PropertySection title="Sub-issues" count={2} defaultOpen={false}>
            <p className="px-[7px] text-wb-caption text-muted-foreground">2 sub-issues</p>
          </PropertySection>
        </>
      }
    >
      <div className="flex items-center gap-2 text-wb-caption text-muted-foreground">
        <CircleDot size={12} aria-hidden="true" />
        <span className="tabular-nums">{issue.id}</span>
      </div>
      <h1 className="mt-2 text-wb-title-lg font-semibold">{issue.title}</h1>
      <p className="mt-3 text-muted-foreground">{issue.description}</p>
    </DetailLayout>
  );
}

/** What fills the canvas under the page header */
export function WorkbenchCanvasView({ canvas }: { canvas: WorkbenchCanvas }) {
  if (canvas === "list") return <ListView />;
  if (canvas === "board") return <BoardView />;
  if (canvas === "detail") return <DetailView />;
  return <div className="min-h-0 flex-1" />;
}
