// Edge Function: create-task
// Deploy with Supabase Edge Functions. Uses service role key to insert securely.
// Replace process.env.SUPABASE_URL and process.env.SUPABASE_SERVICE_ROLE_KEY in deployment.

import { serve } from 'std/server'
import { createClient } from '@supabase/supabase-js'

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 })
  }

  try {
    const body = await req.json()
    const { application_id, task_type, due_at, title } = body ?? {}

    // Basic validation
    const allowed = ['call', 'email', 'review']
    if (!application_id || !task_type || !due_at) {
      return new Response(JSON.stringify({ error: 'application_id, task_type and due_at are required' }), { status: 400 })
    }
    if (!allowed.includes(task_type)) {
      return new Response(JSON.stringify({ error: 'Invalid task_type' }), { status: 400 })
    }

    const due = new Date(due_at)
    if (isNaN(due.getTime())) {
      return new Response(JSON.stringify({ error: 'Invalid due_at' }), { status: 400 })
    }
    const now = new Date()
    if (due <= now) {
      return new Response(JSON.stringify({ error: 'due_at must be in the future' }), { status: 400 })
    }

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || process.env.SUPABASE_URL
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return new Response(JSON.stringify({ error: 'Server not configured' }), { status: 500 })
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false }
    })

    const insert = {
      related_id: application_id,
      type: task_type,
      due_at: due.toISOString(),
      title: title ?? '',
      tenant_id: null
    }

    const { data, error } = await supabase.from('tasks').insert(insert).select('id').limit(1).single()

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), { status: 500 })
    }

    // Broadcast realtime event (using Realtime REST API pattern via supabase client)
    try {
      await supabase
        .from('tasks')
        .on('INSERT', payload => {
          // no-op: server-side broadcast not supported here directly; alternatively use Realtime REST or Postgres NOTIFY
        })
        .subscribe()
    } catch (e) {
      // ignore broadcast errors for now
    }

    return new Response(JSON.stringify({ success: true, task_id: data.id }), { status: 200 })
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message ?? String(err) }), { status: 500 })
  }
})
