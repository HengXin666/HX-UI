// Ported from @deepseek-ai/dsh-client-ui-tool 0.3.0-rc.2 (MIT, Copyright (c) 2026 DeepSeek); contract/slots.ts, the owner props with plain callbacks in place of slots
import type { ReactNode } from 'react'
import type { Translate } from '../locale'
import type { OpenFileOptions, RunningToolCall, ToolCallBlock, ToolResultNode, UseDisclosure } from '../types'

/** Standard owner currency supplied to every atomic Tool view. */
export interface ToolCallCommonProps {
  /** Stable Hook; each invocation owns its open state. */
  useDisclosure: UseDisclosure
  /** Call identity, stable across all stages. */
  callId: string
  /** Wire Tool name and keyed dispatch value. */
  toolName: string
  /** Session workspace root for relative summaries. */
  cwd?: string | undefined
  /** Host account home; POSIX home-rooted summaries display as `~`. */
  home?: string | undefined
  /** Open an argument path at its optional requested line. */
  openFile: (path: string, options?: OpenFileOptions) => void
  /** Durable image loader; HX passes none. */
  loadImage: undefined
  /** Inspect this call in the trajectory view when available. */
  inspect?: (() => void) | undefined
  /** The host's expanded body for this call, drawn in place of DSH's result cards; null keeps DSH's input and output card. */
  body: ReactNode
}

/** Stage-specific tool data; only start/result expose the dispatched call material. */
export type ToolCallPhaseProps =
  | { readonly phase: 'preparing'; readonly block: RunningToolCall }
  | { readonly phase: 'start'; readonly block: RunningToolCall }
  | { readonly phase: 'result'; readonly block: ToolResultNode }

/** Common owner callbacks and the data admitted at the current tool stage. */
export type ToolCallOwnerProps = ToolCallCommonProps & ToolCallPhaseProps

/** One atomic view's props: the owner plus the render site's locale seat. */
export type ToolCallViewProps = ToolCallOwnerProps & { t: Translate }

/** Keyed toolview dispatch: the view registered for the owner's tool name, or the fallback. */
export type RenderToolview = (owner: ToolCallOwnerProps, t: Translate, fallback: (owner: ToolCallOwnerProps) => ReactNode) => ReactNode

/** Whole-Tool owner props of the tree. */
export interface ToolTreeProps {
  node: { data: { root: ToolCallBlock } }
  cwd?: string | undefined
  openFile: (path: string, options?: OpenFileOptions) => void
  inspectCall?: ((callId: string) => void) | undefined
  loadImage: undefined
  useDisclosure: UseDisclosure
  t: Translate
  /** DSH Verbose work details: program calls show open without a toggle. */
  programCallsOpen: boolean
  /** The host's expanded body of one call. */
  renderBody: (block: ToolCallBlock) => ReactNode
  renderSlot: RenderToolview
}
