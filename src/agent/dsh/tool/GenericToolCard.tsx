"use client";
// Ported from @deepseek-ai/dsh-client-ui-tool 0.3.0-rc.2 (MIT, Copyright (c) 2026 DeepSeek)
import type { ReactNode } from 'react'
import {
  IconApiOutlineRegular, IconBrowseOutlineRegular, IconCodeOutlineRegular, IconEditOutlineRegular, IconSearchOutlineRegular,
  IconSparkleRegular,
} from '../primitives/icons'
import type { ToolCallOwnerProps, ToolTreeProps } from './slots'
import { formatResultImage, toolRowModel, type ToolRowVariant } from './tool-call-model'
import { localizeAutoReviewDenial } from './auto-review-denial'
import { ToolRow } from './ToolRow'

/** Variant leading icons (figma table); all glyphs render at 14 inside the 16px leading box. */
const VARIANT_ICONS: Record<ToolRowVariant, ReactNode> = {
  search: <IconSearchOutlineRegular size={14} />,
  read: <IconBrowseOutlineRegular size={14} />,
  bash: <IconApiOutlineRegular size={14} />,
  write: <IconEditOutlineRegular size={14} />,
  edit: <IconEditOutlineRegular size={14} />,
  code: <IconCodeOutlineRegular size={14} />,
  others: <IconSparkleRegular size={14} />,
}

/** Card props: the owner payload plus the render site's locale seat (plain prop). */
export type GenericToolCardProps = ToolCallOwnerProps & {
  t: ToolTreeProps['t']
}

/** @param props - current tool stage and locale. @returns its preparation or dispatched card. */
export function GenericToolCard({
  toolName, block, cwd, home, openFile, inspect, useDisclosure, t, body,
}: GenericToolCardProps) {
  const model = toolRowModel(toolName, block, cwd, home, image => formatResultImage(image, t))
  const autoReview = model.autoReviewDenial === null
    ? null
    : localizeAutoReviewDenial(model.autoReviewDenial, t)
  const state = model.state
  const singleFile = model.filePath !== undefined
  return (
    <ToolRow
      useDisclosure={useDisclosure}
      t={t}
      variant={model.variant}
      toolName={toolName}
      icon={VARIANT_ICONS[model.variant]}
      title={t(model.titleKey)}
      summary={model.summary}
      // Single-file tools never expose an args body — the path link is the only
      // args interaction. A card is not an args body: a read/write/edit row is
      // single-file AND carries a card, so the card expands under the path link.
      bodyRaw={singleFile || autoReview !== null ? null : model.bodyRaw}
      output={autoReview?.output ?? model.output}
      errorSummary={autoReview?.summary ?? model.errorSummary}
      body={body}
      state={state}
      filePath={model.filePath}
      onOpenFile={singleFile ? openFile : undefined}
      inspect={inspect}
    />
  )
}
