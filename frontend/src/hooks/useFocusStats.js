import { useCallback, useMemo, useState } from 'react'

const STORAGE_KEY = 'fanqie-focus:sessions:v1'
const MAX_RECORDS = 5000

function readRecords() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (!stored) return []

    const parsed = JSON.parse(stored)
    if (!Array.isArray(parsed)) return []

    return parsed
      .filter((record) => {
        const timestamp = Date.parse(record?.completedAt)
        return (
          Number.isFinite(record?.minutes) &&
          record.minutes > 0 &&
          Number.isFinite(timestamp)
        )
      })
      .slice(-MAX_RECORDS)
  } catch {
    return []
  }
}

function isSameLocalDay(first, second) {
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  )
}

function getStartOfWeek(date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = start.getDay()
  const distanceFromMonday = day === 0 ? 6 : day - 1
  start.setDate(start.getDate() - distanceFromMonday)
  start.setHours(0, 0, 0, 0)
  return start
}

export function useFocusStats() {
  const [records, setRecords] = useState(readRecords)

  const addFocusSession = useCallback((minutes) => {
    const safeMinutes = Math.max(1, Math.round(Number(minutes) || 0))
    const record = {
      id:
        globalThis.crypto?.randomUUID?.() ??
        `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      completedAt: new Date().toISOString(),
      minutes: safeMinutes,
    }

    setRecords((current) => {
      const next = [...current, record].slice(-MAX_RECORDS)

      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Keep the in-memory statistics usable if persistence fails.
      }

      return next
    })
  }, [])

  const stats = useMemo(() => {
    const now = new Date()
    const weekStart = getStartOfWeek(now)
    const nextWeekStart = new Date(weekStart)
    nextWeekStart.setDate(nextWeekStart.getDate() + 7)

    let todayCount = 0
    let weekMinutes = 0

    for (const record of records) {
      const completedAt = new Date(record.completedAt)

      if (isSameLocalDay(completedAt, now)) {
        todayCount += 1
      }

      if (completedAt >= weekStart && completedAt < nextWeekStart) {
        weekMinutes += record.minutes
      }
    }

    return {
      todayCount,
      totalCount: records.length,
      weekMinutes,
    }
  }, [records])

  return { ...stats, addFocusSession }
}
