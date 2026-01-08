// LLM Integration - Groq Only (Free tier with Llama)

import type { ExtractedEventData, CalendarEvent, Roundup, KeyDate } from '@/types'

const EXTRACTION_PROMPT = `You are a calendar assistant that extracts event details from natural language text.

Given the following text, extract any event information and return it as JSON.

Current date for reference: {{currentDate}}

Common abbreviations:
- "tn" or "tonight" = today's evening
- "tmr" or "tmrw" = tomorrow
- "nxt" = next
- Times like "7pm" = 19:00

Text to analyze:
"""
{{text}}
"""

Return a JSON object with these fields (omit fields if not found):
- title: string (event title - use descriptive name from text, or "Event" if unclear)
- description: string (additional details)
- location: string (physical or virtual location)
- startDate: string (ISO 8601 format, use current date context for relative dates)
- endDate: string (ISO 8601 format, default to 1 hour after start if not specified)
- allDay: boolean (true if no specific time mentioned)
- attendees: string[] (email addresses if found)
- confidence: number (0-1, how confident you are in the extraction)

IMPORTANT: If the text mentions ANY time or date reference (even informal like "tonight", "7pm", "tomorrow"), extract it as an event with confidence >= 0.5.

Only return {"confidence": 0} if there is truly NO event-related information at all.

Respond with ONLY the JSON object, no other text.`

const ROUNDUP_PROMPT = `You are a helpful calendar assistant for someone with time blindness. Generate a {{type}} roundup.

Current date: {{currentDate}}

Events for this period:
{{events}}

Key dates:
{{keyDates}}

Active focus: {{activeFocus}}

Generate a friendly, encouraging summary that helps with time blindness. Include:
1. A natural language summary of the schedule
2. Highlight any busy periods
3. Remind about upcoming key dates (with specific day counts)
4. Suggest which focus to prioritize
5. Any warnings about conflicts or tight schedules

Be concise but warm. Use specific numbers ("3 days" not "a few days").

Return JSON:
{
  "summary": "Your friendly summary paragraph",
  "eventCount": number,
  "busyHours": number (total hours of events),
  "keyDates": [{"title": string, "daysUntil": number}],
  "focusSuggestion": "Which focus to prioritize and why",
  "warnings": ["Any schedule conflicts or concerns"]
}

Respond with ONLY the JSON object.`

// Groq API call
async function callGroq(
  apiKey: string,
  prompt: string,
  model: string = 'llama-3.3-70b-versatile'
): Promise<string> {
  console.log('[Groq] Calling API with model:', model)

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
      max_tokens: 1024,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    console.error('[Groq] API error:', response.status, errorText)
    throw new Error(`Groq API error (${response.status}): ${errorText}`)
  }

  const data = await response.json()
  const content = data.choices?.[0]?.message?.content

  if (!content) {
    console.error('[Groq] No content in response:', data)
    throw new Error('No content in Groq response')
  }

  console.log('[Groq] Response received, length:', content.length)
  return content
}

// Extract event data from natural text
export async function extractEventFromText(
  _provider: string, // Ignored - always uses Groq
  apiKey: string,
  text: string,
  model?: string
): Promise<ExtractedEventData | null> {
  const currentDate = new Date().toISOString().split('T')[0]
  const prompt = EXTRACTION_PROMPT
    .replace('{{currentDate}}', currentDate)
    .replace('{{text}}', text)

  try {
    const response = await callGroq(apiKey, prompt, model || 'llama-3.3-70b-versatile')

    // Parse JSON from response (handle markdown code blocks)
    let jsonStr = response.trim()
    if (jsonStr.startsWith('```')) {
      jsonStr = jsonStr.replace(/```json?\n?/g, '').replace(/```/g, '').trim()
    }

    console.log('[Groq] Parsing extraction JSON:', jsonStr)
    const data = JSON.parse(jsonStr) as ExtractedEventData
    console.log('[Groq] Parsed data:', JSON.stringify(data))

    if (data.confidence === 0) {
      console.log('[Groq] Confidence is 0, returning null')
      return null
    }

    return data
  } catch (error) {
    console.error('[Groq] Error extracting event:', error)
    throw error // Re-throw so API route can return proper error
  }
}

// Generate schedule roundup
export async function generateRoundup(
  _provider: string, // Ignored - always uses Groq
  apiKey: string,
  type: 'daily' | 'weekly' | 'monthly',
  events: CalendarEvent[],
  keyDates: KeyDate[] = [],
  activeFocus: string | null = null,
  model?: string
): Promise<Roundup['content'] | null> {
  const currentDate = new Date().toISOString().split('T')[0]

  // Format events for the prompt
  const eventsText = events.length > 0
    ? events.map((e) => {
        const start = new Date(e.start)
        return `- ${e.title} on ${start.toLocaleDateString()} ${e.allDay ? '(all day)' : `at ${start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}`
      }).join('\n')
    : 'No events scheduled'

  // Format key dates
  const now = new Date()
  const keyDatesText = keyDates.length > 0
    ? keyDates.map((kd) => {
        const daysUntil = Math.ceil((new Date(kd.date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        return `- ${kd.title}: ${daysUntil > 0 ? `${daysUntil} days away` : daysUntil === 0 ? 'TODAY' : `${Math.abs(daysUntil)} days ago`}`
      }).join('\n')
    : 'No key dates'

  const prompt = ROUNDUP_PROMPT
    .replace('{{type}}', type)
    .replace('{{currentDate}}', currentDate)
    .replace('{{events}}', eventsText)
    .replace('{{keyDates}}', keyDatesText)
    .replace('{{activeFocus}}', activeFocus || 'None selected')

  try {
    const response = await callGroq(apiKey, prompt, model || 'llama-3.3-70b-versatile')

    // Parse JSON from response
    let jsonStr = response.trim()
    if (jsonStr.startsWith('```')) {
      jsonStr = jsonStr.replace(/```json?\n?/g, '').replace(/```/g, '').trim()
    }

    console.log('[Groq] Parsing roundup JSON')
    return JSON.parse(jsonStr) as Roundup['content']
  } catch (error) {
    console.error('[Groq] Error generating roundup:', error)
    throw error // Re-throw so API route can return proper error
  }
}
