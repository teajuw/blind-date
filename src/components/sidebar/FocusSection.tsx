'use client'

import { useState } from 'react'
import { useCalendarStore } from '@/store/calendar'
import { COLORS } from '@/types'

export function FocusSection() {
  const { focuses, activeFocusId, addFocus, setActiveFocus, deleteFocus } =
    useCalendarStore()
  const [isAdding, setIsAdding] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newColor, setNewColor] = useState<string>(COLORS[0].value)

  const activeFocus = focuses.find((f) => f.id === activeFocusId)
  const inactiveFocuses = focuses.filter((f) => f.id !== activeFocusId)

  const handleAdd = () => {
    if (!newTitle.trim()) return
    addFocus({
      userId: 'local',
      title: newTitle.trim(),
      color: newColor,
      isActive: focuses.length === 0,
    })
    setNewTitle('')
    setIsAdding(false)
    if (focuses.length === 0) {
      // Auto-activate first focus
      setTimeout(() => {
        const store = useCalendarStore.getState()
        if (store.focuses.length > 0) {
          store.setActiveFocus(store.focuses[0].id)
        }
      }, 0)
    }
  }

  return (
    <div className="p-4 border-b border-[var(--border)] flex-shrink-0">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-[var(--text-primary)] uppercase tracking-wide">
          Focus
        </h2>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="text-[var(--text-muted)] hover:text-[var(--accent)] text-lg leading-none"
        >
          {isAdding ? '×' : '+'}
        </button>
      </div>

      {/* Add new focus form */}
      {isAdding && (
        <div className="mb-3 p-3 bg-[var(--bg-primary)] rounded-sm border border-[var(--border)]">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Focus title..."
            className="w-full px-2 py-1.5 text-sm bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm mb-2"
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            autoFocus
          />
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
            Add Focus
          </button>
        </div>
      )}

      {/* Active focus */}
      {activeFocus ? (
        <div
          className="p-3 rounded-sm mb-2 focus-active"
          style={{ borderLeftColor: activeFocus.color }}
        >
          <div className="flex items-center justify-between">
            <span className="font-medium text-[var(--text-primary)]">
              {activeFocus.title}
            </span>
            <button
              onClick={() => deleteFocus(activeFocus.id)}
              className="text-[var(--text-muted)] hover:text-[var(--accent)] text-sm"
            >
              ×
            </button>
          </div>
          <span className="text-xs text-[var(--accent)] uppercase tracking-wide">
            Active Focus
          </span>
        </div>
      ) : (
        <p className="text-sm text-[var(--text-muted)] italic">
          No active focus. Add one above.
        </p>
      )}

      {/* Inactive focuses */}
      {inactiveFocuses.length > 0 && (
        <div className="space-y-1 mt-2">
          {inactiveFocuses.map((focus) => (
            <div
              key={focus.id}
              onClick={() => setActiveFocus(focus.id)}
              className="p-2 rounded-sm focus-inactive cursor-pointer hover:opacity-80 transition-opacity flex items-center justify-between"
              style={{ borderLeft: `3px solid ${focus.color}` }}
            >
              <span className="text-sm">{focus.title}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  deleteFocus(focus.id)
                }}
                className="text-[var(--text-muted)] hover:text-[var(--accent)] text-sm"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
