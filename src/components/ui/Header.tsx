'use client'

import { useSession, signIn, signOut } from 'next-auth/react'
import { useCalendarStore, type YearViewScale } from '@/store/calendar'
import { formatMonthYear } from '@/lib/date-utils'
import type { ViewMode } from '@/types'

const VIEW_OPTIONS: { value: ViewMode; label: string }[] = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'day', label: 'Day' },
  { value: 'year', label: 'Year' },
]

const SCALE_OPTIONS: { value: YearViewScale; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'fit-horizontal', label: 'Fit Width' },
  { value: 'fit-vertical', label: 'Fit Height' },
]

interface HeaderProps {
  onSettingsClick?: () => void
}

export function Header({ onSettingsClick }: HeaderProps) {
  const { data: session, status } = useSession()
  const {
    currentDate,
    viewMode,
    yearViewScale,
    setViewMode,
    goToToday,
    goToPrevious,
    goToNext,
    setYearViewScale,
  } = useCalendarStore()

  return (
    <header className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)] bg-[var(--bg-secondary)]">
      {/* Logo and Title */}
      <div className="flex items-center gap-4">
        <h1 className="text-xl font-semibold tracking-tight">
          <span className="text-[var(--accent)]">Blind</span>
          <span className="text-[var(--text-primary)]">Date</span>
        </h1>
      </div>

      {/* Navigation */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={goToPrevious}
            className="btn px-3 py-1.5 text-sm"
            aria-label="Previous"
          >
            ←
          </button>
          <button
            onClick={goToToday}
            className="btn px-3 py-1.5 text-sm"
          >
            Today
          </button>
          <button
            onClick={goToNext}
            className="btn px-3 py-1.5 text-sm"
            aria-label="Next"
          >
            →
          </button>
        </div>

        <span className="text-lg font-medium min-w-[180px] text-center font-mono">
          {viewMode === 'year'
            ? currentDate.getFullYear()
            : formatMonthYear(currentDate)}
        </span>
      </div>

      {/* View Toggle + Scale + Auth + Sidebar Toggle */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1 p-1 bg-[var(--bg-tertiary)] rounded-sm">
          {VIEW_OPTIONS.map((option) => (
            <button
              key={option.value}
              onClick={() => setViewMode(option.value)}
              className={`px-3 py-1.5 text-sm font-medium transition-colors rounded-sm ${
                viewMode === option.value
                  ? 'bg-[var(--bg-primary)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        {/* Scale options for year view */}
        {viewMode === 'year' && (
          <select
            value={yearViewScale}
            onChange={(e) => setYearViewScale(e.target.value as YearViewScale)}
            className="btn px-2 py-1.5 text-xs"
          >
            {SCALE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        )}

        {/* Settings */}
        {onSettingsClick && (
          <button
            onClick={onSettingsClick}
            className="btn px-2 py-1.5 text-sm"
            title="Settings"
          >
            <span className="text-lg">*</span>
          </button>
        )}

        {/* Auth Status */}
        {status === 'loading' ? (
          <div className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] animate-pulse" />
        ) : session ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-muted)]">
              {session.user?.email?.split('@')[0]}
            </span>
            <button
              onClick={() => signOut()}
              className="btn px-3 py-1.5 text-xs"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <button
            onClick={() => signIn('google')}
            className="btn btn-primary px-3 py-1.5 text-sm"
          >
            Connect Google
          </button>
        )}

      </div>
    </header>
  )
}
