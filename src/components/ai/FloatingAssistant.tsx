'use client'

import { useState, useRef, useEffect } from 'react'
import { useCalendarStore } from '@/store/calendar'
import type { CalendarEvent, EventFormData } from '@/types'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  eventData?: EventFormData
}

interface FloatingAssistantProps {
  onCreateEvent: (data: EventFormData) => Promise<unknown>
  events: CalendarEvent[]
}

const QUICK_SUGGESTIONS = [
  { label: "Today's schedule", query: "What's on my calendar today?" },
  { label: 'Weekly roundup', query: 'Give me a roundup of this week' },
  { label: 'Monthly overview', query: 'Give me a monthly summary' },
]

export function FloatingAssistant({ onCreateEvent, events }: FloatingAssistantProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: "Hi! I'm your calendar assistant. I can:\n\n- Create events from text\n- Give you daily/weekly/monthly roundups\n- Answer questions about your schedule\n\nTry the quick actions below!",
      timestamp: new Date(),
    },
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const { llmSettings } = useCalendarStore()

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const processMessage = async (messageText: string) => {
    if (!messageText.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText.trim(),
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      if (!llmSettings?.apiKey) {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            role: 'assistant',
            content: "I need an LLM API key to help you.\n\n1. Click the gear icon (Settings) in the header\n2. Select 'Groq' as provider\n3. Paste your API key\n\nGroq is completely free!",
            timestamp: new Date(),
          },
        ])
        setIsLoading(false)
        return
      }

      const lowerInput = messageText.toLowerCase()

      // Check if asking for schedule/roundup
      if (
        lowerInput.includes('schedule') ||
        lowerInput.includes('summary') ||
        lowerInput.includes('roundup') ||
        lowerInput.includes('what do i have') ||
        lowerInput.includes("what's on") ||
        lowerInput.includes('whats on') ||
        lowerInput.includes('busy') ||
        lowerInput.includes('free') ||
        lowerInput.includes('today') ||
        lowerInput.includes('tomorrow') ||
        lowerInput.includes('this week')
      ) {
        // Determine type based on message
        let roundupType: 'daily' | 'weekly' | 'monthly' = 'daily'
        if (lowerInput.includes('week')) roundupType = 'weekly'
        if (lowerInput.includes('month')) roundupType = 'monthly'

        const response = await fetch('/api/llm/roundup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: roundupType,
            llmConfig: llmSettings,
          }),
        })

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}))
          throw new Error(errorData.error || 'Failed to get schedule summary')
        }

        const { roundup } = await response.json()

        let content = roundup.content.summary
        if (roundup.content.eventCount !== undefined) {
          content += `\n\nEvents: ${roundup.content.eventCount}`
        }
        if (roundup.content.busyHours) {
          content += ` | Busy hours: ~${roundup.content.busyHours}`
        }
        if (roundup.content.focusSuggestion) {
          content += `\n\nTip: ${roundup.content.focusSuggestion}`
        }
        if (roundup.content.warnings?.length) {
          content += `\n\nHeads up: ${roundup.content.warnings.join(', ')}`
        }

        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            role: 'assistant',
            content,
            timestamp: new Date(),
          },
        ])
      } else {
        // Try to extract an event
        const response = await fetch('/api/llm/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: messageText,
            llmConfig: llmSettings,
          }),
        })

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}))
          throw new Error(errorData.error || 'Failed to process request')
        }

        const { eventData, confidence } = await response.json()

        if (eventData && confidence > 0.3 && eventData.title) {
          const formData: EventFormData = {
            title: eventData.title,
            description: eventData.description || '',
            location: eventData.location || '',
            start: new Date(eventData.startDate),
            end: eventData.endDate
              ? new Date(eventData.endDate)
              : new Date(new Date(eventData.startDate).getTime() + 60 * 60 * 1000),
            allDay: eventData.allDay || false,
            colorId: '',
            recurrence: null,
            addMeet: false,
            reminders: { useDefault: true },
            attendees: eventData.attendees || [],
            visibility: 'default',
          }

          setMessages((prev) => [
            ...prev,
            {
              id: Date.now().toString(),
              role: 'assistant',
              content: `Got it! I found an event:\n\n**${formData.title}**\n${formData.start.toLocaleString()}${formData.location ? `\nLocation: ${formData.location}` : ''}\n\nWould you like me to create this event?`,
              timestamp: new Date(),
              eventData: formData,
            },
          ])
        } else {
          setMessages((prev) => [
            ...prev,
            {
              id: Date.now().toString(),
              role: 'assistant',
              content: "I'm not sure what you'd like me to do. Try:\n\n- \"Meeting with John tomorrow at 2pm\"\n- \"What's on my calendar today?\"\n- \"Roundup this week\"",
              timestamp: new Date(),
            },
          ])
        }
      }
    } catch (err) {
      console.error('Assistant error:', err)
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          content: `Sorry, I encountered an error: ${err instanceof Error ? err.message : 'Unknown error'}. Please check your API key in Settings.`,
          timestamp: new Date(),
        },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSend = () => processMessage(input)

  const handleQuickSuggestion = (query: string) => {
    processMessage(query)
  }

  const handleCreateEvent = async (eventData: EventFormData) => {
    try {
      await onCreateEvent(eventData)
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          content: 'Done! Event created successfully. Anything else?',
          timestamp: new Date(),
        },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          content: 'Failed to create event. Please try again.',
          timestamp: new Date(),
        },
      ])
    }
  }

  return (
    <>
      {/* Floating bubble button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all z-50 ${
          isOpen ? 'bg-gray-600 hover:bg-gray-700' : 'bg-blue-600 hover:bg-blue-700'
        }`}
      >
        {isOpen ? (
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
            />
          </svg>
        )}
      </button>

      {/* Chat panel */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-96 h-[500px] bg-white rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden border border-gray-200">
          {/* Header */}
          <div className="bg-blue-600 text-white px-4 py-3 flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div>
              <div className="font-semibold">Calendar Assistant</div>
              <div className="text-xs text-blue-200">
                {llmSettings?.apiKey ? `Using ${llmSettings.provider}` : 'Needs API key'}
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                    message.role === 'user'
                      ? 'bg-blue-600 text-white rounded-br-md'
                      : 'bg-white text-gray-800 shadow-sm rounded-bl-md border border-gray-100'
                  }`}
                >
                  <div className="text-sm whitespace-pre-wrap">{message.content}</div>
                  {message.eventData && (
                    <button
                      onClick={() => handleCreateEvent(message.eventData!)}
                      className="mt-2 w-full bg-green-500 hover:bg-green-600 text-white text-sm py-1.5 px-3 rounded-lg transition-colors"
                    >
                      Create Event
                    </button>
                  )}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white text-gray-800 shadow-sm rounded-2xl rounded-bl-md px-4 py-3 border border-gray-100">
                  <div className="flex gap-1">
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: '0ms' }}
                    />
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: '150ms' }}
                    />
                    <div
                      className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                      style={{ animationDelay: '300ms' }}
                    />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick suggestions */}
          {messages.length <= 2 && !isLoading && (
            <div className="px-3 py-2 border-t border-gray-100 bg-white flex gap-2 flex-wrap">
              {QUICK_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion.label}
                  onClick={() => handleQuickSuggestion(suggestion.query)}
                  className="text-xs px-3 py-1.5 bg-blue-50 text-blue-600 rounded-full hover:bg-blue-100 transition-colors"
                >
                  {suggestion.label}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="p-3 bg-white border-t border-gray-200">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                placeholder="Type a message..."
                className="flex-1 border border-gray-300 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-full w-10 h-10 flex items-center justify-center transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
