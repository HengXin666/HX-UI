"use client";
// Ported from @deepseek-ai/dsh-client-ui-tool 0.3.0-rc.2 (MIT, Copyright (c) 2026 DeepSeek)
import { IconCodeOutlineRegular } from '../primitives/icons'
import type { ToolCallViewProps } from './slots'
import { formatResultImage, toolRowModel } from './tool-call-model'
import { ToolRow } from './ToolRow'

type SourceCodeRowProps = ToolCallViewProps

/** Shows a program call's source code and output; the program call's header row shows its description. */
export function SourceCodeRow({ toolName, block, inspect, useDisclosure, t }: SourceCodeRowProps) {
  const model = toolRowModel(toolName, block, undefined, undefined, image => formatResultImage(image, t))
  return (
    <ToolRow
      useDisclosure={useDisclosure}
      t={t}
      variant={model.variant}
      toolName={toolName}
      icon={<IconCodeOutlineRegular size={14} />}
      title={t(model.titleKey)}
      summary=""
      bodyRaw={model.bodyRaw}
      output={model.output}
      errorSummary={model.errorSummary}
      state={model.state}
      inspect={inspect}
    />
  )
}

