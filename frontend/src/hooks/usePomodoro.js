import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * A drift-resistant pomodoro timer. The deadline is stored as a timestamp so
 * throttled background tabs do not make the countdown lose time.
 */
export function usePomodoro({ settings, onFocusComplete, onNotice }) {
  const [status, setStatus] = useState('idle')
  const [phase, setPhase] = useState('focus')
  const [round, setRound] = useState(1)
  const [secondsLeft, setSecondsLeft] = useState(settings.workMinutes * 60)
  const [plan, setPlan] = useState(null)

  const deadlineRef = useRef(null)
  const intervalRef = useRef(null)
  const transitioningRef = useRef(false)
  const callbacksRef = useRef({ onFocusComplete, onNotice })

  callbacksRef.current = { onFocusComplete, onNotice }

  useEffect(() => {
    if (status === 'idle') {
      setSecondsLeft(settings.workMinutes * 60)
    }
  }, [settings.workMinutes, status])

  const finishPhase = useCallback(() => {
    if (transitioningRef.current || !plan) return
    transitioningRef.current = true

    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    deadlineRef.current = null

    if (phase === 'focus') {
      callbacksRef.current.onFocusComplete(plan.workMinutes)

      if (round < plan.cycles) {
        const nextSeconds = plan.breakSeconds
        deadlineRef.current = Date.now() + nextSeconds * 1000

        setPhase('break')
        setSecondsLeft(nextSeconds)
        setStatus('running')

        callbacksRef.current.onNotice({
          type: 'focus-complete',
          round,
          cycles: plan.cycles,
          breakMinutes: plan.breakMinutes,
        })
      } else {
        setStatus('complete')
        setPhase('focus')
        setSecondsLeft(0)
        setRound(plan.cycles)

        callbacksRef.current.onNotice({
          type: 'plan-complete',
          cycles: plan.cycles,
        })
      }
    } else {
      if (round < plan.cycles) {
        const nextRound = round + 1
        const nextSeconds = plan.workSeconds
        deadlineRef.current = Date.now() + nextSeconds * 1000

        setPhase('focus')
        setRound(nextRound)
        setSecondsLeft(nextSeconds)
        setStatus('running')

        callbacksRef.current.onNotice({
          type: 'break-complete',
          round: nextRound,
          cycles: plan.cycles,
        })
      } else {
        setStatus('complete')
        setPhase('focus')
        setSecondsLeft(0)
      }
    }

    transitioningRef.current = false
  }, [phase, plan, round])

  useEffect(() => {
    if (status !== 'running') return undefined

    let disposed = false

    const tick = () => {
      if (disposed || deadlineRef.current === null) return

      const remaining = Math.max(
        0,
        Math.ceil((deadlineRef.current - Date.now()) / 1000),
      )

      setSecondsLeft((current) => (current === remaining ? current : remaining))

      if (remaining <= 0) {
        finishPhase()
      }
    }

    tick()
    const intervalId = window.setInterval(tick, 250)
    intervalRef.current = intervalId

    return () => {
      disposed = true
      window.clearInterval(intervalId)
      if (intervalRef.current === intervalId) {
        intervalRef.current = null
      }
    }
  }, [status, finishPhase])

  const start = useCallback(() => {
    const workSeconds = Math.max(1, Math.round(settings.workMinutes * 60))
    const breakSeconds = Math.max(1, Math.round(settings.breakMinutes * 60))

    const nextPlan = {
      workMinutes: settings.workMinutes,
      breakMinutes: settings.breakMinutes,
      workSeconds,
      breakSeconds,
      cycles: settings.cycles,
    }

    transitioningRef.current = false
    deadlineRef.current = Date.now() + workSeconds * 1000
    setPlan(nextPlan)
    setPhase('focus')
    setRound(1)
    setSecondsLeft(workSeconds)
    setStatus('running')
  }, [settings])

  const pause = useCallback(() => {
    if (status !== 'running' || deadlineRef.current === null) return

    const remaining = Math.max(
      0,
      Math.ceil((deadlineRef.current - Date.now()) / 1000),
    )

    deadlineRef.current = null
    setSecondsLeft(remaining)
    setStatus('paused')
  }, [status])

  const resume = useCallback(() => {
    if (status !== 'paused') return

    deadlineRef.current = Date.now() + Math.max(1, secondsLeft) * 1000
    setStatus('running')
  }, [secondsLeft, status])

  const end = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }

    deadlineRef.current = null
    transitioningRef.current = false
    setPlan(null)
    setPhase('focus')
    setRound(1)
    setSecondsLeft(settings.workMinutes * 60)
    setStatus('idle')
  }, [settings.workMinutes])

  const totalSeconds = plan
    ? phase === 'break'
      ? plan.breakSeconds
      : plan.workSeconds
    : settings.workMinutes * 60

  const progress = totalSeconds > 0 ? secondsLeft / totalSeconds : 0

  return {
    status,
    phase,
    round,
    secondsLeft,
    plan,
    totalSeconds,
    progress: Math.min(1, Math.max(0, progress)),
    isRunning: status === 'running',
    isActive: status === 'running' || status === 'paused',
    start,
    pause,
    resume,
    end,
  }
}
