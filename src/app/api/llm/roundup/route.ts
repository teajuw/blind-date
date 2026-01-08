import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { fetchCalendarEvents } from '@/lib/google-calendar'
import { generateRoundup } from '@/lib/llm'
import type { LLMProvider, KeyDate } from '@/types'

// POST - Generate schedule roundup
export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.accessToken) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const body = await request.json()

    // Support both direct params and llmConfig object
    const type = (body.type || 'daily') as 'daily' | 'weekly' | 'monthly'
    const provider = (body.provider || body.llmConfig?.provider) as LLMProvider
    const apiKey = body.apiKey || body.llmConfig?.apiKey
    const model = body.model || body.llmConfig?.model
    const keyDates = (body.keyDates || []) as KeyDate[]
    const activeFocus = body.activeFocus || null

    if (!provider || !apiKey) {
      return NextResponse.json(
        { error: 'Missing LLM configuration: provider and apiKey required' },
        { status: 400 }
      )
    }

    // Calculate date range based on roundup type
    const now = new Date()
    let timeMin: Date
    let timeMax: Date

    switch (type) {
      case 'daily':
        timeMin = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        timeMax = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
        break
      case 'weekly':
        timeMin = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        timeMax = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7)
        break
      case 'monthly':
        timeMin = new Date(now.getFullYear(), now.getMonth(), 1)
        timeMax = new Date(now.getFullYear(), now.getMonth() + 1, 0)
        break
    }

    // Fetch events for the period
    const events = await fetchCalendarEvents(session.accessToken, timeMin, timeMax)

    // Generate roundup
    const roundupContent = await generateRoundup(
      provider,
      apiKey,
      type,
      events,
      keyDates || [],
      activeFocus,
      model
    )

    if (!roundupContent) {
      return NextResponse.json(
        { error: 'Failed to generate roundup' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      roundup: {
        id: crypto.randomUUID(),
        type,
        generatedAt: new Date().toISOString(),
        content: roundupContent,
      },
    })
  } catch (error) {
    console.error('Error generating roundup:', error)
    return NextResponse.json(
      { error: 'Failed to generate roundup' },
      { status: 500 }
    )
  }
}
