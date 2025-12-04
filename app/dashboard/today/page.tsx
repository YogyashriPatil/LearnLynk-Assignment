'use client'
import React from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { Database } from '../../types/supabase' // optional type

const supabase = createClientComponentClient()

export default function TodayDashboard() {
  const qc = useQueryClient()

  const { data, isLoading, isError } = useQuery(['tasks-today'], async () => {
    const start = new Date()
    start.setHours(0,0,0,0)
    const end = new Date()
    end.setHours(23,59,59,999)
    const { data, error } = await supabase
      .from('tasks')
      .select('id, title, related_id, due_at, status')
      .gte('due_at', start.toISOString())
      .lte('due_at', end.toISOString())
      .order('due_at', { ascending: true })

    if (error) throw error
    return data
  })

  const markComplete = async (id: string) => {
    await supabase
      .from('tasks')
      .update({ status: 'completed' })
      .eq('id', id)
    qc.invalidateQueries(['tasks-today'])
  }

  if (isLoading) return <div>Loading...</div>
  if (isError) return <div>Error loading tasks.</div>

  return (
    <div style={{ padding: 20 }}>
      <h2>Tasks Due Today</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left' }}>Title</th>
            <th>Application ID</th>
            <th>Due Date</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {data && data.length ? data.map((t: any) => (
            <tr key={t.id}>
              <td>{t.title || '(no title)'}</td>
              <td>{t.related_id}</td>
              <td>{new Date(t.due_at).toLocaleString()}</td>
              <td>{t.status}</td>
              <td>
                {t.status !== 'completed' && (
                  <button onClick={() => markComplete(t.id)}>Mark Complete</button>
                )}
              </td>
            </tr>
          )) : (
            <tr><td colSpan={5}>No tasks for today.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
