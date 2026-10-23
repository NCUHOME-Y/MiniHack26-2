import { useCallback, useEffect, useRef, useState } from 'react'
import { createJournal, fetchJournals } from '../api/journalApi'

export function useJournals(limit = 3, { enabled = true } = {}) {
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [status, setStatus] = useState(enabled ? 'loading' : 'idle')
  const [error, setError] = useState(null)
  const requestRef = useRef(null)

  const load = useCallback(
    async ({ silent = false } = {}) => {
      requestRef.current?.abort()
      const controller = new AbortController()
      requestRef.current = controller

      if (!silent) {
        setStatus('loading')
        setError(null)
      }

      try {
        const data = await fetchJournals({ signal: controller.signal })
        if (controller.signal.aborted) return

        setItems(data.items.slice(0, limit))
        setTotal(data.total)
        setStatus('success')
        setError(null)
      } catch (requestError) {
        if (requestError.name === 'AbortError') return

        setError(requestError)
        setStatus('error')
      }
    },
    [limit],
  )

  useEffect(() => {
    if (!enabled) return undefined

    load()
    return () => requestRef.current?.abort()
  }, [enabled, load])

  const addJournal = useCallback(
    async (draft) => {
      // 后端保存成功后不会返回完整日记，因此保存后重新读取一次列表。
      await createJournal(draft)
      await load({ silent: true })
    },
    [load],
  )

  return {
    items,
    total,
    status,
    error,
    reload: load,
    addJournal,
  }
}
