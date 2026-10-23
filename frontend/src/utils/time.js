export function formatClock(totalSeconds) {
  const safeSeconds = Math.max(0, Math.ceil(Number(totalSeconds) || 0))
  const minutes = Math.floor(safeSeconds / 60)
  const seconds = safeSeconds % 60

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function formatFocusDuration(totalMinutes) {
  const safeMinutes = Math.max(0, Math.round(Number(totalMinutes) || 0))

  if (safeMinutes < 60) {
    return { value: String(safeMinutes), unit: '分钟' }
  }

  const hours = safeMinutes / 60
  const value = Number.isInteger(hours) ? String(hours) : hours.toFixed(1)

  return { value, unit: '小时' }
}

export function formatDateLabel(date = new Date()) {
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return `${date.getMonth() + 1}月${date.getDate()}日 · ${weekdays[date.getDay()]}`
}

export function formatDateInput(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function formatJournalDate(value, today = new Date()) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return value

  const [, year, month, day] = match
  const yearPrefix = Number(year) === today.getFullYear() ? '' : `${year}年`

  return `${yearPrefix}${Number(month)}月${Number(day)}日`
}

