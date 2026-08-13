import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export function useLeaderboard() {
  const [rankings, setRankings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchLeaderboard()

    // Subscribe to real-time changes on evaluations
    const channel = supabase
      .channel('evaluations-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'evaluations',
        },
        () => {
          fetchLeaderboard()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  async function fetchLeaderboard() {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('project_rankings')
        .select('*')
        .order('avg_saw_score', { ascending: false, nullsFirst: false })

      if (error) throw error
      setRankings(data || [])
    } catch (err) {
      console.error('Error fetching leaderboard:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return { rankings, loading, error, refetch: fetchLeaderboard }
}
