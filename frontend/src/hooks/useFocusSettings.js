import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'fanqie-focus:settings:v1'

export const DEFAULT_SETTINGS = Object.freeze({
  workMinutes: 25,
  breakMinutes: 5,
  cycles: 2,
})

export const SETTING_LIMITS = Object.freeze({
  workMinutes: { min: 1, max: 180 },
  breakMinutes: { min: 1, max: 60 },
  cycles: { min: 1, max: 12 },
})

function normalizeSetting(key, value) {
  const { min, max } = SETTING_LIMITS[key]
  const parsed = Number.parseInt(value, 10)

  if (!Number.isFinite(parsed)) return DEFAULT_SETTINGS[key]
  return Math.min(max, Math.max(min, parsed))
}

function readSettings() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (!stored) return { ...DEFAULT_SETTINGS }

    const parsed = JSON.parse(stored)
    return {
      workMinutes: normalizeSetting('workMinutes', parsed.workMinutes),
      breakMinutes: normalizeSetting('breakMinutes', parsed.breakMinutes),
      cycles: normalizeSetting('cycles', parsed.cycles),
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function useFocusSettings() {
  const [settings, setSettings] = useState(readSettings)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    } catch {
      // The timer still works when storage is unavailable.
    }
  }, [settings])

  const updateSetting = useCallback((key, value) => {
    if (!(key in SETTING_LIMITS)) return

    setSettings((current) => ({
      ...current,
      [key]: normalizeSetting(key, value),
    }))
  }, [])

  return { settings, updateSetting }
}
