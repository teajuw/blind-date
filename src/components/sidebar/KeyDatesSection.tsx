'use client'

import { useState } from 'react'
import { useCalendarStore } from '@/store/calendar'
import { getDaysUntilOrSince, format } from '@/lib/date-utils'
import { COLORS, KEY_DATE_TEMPLATES } from '@/types'
import type { KeyDate } from '@/types'

export function KeyDatesSection() {
  const { keyDates, addKeyDate, deleteKeyDate } = useCalendarStore()
  const [isAdding, setIsAdding] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDate, setNewDate] = useState('')
  const [newType, setNewType] = useState<'countdown' | 'countup'>('countdown')
  const [newColor, setNewColor] = useState<string>(COLORS[0].value)

  // Sort key dates: countdowns by days remaining, countups by days since
  const sortedDates = [...keyDates].sort((a, b) => {
    const aInfo = getDaysUntilOrSince(new Date(a.date))
    const bInfo = getDaysUntilOrSince(new Date(b.date))

    // Countdowns first, sorted by days remaining (ascending)
    if (a.type === 'countdown' && b.type === 'countdown') {
      return aInfo.days - bInfo.days
    }
    if (a.type === 'countdown') return -1
    if (b.type === 'countdown') return 1

    // Countups sorted by days since (descending)
    return bInfo.days - aInfo.days
  })

  const handleAdd = () => {
    if (!newTitle.trim() || !newDate) return
    addKeyDate({
      userId: 'local',
      title: newTitle.trim(),
      date: new Date(newDate),
      type: newType,
      color: newColor,
      isActive: false,
    })
    setNewTitle('')
    setNewDate('')
    setIsAdding(false)
  }

  const handleTemplateSelect = (template: (typeof KEY_DATE_TEMPLATES)[number]) => {
    setNewTitle(template.name)
    setNewType(template.type)
  }

  return (
    <div className="p-4 flex-1 overflow-y-auto">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)] uppercase tracking-wide">
          Key Dates
        </h2>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="text-[var(--text-muted)] hover:text-[var(--accent)] text-lg leading-none"
        >
          {isAdding ? '×' : '+'}
        </button>
      </div>

      {/* Add new key date form */}
      {isAdding && (
        <div className="mb-3 p-3 bg-[var(--bg-primary)] rounded-sm border border-[var(--border)]">
          {/* Templates */}
          <div className="flex flex-wrap gap-1 mb-2">
            {KEY_DATE_TEMPLATES.map((template) => (
              <button
                key={template.name}
                onClick={() => handleTemplateSelect(template)}
                className="text-xs px-2 py-1 bg-[var(--bg-secondary)] hover:bg-[var(--bg-tertiary)] rounded-sm"
              >
                {template.icon} {template.name}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Event title..."
            className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm mb-2"
          />

          <input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm mb-2 font-mono"
          />

          <div className="flex items-center gap-2 mb-2">
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as 'countdown' | 'countup')}
              className="flex-1 px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm"
            >
              <option value="countdown">Countdown (days until)</option>
              <option value="countup">Count-up (days since)</option>
            </select>
          </div>

          <div className="flex items-center gap-2 mb-2">
            {COLORS.map((color) => (
              <button
                key={color.value}
                onClick={() => setNewColor(color.value)}
                className={`w-5 h-5 rounded-sm ${
                  newColor === color.value ? 'ring-2 ring-offset-1 ring-[var(--text-primary)]' : ''
                }`}
                style={{ backgroundColor: color.value }}
              />
            ))}
          </div>

          <button onClick={handleAdd} className="btn btn-primary text-sm w-full">
            Add Key Date
          </button>
        </div>
      )}

      {/* Key dates list */}
      {sortedDates.length > 0 ? (
        <div className="space-y-2">
          {sortedDates.map((keyDate) => (
            <KeyDateCard key={keyDate.id} keyDate={keyDate} onDelete={deleteKeyDate} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-[var(--text-muted)] italic">
          No key dates yet. Add birthdays, deadlines, or milestones.
        </p>
      )}
    </div>
  )
}

function KeyDateCard({
  keyDate,
  onDelete,
}: {
  keyDate: KeyDate
  onDelete: (id: string) => void
}) {
  const { days, isPast } = getDaysUntilOrSince(new Date(keyDate.date))
  const isCountdown = keyDate.type === 'countdown'

  return (
    <div
      className="p-3 rounded-sm bg-[var(--bg-primary)] border border-[var(--border)]"
      style={{ borderLeftColor: keyDate.color, borderLeftWidth: '3px' }}
    >
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-medium text-sm text-[var(--text-primary)]">
            {keyDate.title}
          </h3>
          <p className="text-xs text-[var(--text-muted)] font-mono">
            {format(new Date(keyDate.date), 'MMM d, yyyy')}
          </p>
        </div>
        <button
          onClick={() => onDelete(keyDate.id)}
          className="text-[var(--text-muted)] hover:text-[var(--accent)] text-sm"
        >
          ×
        </button>
      </div>
      <div className="mt-2">
        <span
          className="text-lg font-mono font-bold"
          style={{ color: keyDate.color }}
        >
          {days}
        </span>
        <span className="text-xs text-[var(--text-secondary)] ml-1">
          {isCountdown
            ? isPast
              ? 'days ago'
              : 'days left'
            : 'days since'}
        </span>
      </div>
    </div>
  )
}
