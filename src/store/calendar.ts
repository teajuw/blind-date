import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { KeyDate, Focus, CalendarEvent, ViewMode, Task, GoogleCalendar, LLMProvider, Roundup } from '@/types'

export type YearViewScale = 'fit-horizontal' | 'fit-vertical' | 'auto'

interface EventModalState {
  isOpen: boolean
  mode: 'create' | 'edit'
  event: CalendarEvent | null
  initialDate: Date | null
  initialEndDate: Date | null
}

interface LLMSettings {
  provider: LLMProvider
  apiKey: string
  model?: string
}

export type Theme = 'light' | 'dark' | 'system'

interface CalendarStore {
  // View state
  currentDate: Date
  viewMode: ViewMode
  sidebarOpen: boolean
  yearViewScale: YearViewScale
  theme: Theme

  // Modal state
  eventModal: EventModalState

  // Data
  events: CalendarEvent[]
  keyDates: KeyDate[]
  focuses: Focus[]
  activeFocusId: string | null
  tasks: Task[]

  // Multi-calendar
  calendars: GoogleCalendar[]
  selectedCalendarIds: string[]

  // LLM settings
  llmSettings: LLMSettings | null

  // Roundups
  latestRoundup: Roundup | null

  // View actions
  setCurrentDate: (date: Date) => void
  setViewMode: (mode: ViewMode) => void
  goToToday: () => void
  goToPrevious: () => void
  goToNext: () => void
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  setYearViewScale: (scale: YearViewScale) => void
  setTheme: (theme: Theme) => void

  // Modal actions
  openCreateModal: (initialDate?: Date, initialEndDate?: Date) => void
  openEditModal: (event: CalendarEvent) => void
  closeModal: () => void

  // Key dates actions
  addKeyDate: (keyDate: Omit<KeyDate, 'id' | 'createdAt'>) => void
  updateKeyDate: (id: string, updates: Partial<KeyDate>) => void
  deleteKeyDate: (id: string) => void

  // Focus actions
  addFocus: (focus: Omit<Focus, 'id' | 'createdAt'>) => void
  updateFocus: (id: string, updates: Partial<Focus>) => void
  deleteFocus: (id: string) => void
  setActiveFocus: (id: string | null) => void

  // Event actions (from Google Calendar)
  setEvents: (events: CalendarEvent[]) => void

  // Task actions
  setTasks: (tasks: Task[]) => void
  addTask: (task: Task) => void
  updateTaskLocal: (id: string, updates: Partial<Task>) => void
  removeTask: (id: string) => void

  // Calendar actions
  setCalendars: (calendars: GoogleCalendar[]) => void
  toggleCalendar: (calendarId: string) => void
  setSelectedCalendarIds: (ids: string[]) => void

  // LLM actions
  setLLMSettings: (settings: LLMSettings | null) => void

  // Roundup actions
  setLatestRoundup: (roundup: Roundup | null) => void
}

export const useCalendarStore = create<CalendarStore>()(
  persist(
    (set, get) => ({
      // Initial state
      currentDate: new Date(),
      viewMode: 'month',
      sidebarOpen: true,
      yearViewScale: 'auto',
      theme: 'system',
      eventModal: {
        isOpen: false,
        mode: 'create',
        event: null,
        initialDate: null,
        initialEndDate: null,
      },
      events: [],
      keyDates: [],
      focuses: [],
      activeFocusId: null,
      tasks: [],
      calendars: [],
      selectedCalendarIds: ['primary'],
      llmSettings: null,
      latestRoundup: null,

      // View actions
      setCurrentDate: (date) => set({ currentDate: date }),
      setViewMode: (mode) => set({ viewMode: mode }),
      goToToday: () => set({ currentDate: new Date() }),
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      setYearViewScale: (scale) => set({ yearViewScale: scale }),
      setTheme: (theme) => set({ theme }),

      goToPrevious: () => {
        const { currentDate, viewMode } = get()
        const newDate = new Date(currentDate)

        switch (viewMode) {
          case 'day':
            newDate.setDate(newDate.getDate() - 1)
            break
          case 'week':
            newDate.setDate(newDate.getDate() - 7)
            break
          case 'month':
            newDate.setMonth(newDate.getMonth() - 1)
            break
          case 'year':
            newDate.setFullYear(newDate.getFullYear() - 1)
            break
        }

        set({ currentDate: newDate })
      },

      goToNext: () => {
        const { currentDate, viewMode } = get()
        const newDate = new Date(currentDate)

        switch (viewMode) {
          case 'day':
            newDate.setDate(newDate.getDate() + 1)
            break
          case 'week':
            newDate.setDate(newDate.getDate() + 7)
            break
          case 'month':
            newDate.setMonth(newDate.getMonth() + 1)
            break
          case 'year':
            newDate.setFullYear(newDate.getFullYear() + 1)
            break
        }

        set({ currentDate: newDate })
      },

      // Modal actions
      openCreateModal: (initialDate, initialEndDate) => {
        set({
          eventModal: {
            isOpen: true,
            mode: 'create',
            event: null,
            initialDate: initialDate || null,
            initialEndDate: initialEndDate || null,
          },
        })
      },

      openEditModal: (event) => {
        set({
          eventModal: {
            isOpen: true,
            mode: 'edit',
            event,
            initialDate: null,
            initialEndDate: null,
          },
        })
      },

      closeModal: () => {
        set({
          eventModal: {
            isOpen: false,
            mode: 'create',
            event: null,
            initialDate: null,
            initialEndDate: null,
          },
        })
      },

      // Key dates actions
      addKeyDate: (keyDate) => {
        const newKeyDate: KeyDate = {
          ...keyDate,
          id: crypto.randomUUID(),
          createdAt: new Date(),
        }
        set((state) => ({ keyDates: [...state.keyDates, newKeyDate] }))
      },

      updateKeyDate: (id, updates) => {
        set((state) => ({
          keyDates: state.keyDates.map((kd) =>
            kd.id === id ? { ...kd, ...updates } : kd
          ),
        }))
      },

      deleteKeyDate: (id) => {
        set((state) => ({
          keyDates: state.keyDates.filter((kd) => kd.id !== id),
        }))
      },

      // Focus actions
      addFocus: (focus) => {
        const newFocus: Focus = {
          ...focus,
          id: crypto.randomUUID(),
          createdAt: new Date(),
        }
        set((state) => ({ focuses: [...state.focuses, newFocus] }))
      },

      updateFocus: (id, updates) => {
        set((state) => ({
          focuses: state.focuses.map((f) =>
            f.id === id ? { ...f, ...updates } : f
          ),
        }))
      },

      deleteFocus: (id) => {
        set((state) => ({
          focuses: state.focuses.filter((f) => f.id !== id),
          activeFocusId: state.activeFocusId === id ? null : state.activeFocusId,
        }))
      },

      setActiveFocus: (id) => {
        set((state) => ({
          activeFocusId: id,
          focuses: state.focuses.map((f) => ({
            ...f,
            isActive: f.id === id,
          })),
        }))
      },

      // Event actions
      setEvents: (events) => set({ events }),

      // Task actions
      setTasks: (tasks) => set({ tasks }),

      addTask: (task) => {
        set((state) => ({ tasks: [...state.tasks, task] }))
      },

      updateTaskLocal: (id, updates) => {
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, ...updates } : t
          ),
        }))
      },

      removeTask: (id) => {
        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== id),
        }))
      },

      // Calendar actions
      setCalendars: (calendars) => set({ calendars }),

      toggleCalendar: (calendarId) => {
        set((state) => {
          const isSelected = state.selectedCalendarIds.includes(calendarId)
          return {
            selectedCalendarIds: isSelected
              ? state.selectedCalendarIds.filter((id) => id !== calendarId)
              : [...state.selectedCalendarIds, calendarId],
          }
        })
      },

      setSelectedCalendarIds: (ids) => set({ selectedCalendarIds: ids }),

      // LLM actions
      setLLMSettings: (settings) => set({ llmSettings: settings }),

      // Roundup actions
      setLatestRoundup: (roundup) => set({ latestRoundup: roundup }),
    }),
    {
      name: 'blind-date-storage',
      partialize: (state) => ({
        keyDates: state.keyDates,
        focuses: state.focuses,
        activeFocusId: state.activeFocusId,
        viewMode: state.viewMode,
        sidebarOpen: state.sidebarOpen,
        yearViewScale: state.yearViewScale,
        selectedCalendarIds: state.selectedCalendarIds,
        llmSettings: state.llmSettings,
        theme: state.theme,
      }),
    }
  )
)
