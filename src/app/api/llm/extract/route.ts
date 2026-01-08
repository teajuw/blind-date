import { NextRequest, NextResponse } from 'next/server'
import { extractEventFromText } from '@/lib/llm'
import type { LLMProvider } from '@/types'

// POST - Extract event from natural text
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Support both direct params and llmConfig object
    const text = body.text
    const provider = body.provider || body.llmConfig?.provider
    const apiKey = body.apiKey || body.llmConfig?.apiKey
    const model = body.model || body.llmConfig?.model

    if (!text) {
      return NextResponse.json(
        { error: 'Missing required field: text' },
        { status: 400 }
      )
    }

    if (!provider || !apiKey) {
      return NextResponse.json(
        { error: 'Missing LLM configuration: provider and apiKey required' },
        { status: 400 }
      )
    }

    const extracted = await extractEventFromText(provider as LLMProvider, apiKey, text, model)

    if (!extracted) {
      return NextResponse.json({
        eventData: null,
        confidence: 0,
        message: 'No event information found in text',
      })
    }

    return NextResponse.json({
      eventData: extracted,
      confidence: extracted.confidence || 0.8,
    })
  } catch (error) {
    console.error('Error extracting event:', error)
    return NextResponse.json(
      { error: 'Failed to extract event from text' },
      { status: 500 }
    )
  }
}
