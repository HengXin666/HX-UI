"use client";
// Ported from @deepseek-ai/dsh-client-ui-chat 0.3.0-rc.2 (MIT, Copyright (c) 2026 DeepSeek)
import { memo } from 'react'
import { IconChevronDownOutlineRegular } from '../primitives/icons'
import type { Translate } from '../locale'
import { formatRunDuration } from './message-chrome'
import a11yCss from './accessibility.styles'
import css from './TurnProcessNodeView.styles'

/** The closed Turn and its process disclosure state (DSH turn-process node and owner state) */
export interface TurnProcessNodeViewProps {
  node: {
    data: { turn: number; messageCount: number; toolCallCount: number; subagentCount: number }
    location: { kind: 'turn'; turn: { status: 'open' | 'closed'; start?: { time: number }; end?: { time: number; data: { reason: { kind: string } } } } }
  }
  turnProcess: { foldable: boolean; open: boolean; hasContent: boolean; setOpen: (open: boolean) => void }
  t: Translate
}

/** Live, stopped and failed Turns stay open (DSH turnProcessAlwaysOpen) */
function turnProcessAlwaysOpen(node: TurnProcessNodeViewProps['node']): boolean {
  const reason = node.location.turn.end?.data.reason.kind
  return node.location.turn.status === 'open' || reason === 'aborted' || reason === 'interrupted' || reason === 'error'
}

/** Settled Turn duration and process disclosure above its content. */
export const TurnProcessNodeView = memo(function TurnProcessNodeView({
  node, turnProcess, t,
}: TurnProcessNodeViewProps) {
  const open = !turnProcess.foldable || turnProcess.open
  const turn = node.location.turn
  if (turn?.status !== 'closed') return null
  const canCollapse = turnProcess.foldable && turnProcess.hasContent && !turnProcessAlwaysOpen(node)
  const reason = turn.end?.data.reason.kind
  const stopped = reason === 'aborted' || reason === 'interrupted'
  const elapsedMs = turn.start === undefined || turn.end === undefined ? undefined
    : Math.max(1000, turn.end.time - turn.start.time)
  const duration = elapsedMs === undefined || stopped || reason === 'error' ? undefined
    : formatRunDuration(elapsedMs, t)
  // Other end reasons retain elapsed time; only stops and failure replace it.
  const label = stopped ? t('message.stopped')
    : reason === 'error' ? t('message.turnProcess.failed')
      : duration === undefined ? t('message.turnProcess.worked')
        : t('message.turnProcess.took')
  const announcement = stopped ? t('message.stopped')
    : reason === 'error' ? t('message.turnProcess.failed')
      : t('message.turnProcess.worked')
  return (
    <>
      <span className={a11yCss.visuallyHidden} role="status" aria-live="polite" aria-atomic="true">{announcement}</span>
      <button
        type="button"
        className={css.root}
        data-open={open || undefined}
        data-turn-process={node.data.turn}
        data-turn-process-messages={node.data.messageCount}
        data-turn-process-tool-calls={node.data.toolCallCount}
        data-turn-process-subagents={node.data.subagentCount}
        disabled={!canCollapse}
        aria-expanded={turnProcess.hasContent ? open : undefined}
        onClick={(event) => {
          event.currentTarget.focus()
          turnProcess.setOpen(!open)
        }}
      >
        <span className={css.label}>
          {label}
          {duration?.map((part, index) => (
            <span key={index} className={part.numeric ? css.durationNumber : undefined}>{part.text}</span>
          ))}
        </span>
        {canCollapse && <IconChevronDownOutlineRegular className={css.chevron} />}
      </button>
    </>
  )
})
