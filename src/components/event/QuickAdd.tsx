'use client'

import { useState, useRef, useEffect } from 'react'

interface QuickAddProps {
  onSubmit: (text: string) => Promise<unknown>
  placeholder?: string
}

export function QuickAdd({ onSubmit, placeholder = 'Quick add event (e.g., "Lunch with Alex tomorrow 12pm")' }: QuickAddProps) {
  const [text, setText] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isExpanded && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isExpanded])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim() || isSubmitting) return

    setIsSubmitting(true)
    try {
      await onSubmit(text.trim())
      setText('')
      setIsExpanded(false)
    } catch (error) {
      console.error('Error quick adding event:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setText('')
      setIsExpanded(false)
    }
  }

  if (!isExpanded) {
    return (
      <button
        onClick={() => setIsExpanded(true)}
        className="w-full px-3 py-2 text-sm text-left text-[var(--text-muted)] bg-[var(--bg-secondary)] border border-[var(--border)] rounded-sm hover:border-[var(--accent)] hover:text-[var(--text-secondary)] transition-colors"
      >
        + Quick add event...
      </button>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="relative">
      <input
        ref={inputRef}
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          if (!text.trim()) {
            setIsExpanded(false)
          }
        }}
        placeholder={placeholder}
        disabled={isSubmitting}
        className="w-full px-3 py-2 text-sm bg-[var(--bg-secondary)] border border-[var(--accent)] rounded-sm outline-none"
      />
      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
        {text.trim() && (
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-2 py-0.5 text-xs text-white bg-[var(--accent)] rounded-sm hover:bg-[var(--accent-dark)] disabled:opacity-50"
          >
            {isSubmitting ? '...' : 'Add'}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setText('')
            setIsExpanded(false)
          }}
          className="px-1 py-0.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          x
        </button>
      </div>
    </form>
  )
}
