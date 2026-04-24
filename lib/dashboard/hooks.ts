/**
 * Dashboard Data Hooks
 * 
 * Safe data fetching hooks with fallbacks
 */

import { useState, useEffect } from 'react'
import type { KpiData, ActivityItem } from './mockData'
import { mockKpis, mockActivities } from './mockData'

/**
 * Hook to fetch KPI data
 */
export function useKpis() {
  const [kpis, setKpis] = useState<KpiData[]>(mockKpis)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadKpis = async () => {
      try {
        setIsLoading(true)

        // Load attestations count
        try {
          const res = await fetch('/api/attestations?page=1&limit=1', {
            credentials: 'include',
          })
          if (res.ok) {
            const data = await res.json()
            if (data.success && data.data) {
              setKpis((prev) =>
                prev.map((kpi) =>
                  kpi.label === 'Attestations en attente'
                    ? { ...kpi, value: data.data.total || 0 }
                    : kpi
                )
              )
            }
          }
        } catch (error) {
          // Silent fail - use mock data
        }

        // TODO: Load other KPIs when APIs are available
        setIsLoading(false)
      } catch (error) {
        // Silent fail - use mock data
        setIsLoading(false)
      }
    }

    loadKpis()
  }, [])

  return { kpis, isLoading }
}

/**
 * Hook to fetch activity feed
 */
export function useActivities() {
  const [activities, setActivities] = useState<ActivityItem[]>(mockActivities)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadActivities = async () => {
      try {
        setIsLoading(true)

        // TODO: Load real activities from API
        // For now, use mock data
        setIsLoading(false)
      } catch (error) {
        // Silent fail - use mock data
        setIsLoading(false)
      }
    }

    loadActivities()
  }, [])

  return { activities, isLoading }
}

