"use client";
// Ported from @deepseek-ai/dsh-client-ui-chat 0.3.0-rc.2 (MIT, Copyright (c) 2026 DeepSeek)
/** Independent disclosure state of one Chat row. */
import { useCallback, useState } from 'react'
import type { UseDisclosure } from '../types'

/**
 * Own one initially collapsed disclosure without an external subscription.
 * @param version - reset generation; unchanged generations retain local open state.
 * @returns the open state, an explicit setter, and a toggle action.
 */
export function useDisclosure(version = 0): ReturnType<UseDisclosure> {
  const [expandedVersion, setExpandedVersion] = useState<number | null>(null)
  const expanded = expandedVersion === version
  const setExpanded = useCallback((open: boolean) => {
    setExpandedVersion(open ? version : null)
  }, [version])
  const toggle = useCallback(() => {
    setExpandedVersion(previous => previous === version ? null : version)
  }, [version])
  return { expanded, setExpanded, toggle }
}

/**
 * A disclosure hook whose rows start open; HX hosts pass it where their display settings open a row by default.
 * @param initial - whether rows start open.
 * @returns a Hook with independent open state for each invocation.
 */
export function disclosureFrom(initial: boolean): UseDisclosure {
  return function useInitialDisclosure() {
    const [expanded, setExpanded] = useState(initial)
    const toggle = useCallback(() => { setExpanded(value => !value) }, [])
    return { expanded, setExpanded, toggle }
  }
}
