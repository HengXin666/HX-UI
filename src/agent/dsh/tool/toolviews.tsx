"use client";
// Keyed toolview dispatch in place of DSH's `tool.call.toolview` slot registrations (source-code-row.tsx, details-row.tsx)
import type { ReactNode } from 'react'
import type { Translate } from '../locale'
import { DETAILS_TOOLS, DetailsRow } from './details-row'
import type { ToolCallOwnerProps } from './slots'
import { SourceCodeRow } from './source-code-row'

/**
 * Render the view registered for the owner's tool name, or the generic row.
 * @param owner - the call and its row callbacks.
 * @param t - conversation locale.
 * @param fallback - the generic row.
 * @returns the call's row.
 */
export function renderToolview(owner: ToolCallOwnerProps, t: Translate, fallback: (owner: ToolCallOwnerProps) => ReactNode): ReactNode {
  if (owner.toolName === 'run_code' || owner.toolName === 'cua_run_code') return <SourceCodeRow {...owner} t={t} />
  if (DETAILS_TOOLS.has(owner.toolName)) return <DetailsRow {...owner} t={t} />
  return fallback(owner)
}
