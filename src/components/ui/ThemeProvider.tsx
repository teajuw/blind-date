'use client'

import { useEffect } from 'react'
import { useCalendarStore, type Theme } from '@/store/calendar'

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { theme } = useCalendarStore()

  useEffect(() => {
    const root = document.documentElement

    if (theme === 'system') {
      // Remove explicit theme, let CSS media query handle it
      root.removeAttribute('data-theme')
    } else {
      // Explicitly set light or dark
      root.setAttribute('data-theme', theme)
    }
  }, [theme])

  return <>{children}</>
}

export function ThemeToggle() {
  const { theme, setTheme } = useCalendarStore()

  const cycleTheme = () => {
    const themes: Theme[] = ['light', 'dark', 'system']
    const currentIndex = themes.indexOf(theme)
    const nextIndex = (currentIndex + 1) % themes.length
    setTheme(themes[nextIndex])
  }

  const getIcon = () => {
    switch (theme) {
      case 'light':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        )
      case 'dark':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
        )
      case 'system':
        return (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        )
    }
  }

  const getLabel = () => {
    switch (theme) {
      case 'light': return 'Light'
      case 'dark': return 'Dark'
      case 'system': return 'Auto'
    }
  }

  return (
    <button
      onClick={cycleTheme}
      className="flex items-center gap-1.5 px-2 py-1 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] rounded transition-colors"
      title={`Theme: ${getLabel()} (click to change)`}
    >
      {getIcon()}
      <span className="text-xs">{getLabel()}</span>
    </button>
  )
}
