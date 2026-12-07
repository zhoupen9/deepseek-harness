/** General Settings row for performance and usage detail. */

import { useCallback } from 'react'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import type { PerformanceUsageMode } from '../../chat-settings.ts'
import type { PerformanceUsageInjected } from '../contract/slots.ts'
import type { ChatKey } from '../locale.ts'
import { PreferenceRow } from './PreferenceRow.tsx'

/** Registration-side performance and usage preference face. */
export interface PerformanceUsageRowInjected extends PerformanceUsageInjected {
  /** Change the performance and usage detail. */
  setPerformanceUsage: (mode: PerformanceUsageMode) => void
}

/** Full Settings-row props. */
export type PerformanceUsageRowProps =
  PropsRuntime<'settings.general.group.display.item'>
  & PropsLocale<'chat'>
  & InjectFace<PerformanceUsageRowInjected>

const OPTIONS = [
  { id: 'compact', label: 'settings.performance.compact' },
  { id: 'detailed', label: 'settings.performance.detailed' },
] as const satisfies readonly { id: PerformanceUsageMode; label: ChatKey }[]

/** Menu-order label of one mode; the closed union keeps the selection total. */
function labelOf(mode: PerformanceUsageMode): ChatKey {
  switch (mode) {
    case 'compact': return 'settings.performance.compact'
    case 'detailed': return 'settings.performance.detailed'
  }
}

/**
 * Render the performance and usage detail selector.
 * @param props - composed Settings slot props.
 * @returns the preference row.
 */
export function PerformanceUsageRow({ usePerformanceUsage, setPerformanceUsage, t }: PerformanceUsageRowProps) {
  const mode = usePerformanceUsage(value => value)
  const selectMode = useCallback((value: string): void => { setPerformanceUsage(value as PerformanceUsageMode) },
    [setPerformanceUsage])
  return (
    <PreferenceRow
      title={t('settings.performance.title')}
      description={t('settings.performance.description')}
      value={mode}
      selectedLabel={t(labelOf(mode))}
      options={OPTIONS.map(option => ({ id: option.id, label: t(option.label) }))}
      onSelect={selectMode}
    />
  )
}
