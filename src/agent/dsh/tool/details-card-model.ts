// Ported from @deepseek-ai/dsh-client-ui-tool 0.3.0-rc.2 (MIT, Copyright (c) 2026 DeepSeek); models/details-card-model.ts and control-details-model.ts, the collapsed summary of the recorded team task results
import type { Translate } from '../locale'
import type { ToolCallBlock } from '../types'
import { parsedToolCall, singleResultText } from './raw-tool-call'

/** Collapsed facts of a recorded result (DSH ToolDetailsModel, without its expanded fields) */
export interface ToolDetailsSummary {
  summary?: string | undefined
  expandedSummary?: string | undefined
  items: readonly { title?: string | undefined }[]
  empty: string
}

function detailRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Derive the collapsed details of a successful recorded result.
 * @param block - Tool call block.
 * @param t - conversation locale.
 * @returns the details summary, or null for a call without a recognized result.
 */
export function detailsCardModel(block: ToolCallBlock, t: Translate): ToolDetailsSummary | null {
  if (!('kind' in block) || block.isError) return null
  const call = parsedToolCall(block)
  const text = singleResultText(block)
  if (call === null || text === undefined) return null
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return null
  }
  switch (call.name) {
    case 'team_task_create':
    case 'team_task_get':
    case 'team_task_update':
      if (!detailRecord(json) || typeof json.subject !== 'string') return null
      return { items: [], summary: json.subject, empty: t('detail.empty') }
    case 'team_task_list':
      if (!detailRecord(json) || !Array.isArray(json.tasks)) return null
      return { items: [], summary: t('detail.tasks.count', { count: json.tasks.length }), empty: t('detail.empty') }
    default:
      return null
  }
}
