'use client'

import { getYearProgress } from '@/lib/date-utils'
import { useCalendarStore } from '@/store/calendar'
import { FocusSection } from './FocusSection'
import { KeyDatesSection } from './KeyDatesSection'
import { TasksSection } from './TasksSection'
import { CalendarsSection } from './CalendarsSection'

export function Sidebar() {
  const { toggleSidebar } = useCalendarStore()
  const yearProgress = getYearProgress()
  const currentYear = new Date().getFullYear()

  return (
    <aside className="w-80 border-r border-[var(--border)] bg-[var(--bg-secondary)] flex flex-col h-full overflow-hidden relative">
      {/* Collapse toggle */}
      <button
        onClick={toggleSidebar}
        className="absolute right-0 top-4 translate-x-full bg-[var(--bg-secondary)] border border-l-0 border-[var(--border)] rounded-r-sm px-1 py-2 hover:bg-[var(--bg-tertiary)] transition-colors"
        aria-label="Hide sidebar"
        title="Hide sidebar"
      >
        <span className="text-[var(--text-muted)] text-sm">←</span>
      </button>

      {/* Year Progress */}
      <div className="p-4 border-b border-[var(--border)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-[var(--text-secondary)]">
            {currentYear} Progress
          </span>
          <span className="text-sm font-mono text-[var(--accent)]">
            {yearProgress}%
          </span>
        </div>
        <div className="h-2 bg-[var(--bg-tertiary)] rounded-sm overflow-hidden">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-500"
            style={{ width: `${yearProgress}%` }}
          />
        </div>
        <p className="text-xs text-[var(--text-muted)] mt-1">
          {365 - Math.floor((yearProgress / 100) * 365)} days remaining
        </p>
      </div>

      {/* Focus Section */}
      <FocusSection />

      {/* Key Dates Section */}
      <KeyDatesSection />

      {/* Tasks Section */}
      <TasksSection />

      {/* Calendars Section */}
      <CalendarsSection />
    </aside>
  )
}

// Collapsed sidebar toggle (shown when sidebar is hidden)
export function SidebarToggle() {
  const { toggleSidebar } = useCalendarStore()

  return (
    <button
      onClick={toggleSidebar}
      className="absolute left-0 top-4 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-r-sm px-1 py-2 hover:bg-[var(--bg-tertiary)] transition-colors z-10"
      aria-label="Show sidebar"
      title="Show sidebar"
    >
      <span className="text-[var(--text-muted)] text-sm">→</span>
    </button>
  )
}
