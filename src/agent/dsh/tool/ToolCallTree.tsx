"use client";
// Ported from @deepseek-ai/dsh-client-ui-tool 0.3.0-rc.2 (MIT, Copyright (c) 2026 DeepSeek)
/** Root/subcall Tool composition with one keyed atomic dispatch path. */
import { memo, useCallback, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react'
import clsx from 'clsx'
import type { ToolCallBlock } from '../types'
import { DisclosureRow } from '../primitives/DisclosureRow'
import { IconEllipsisOutlineRegular } from '../primitives/icons'
import type { ToolCallOwnerProps, ToolCallPhaseProps, ToolTreeProps } from './slots'
import { ProgramCallRow } from './ProgramCallRow'
import { classifyTool, toolRowModel } from './tool-call-model'
import { GenericToolCard } from './GenericToolCard'
import { renderToolview } from './toolviews'
import css from './ToolCallTree.styles'

function toolCallPhase(block: ToolCallBlock): ToolCallPhaseProps {
  if ('kind' in block) return { phase: 'result', block }
  return block.phase === 'preparing' ? { phase: 'preparing', block } : { phase: 'start', block }
}

/** Resolve a Tool call's wire name from its current stage. */
function callName(call: ToolCallPhaseProps): string {
  return call.phase === 'result' ? call.block.call?.name ?? '' : call.block.name
}

/** One atomic call dispatched through the Tool-owned keyed slot. */
const ToolCall = memo(function ToolCall({
  renderSlot, callId, toolName, call, openFile, renderFallback, cwd, home, inspectCall, loadImage, useDisclosure, renderBody, t,
}: Pick<ToolTreeProps, 'renderSlot' | 'openFile' | 'cwd' | 'inspectCall' | 'loadImage' | 'useDisclosure' | 'renderBody' | 't'> & {
  renderFallback: (owner: ToolCallOwnerProps) => ReactNode
  callId: string
  toolName: string
  call: ToolCallPhaseProps
  home?: string | undefined
}) {
  // A host body carries its own inspect control, so the row adds DSH's only under its own card.
  const body = useMemo(() => renderBody(call.block), [renderBody, call])
  const owner: ToolCallOwnerProps = useMemo(() => ({
    callId,
    toolName,
    ...call,
    openFile,
    cwd,
    home,
    loadImage,
    useDisclosure,
    inspect: inspectCall === undefined || body !== null ? undefined : () => { inspectCall(callId) },
    body,
  }), [callId, toolName, call, openFile, cwd, home, loadImage, inspectCall, useDisclosure, body])
  const autoReviewDenied = useMemo(
    () => call.phase === 'result' && toolRowModel(toolName, call.block).autoReviewDenial !== null,
    [toolName, call],
  )
  return autoReviewDenied
    ? renderFallback(owner)
    : renderSlot(owner, t, renderFallback)
})

/** Sub-call count above which a call lists only its first sub-calls, followed by an omission row. */
const SUB_CALL_LIST_LIMIT = 24
/** Sub-calls listed in a list above the limit until the omission row is first activated; each activation doubles the count. */
const SUB_CALL_LIST_INITIAL = 20

const OMISSION_ICON = <IconEllipsisOutlineRegular size={14} />

/** The omission row reveals sub-calls through its own button; its row is not a disclosure. */
function noToggle(): void {}

type SubCallListProps = Pick<ToolTreeProps, 'renderSlot' | 'renderBody' | 'cwd' | 'openFile' | 'inspectCall' | 'loadImage' | 'useDisclosure' | 't'> & {
  renderFallback: (owner: ToolCallOwnerProps) => ReactNode
  subCalls: readonly ToolCallBlock[]
  home?: string | undefined
  programCallsOpen: boolean
}

/**
 * Render a call's sub-call rows. Above the limit, the list mounts only its first
 * {@link SUB_CALL_LIST_INITIAL} sub-calls followed by an omission row; each activation of that row
 * doubles the listed count, up to every sub-call. The listed count is local state, so remounting
 * the list returns to the initial count.
 * @param props - The sub-calls and the props each sub-call branch forwards.
 * @returns The sub-call rows.
 */
function SubCallList({ subCalls, t, ...branch }: SubCallListProps) {
  const [limit, setLimit] = useState(SUB_CALL_LIST_INITIAL)
  const listed = subCalls.length > SUB_CALL_LIST_LIMIT ? subCalls.slice(0, limit) : subCalls
  const omitted = subCalls.length - listed.length
  const reveal = () => { setLimit(count => count * 2) }
  const revealFromKeyboard = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    reveal()
  }
  return (
    <div className={css.rows} data-subcalls>
      {listed.map(child => <ToolCallBranch key={child.callId} {...branch} block={child} t={t} />)}
      {omitted > 0 && (
        <div
          className={css.omission}
          data-subcalls-omitted={omitted}
          role="button"
          tabIndex={0}
          onClick={reveal}
          onKeyDown={revealFromKeyboard}
        >
          <DisclosureRow
            icon={OMISSION_ICON}
            title={t('row.subCallsOmitted', { count: omitted })}
            open={false}
            expandable={false}
            onToggle={noToggle}
          />
        </div>
      )}
    </div>
  )
}

type ProgramCallBranchProps = Pick<ToolTreeProps, 'useDisclosure' | 't'> & {
  /** Wire name of the program tool. */
  toolName: string
  block: ToolCallBlock
  /** Whether the work-details mode shows the row open without a toggle. */
  programCallsOpen: boolean
  /** The program's own toolview and its sub-call rows, mounted only while this row is open. */
  children: ReactNode
}

/**
 * Render a program call's row with its expanded body `children`.
 * @param props - The program call, its expanded body, and the disclosure and locale seats it reads.
 * @returns The program call's row.
 */
const ProgramCallBranch = memo(function ProgramCallBranch({
  toolName, block, useDisclosure, t, programCallsOpen, children,
}: ProgramCallBranchProps) {
  // The reader's own choice persists underneath, so leaving Verbose restores rows the reader opened.
  const { expanded: opened, toggle } = useDisclosure()
  const expanded = programCallsOpen || opened
  return (
    <ProgramCallRow toolName={toolName} block={block} expanded={expanded} collapsible={!programCallsOpen} onToggle={toggle} t={t}>
      {children}
    </ProgramCallRow>
  )
})

/** One call's rows: its dispatched view and its sub-calls, under a header row when the call runs a program. */
const ToolCallBranch = memo(function ToolCallBranch({
  renderSlot, renderBody, block, cwd, home, openFile, renderFallback, inspectCall, loadImage, useDisclosure, t, programCallsOpen,
}: Pick<ToolTreeProps, 'renderSlot' | 'renderBody' | 'cwd' | 'openFile' | 'inspectCall' | 'loadImage' | 'useDisclosure' | 't'> & {
  renderFallback: (owner: ToolCallOwnerProps) => ReactNode
  block: ToolCallBlock
  home?: string | undefined
  programCallsOpen: boolean
}) {
  const call = useMemo(() => toolCallPhase(block), [block])
  const callId = block.callId
  const toolName = callName(call)
  const view = (
    <ToolCall
      renderSlot={renderSlot}
      renderBody={renderBody}
      callId={callId}
      toolName={toolName}
      call={call}
      openFile={openFile}
      renderFallback={renderFallback}
      cwd={cwd}
      home={home}
      inspectCall={inspectCall}
      useDisclosure={useDisclosure}
      loadImage={loadImage}
      t={t}
    />
  )
  const subCallRows = block.subCalls.length > 0 ? (
    <SubCallList
      renderSlot={renderSlot}
      renderBody={renderBody}
      subCalls={block.subCalls}
      cwd={cwd}
      home={home}
      openFile={openFile}
      renderFallback={renderFallback}
      inspectCall={inspectCall}
      useDisclosure={useDisclosure}
      loadImage={loadImage}
      t={t}
      programCallsOpen={programCallsOpen}
    />
  ) : null
  return (
    <div
      className={css.callRow}
      data-chat-anchor-key={`call:${callId}`}
      data-chat-call-id={callId}
    >
      {classifyTool(toolName) === 'code' ? (
        <ProgramCallBranch
          toolName={toolName}
          block={block}
          useDisclosure={useDisclosure}
          t={t}
          programCallsOpen={programCallsOpen}
        >
          <div className={clsx(css.nested, css.rows)}>
            {view}
            {subCallRows}
          </div>
        </ProgramCallBranch>
      ) : (
        <>
          {view}
          {subCallRows !== null && <div className={css.nested}>{subCallRows}</div>}
        </>
      )}
    </div>
  )
})

/**
 * Render one root Tool call and its recursive children through the same
 * atomic keyed dispatch.
 * @param props - whole-Tool owner data and the Tool-owned child-slot share.
 * @returns the Tool call tree.
 */
export function ToolCallTree({
  node, cwd, openFile, inspectCall, useDisclosure, t, programCallsOpen, renderBody,
}: Omit<ToolTreeProps, 'renderSlot' | 'loadImage'>) {
  const renderFallback = useCallback((owner: ToolCallOwnerProps) =>
    <GenericToolCard {...owner} t={t} />, [t])
  return (
    <ToolCallBranch
      renderSlot={renderToolview}
      renderBody={renderBody}
      block={node.data.root}
      cwd={cwd}
      openFile={openFile}
      renderFallback={renderFallback}
      inspectCall={inspectCall}
      useDisclosure={useDisclosure}
      loadImage={undefined}
      t={t}
      programCallsOpen={programCallsOpen}
    />
  )
}
