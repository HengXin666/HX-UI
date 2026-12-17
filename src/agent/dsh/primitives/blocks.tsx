"use client";
// Ported from @deepseek-ai/dsh-client-ui-primitives 0.3.0-rc.2 (MIT, Copyright (c) 2026 DeepSeek); InspectButton.tsx, and CodeBlock drawn by HX-UI's DSH code card
import clsx from 'clsx'
import { DshCodeCard } from '../../code/dsh-code-card'
import { IconInspectOutlineRegular } from './icons'
import css from './InspectButton.styles'

/** Props of {@link InspectButton}. */
export interface InspectButtonProps {
  /** Localized action label. */
  label: string
  /** Open the owning row's inspector record. */
  onClick: () => void
  /** Placement class from the owning row. */
  className?: string | undefined
}

/**
 * Render the in-flow pill that opens a process row's inspector record. It
 * stays hidden until a `[data-inspect-scope]` ancestor is hovered or
 * the button has keyboard focus; touch-only devices always show it.
 * @param props - Label, action and placement class.
 * @returns the inspect button.
 */
export function InspectButton({ label, onClick, className }: InspectButtonProps) {
  return (
    <button type="button" className={clsx(css.button, className)} onClick={onClick}>
      <IconInspectOutlineRegular />
      {label}
    </button>
  )
}

/** A program's source in the code card (DSH CodeBlock) */
export function CodeBlock({ code, lang, className }: { code: string; lang: string; className?: string | undefined }) {
  return <DshCodeCard code={code} language={lang} className={className} />
}
