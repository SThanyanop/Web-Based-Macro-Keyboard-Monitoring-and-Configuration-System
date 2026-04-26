import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'

const API_KEY = process.env.BRIDGE_API_KEY

// POST /api/events — called by Python bridge
export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-api-key')
  if (API_KEY && apiKey !== API_KEY) {
    return NextResponse.json({ error: 'Invalid API key' }, { status: 401 })
  }

  const body = await req.json()
  const { user_id, profile_id, button_index } = body
  if (!user_id || !profile_id || button_index == null) {
    return NextResponse.json({ error: 'user_id, profile_id, button_index required' }, { status: 400 })
  }

  const supabase = createClient()

  const { error } = await supabase.from('press_events').insert({ user_id, profile_id, button_index })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Return mapped shortcut so Python can execute it
  const { data } = await supabase.from('button_configs').select('shortcut')
    .eq('profile_id', profile_id).eq('button_index', button_index).single()

  return NextResponse.json({ success: true, shortcut: data?.shortcut ?? '' })
}

// GET /api/events?profile_id=xxx — press counts for chart
export async function GET(req: NextRequest) {
  const supabase = createClient()
  const profileId = req.nextUrl.searchParams.get('profile_id')
  if (!profileId) return NextResponse.json({ error: 'profile_id required' }, { status: 400 })
  const { data, error } = await supabase.from('press_counts').select('*').eq('profile_id', profileId)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}
