'use client'

import { useState } from 'react'
import { Header, SettingsModal } from '@/components/ui'
import { Sidebar, SidebarToggle } from '@/components/sidebar'
import { Calendar } from '@/components/calendar'
import { CreateModal, QuickAdd } from '@/components/event'
import { useCalendarEvents } from '@/hooks/useCalendarEvents'
import { useEventOperations } from '@/hooks/useEventOperations'
import { useCalendarStore } from '@/store/calendar'

export default function Home() {
  const { isLoading, error } = useCalendarEvents()
  const { sidebarOpen, eventModal, closeModal } = useCalendarStore()
  const { createEvent, updateEvent, deleteEvent, quickAddEvent, moveEvent, createTask } = useEventOperations()

  const [showSettings, setShowSettings] = useState(false)

  const handleSaveEvent = async (formData: Parameters<typeof createEvent>[0]) => {
    if (eventModal.mode === 'edit' && eventModal.event) {
      await updateEvent(eventModal.event.id, formData)
    } else {
      await createEvent(formData)
    }
  }

  const handleDeleteEvent = async () => {
    if (eventModal.event) {
      await deleteEvent(eventModal.event.id)
    }
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Header onSettingsClick={() => setShowSettings(true)} />
      {isLoading && (
        <div className="bg-[var(--accent-light)] text-[var(--accent-dark)] text-sm px-4 py-2 text-center">
          Loading calendar events...
        </div>
      )}
      {error && (
        <div className="bg-[var(--accent)] text-white text-sm px-4 py-2 text-center">
          {error}
        </div>
      )}
      <div className="flex-1 flex overflow-hidden relative">
        {sidebarOpen ? <Sidebar /> : <SidebarToggle />}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Quick Add Bar */}
          <div className="px-4 py-2 border-b border-[var(--border)] bg-[var(--bg-primary)]">
            <QuickAdd onSubmit={quickAddEvent} />
          </div>
          {/* Calendar */}
          <Calendar onMoveEvent={moveEvent} />
        </div>
      </div>

      {/* Create/Edit Modal */}
      <CreateModal
        isOpen={eventModal.isOpen}
        onClose={closeModal}
        onSave={handleSaveEvent}
        onDelete={eventModal.mode === 'edit' ? handleDeleteEvent : undefined}
        onCreateTask={createTask}
        event={eventModal.event}
        initialDate={eventModal.initialDate || undefined}
        initialEndDate={eventModal.initialEndDate || undefined}
      />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
      />
    </div>
  )
}
