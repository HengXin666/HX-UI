"use client";
// Ported from @deepseek-ai/dsh-client-ui-tool 0.3.0-rc.2 (MIT, Copyright (c) 2026 DeepSeek)
/** Keyed recorded-result rows sharing the compact detail body. */
import { useMemo } from 'react'
import {
  IconAgentPresetOutlineRegular, IconAgentsOutlineRegular, IconBranchOutlineRegular, IconChecklistOutlineRegular,
  IconClockOutlineRegular, IconCodeOutlineRegular, IconCordisPluginOutlineRegular, IconGoalOutlineRegular,
  IconSearchOutlineRegular, IconTerminalOutlineRegular,
} from '../primitives/icons'
import type { ToolCallViewProps } from './slots'
import { ToolRow } from './ToolRow'
import { detailsCardModel } from './details-card-model'
import { parsedToolCall } from './raw-tool-call'
import { toolRowModel } from './tool-call-model'

type DetailsRowProps = ToolCallViewProps

const LSP_TITLE_KEYS = {
  goToDefinition: 'tool.title.findDefinition',
  findReferences: 'tool.title.findReferences',
  goToImplementation: 'tool.title.findImplementation',
  hover: 'tool.title.hoverSymbol',
} as const

/** Agent delegation, discovery, and coordination share the dual-bot agents icon. */
const AGENT_TOOLS = new Set(['subagent', 'subagent_fork', 'list_subagent_models', 'spawn_teammate', 'list_agents', 'send_message', 'session_send_message', 'interrupt_agent', 'wait_agent'])

function detailIcon(toolName: string) {
  if (AGENT_TOOLS.has(toolName)) return <IconAgentsOutlineRegular size={14} />
  if (toolName.startsWith('schedule_')) return <IconClockOutlineRegular size={14} />
  if (toolName.endsWith('_goal')) return <IconGoalOutlineRegular size={14} />
  if (toolName.startsWith('cordis_')) return <IconCordisPluginOutlineRegular />
  if (toolName.startsWith('terminal_')) return <IconCodeOutlineRegular size={14} />
  if (toolName.startsWith('session_') || toolName === 'lsp') return <IconSearchOutlineRegular size={14} />
  if (toolName.startsWith('job_')) return <IconTerminalOutlineRegular size={14} />
  if (toolName.startsWith('team_task_')) return <IconChecklistOutlineRegular />
  if (toolName === 'workflow' || toolName === 'ralph') return <IconBranchOutlineRegular size={14} />
  return <IconAgentPresetOutlineRegular size={14} />
}

/** Read the streamed description directly; old complete calls may use their prompt instead. */
function subagentSummary(block: ToolCallViewProps['block']): string {
  const description = block.args.text('description')?.trimStart()
  if (description) return description.split(/\r?\n/u, 1)[0] ?? ''
  if (!('kind' in block) && block.phase === 'preparing') return ''
  return block.args.text('prompt')?.trimStart().split(/\r?\n/u, 1)[0] ?? ''
}

/**
 * Present recorded entities, receipts, and report fields in the existing expandable row.
 * @param props - Tool call, row actions, and locale supplied by the keyed slot.
 * @returns A Tool row with structured details or generic input/output.
 */
export function DetailsRow({ toolName, block, cwd, home, openFile, inspect, useDisclosure, t, body }: DetailsRowProps) {
  const model = toolRowModel(toolName, block, cwd, home)
  const taskSummary = toolName === 'subagent' || toolName === 'subagent_fork' ? subagentSummary(block) : undefined
  const details = useMemo(() => {
    const result = detailsCardModel(block, t)
    return result !== null && taskSummary !== undefined
      ? { ...result, summary: taskSummary, expandedSummary: taskSummary }
      : result
  }, [block, t, taskSummary])
  const operation = toolName === 'lsp' ? parsedToolCall(block)?.args.operation : undefined
  const titleKey = typeof operation === 'string' && Object.hasOwn(LSP_TITLE_KEYS, operation)
    ? LSP_TITLE_KEYS[operation as keyof typeof LSP_TITLE_KEYS]
    : toolName === 'cordis_inspect'
      ? parsedToolCall(block)?.args.query === undefined ? 'tool.title.inspectProviders' : 'tool.title.queryRuntime'
      : model.titleKey
  const isWait = toolName === 'wait_agent'
  return (
    <ToolRow
      useDisclosure={useDisclosure}
      t={t}
      variant={model.variant}
      toolName={toolName}
      icon={detailIcon(toolName)}
      title={isWait ? details?.summary ?? t(titleKey) : t(titleKey)}
      summary={isWait ? '' : taskSummary ?? details?.summary ?? details?.items[0]?.title ?? details?.empty ?? model.summary}
      body={body}
      bodyRaw={model.bodyRaw}
      output={model.output}
      errorSummary={model.errorSummary}
      state={model.state}
      inspect={inspect}
      onOpenFile={openFile}
    />
  )
}

/** Tool names whose rows are recorded-result details. */
export const DETAILS_TOOLS: ReadonlySet<string> = new Set([
  'create_goal',
  'get_goal',
  'update_goal',
  'schedule_create',
  'schedule_list',
  'schedule_view',
  'schedule_edit',
  'schedule_delete',
  'schedule_update',
  'cordis_inspect',
  'cordis_inspect_list',
  'cordis_inspect_query',
  'cordis_inspect_self',
  'workflow',
  'ralph',
  'session_event_read',
  'session_event_search',
  'session_event_trace',
  'session_search',
  'session_trace',
  'list_subagent_models',
  'subagent',
  'subagent_fork',
  'list_agents',
  'send_message',
  'session_send_message',
  'interrupt_agent',
  'job_list',
  'job_output',
  'job_kill',
  'terminal_open',
  'terminal_read',
  'terminal_list',
  'terminal_signal',
  'terminal_close',
  'lsp',
  'spawn_teammate',
  'team_task_create',
  'team_task_get',
  'team_task_update',
  'team_task_list',
  'wait_agent',
])
