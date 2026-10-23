import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckIcon, LockIcon, PauseIcon, PlayIcon, StopIcon, TomatoIcon } from '../components/Icons'
import { JournalPanel } from '../components/JournalPanel'
import { SettingControl } from '../components/SettingControl'
import { TimerRing } from '../components/TimerRing'
import { useFocusSettings, SETTING_LIMITS } from '../hooks/useFocusSettings'
import { useFocusStats } from '../hooks/useFocusStats'
import { usePomodoro } from '../hooks/usePomodoro'
import { formatClock, formatDateLabel, formatFocusDuration } from '../utils/time'

function getStatusText(status, phase) {
  if (status === 'idle') return '准备开始'
  if (status === 'complete') return '专注完成'
  if (status === 'paused') return phase === 'focus' ? '工作已暂停' : '休息已暂停'
  return phase === 'focus' ? '工作中' : '休息中'
}

function getTone(status, phase) {
  if (status === 'running') return phase
  if (status === 'paused') return 'paused'
  if (status === 'complete') return 'complete'
  return 'idle'
}

function getPrimaryLabel(status) {
  if (status === 'running') return '暂停'
  if (status === 'paused') return '继续'
  if (status === 'complete') return '再来一组'
  return '开始专注'
}

function getRoundLabel(timer, settings) {
  if (timer.status === 'idle') {
    return `准备开始 · 共 ${settings.cycles} 轮`
  }

  if (timer.status === 'complete') {
    return `本组 ${timer.plan?.cycles ?? settings.cycles} 轮已完成`
  }

  const cycles = timer.plan?.cycles ?? settings.cycles
  if (timer.phase === 'break') {
    return `第 ${timer.round} / ${cycles} 轮 · 休息`
  }

  return `第 ${timer.round} / ${cycles} 轮`
}

export default function Home({switchPage,onLogout}) {
  const [showSettings, setShowSettings] = useState(false);

  const { settings, updateSetting } = useFocusSettings()
  const { todayCount, totalCount, weekMinutes, addFocusSession } = useFocusStats()
  const [toast, setToast] = useState(null)
  const toastTimerRef = useRef(null)

  const showToast = useCallback((message, tone = 'default') => {
    window.clearTimeout(toastTimerRef.current)
    setToast({ message, tone, id: Date.now() })
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3400)
  }, [])

  useEffect(() => {
    return () => window.clearTimeout(toastTimerRef.current)
  }, [])

  const handleFocusComplete = useCallback(
    (minutes) => {
      addFocusSession(minutes)
    },
    [addFocusSession],
  )

  const handleNotice = useCallback(
    (notice) => {
      if (notice.type === 'focus-complete') {
        showToast(
          `第 ${notice.round} 轮专注完成，休息 ${notice.breakMinutes} 分钟`,
          'success',
        )
      } else if (notice.type === 'plan-complete') {
        showToast(`本组 ${notice.cycles} 轮专注全部完成，辛苦了`, 'success')
      } else if (notice.type === 'break-complete') {
        showToast(`休息结束，开始第 ${notice.round} 轮专注`, 'default')
      }
    },
    [showToast],
  )

  const timer = usePomodoro({
    settings,
    onFocusComplete: handleFocusComplete,
    onNotice: handleNotice,
  })

  const settingsLocked = timer.isActive
  const tone = getTone(timer.status, timer.phase)
  const statusText = getStatusText(timer.status, timer.phase)
  const primaryLabel = getPrimaryLabel(timer.status)
  const weekDuration = formatFocusDuration(weekMinutes)

  useEffect(() => {
    if (timer.status === 'running' || timer.status === 'paused') {
      const stateLabel =
        timer.status === 'paused'
          ? '已暂停'
          : timer.phase === 'focus'
            ? '专注中'
            : '休息中'
      document.title = `${formatClock(timer.secondsLeft)} · ${stateLabel} | 番茄专注`
    } else if (timer.status === 'complete') {
      document.title = '本组已完成 | 番茄专注'
    } else {
      document.title = '番茄专注'
    }
  }, [timer.phase, timer.secondsLeft, timer.status])

  const handlePrimary = () => {
    if (timer.status === 'running') {
      timer.pause()
    } else if (timer.status === 'paused') {
      timer.resume()
    } else {
      timer.start()
    }
  }

  const handleEnd = () => {
    const wasActive = timer.isActive
    timer.end()

    if (wasActive) {
      showToast('本组计时已结束，已完成的专注已保留', 'neutral')
    }
  }

  return (
    <div className="app">
      <div className="app-window">
        <header className="titlebar">
          <div className="window-controls" aria-hidden="true">
            <span className="window-control window-control--close" />
            <span className="window-control window-control--minimize" />
            <span className="window-control window-control--maximize" />
          </div>

          <div className="titlebar__brand">
            <TomatoIcon className="titlebar__tomato" />
            <h1>番茄专注</h1>
          </div>

          <div className="titlebar__meta" aria-label={`今天是${formatDateLabel()}`}>
            <span className="titlebar__meta-dot" aria-hidden="true" />
            <span>{formatDateLabel()}</span>
          </div>
        </header>

        <main className="workspace">
          <section className="focus-card" aria-label="番茄专注计时器">
            <section className="timer-pane" aria-labelledby="timer-heading">
              <header className="section-heading">
                <h2 id="timer-heading">番茄钟</h2>
                <span>专注计时</span>
              </header>

              <div className="timer-stage">
                <TimerRing progress={timer.progress} tone={tone}>
                  <span
                    className="timer-display__time"
                    role="timer"
                    aria-label={`剩余 ${formatClock(timer.secondsLeft)}`}
                  >
                    {formatClock(timer.secondsLeft)}
                  </span>
                  <span
                    className={`timer-display__status timer-display__status--${tone}`}
                    aria-live="polite"
                  >
                    <span className="timer-display__dot" aria-hidden="true" />
                    {statusText}
                  </span>
                </TimerRing>

                <p className="round-label">{getRoundLabel(timer, settings)}</p>
              </div>

              <div className="timer-actions">
                <button className="button button--primary" type="button" onClick={handlePrimary}>
                  {timer.status === 'running' ? <PauseIcon /> : <PlayIcon />}
                  <span>{primaryLabel}</span>
                </button>

                <button
                  className="button button--secondary"
                  type="button"
                  onClick={handleEnd}
                  disabled={timer.status === 'idle'}
                >
                  <StopIcon />
                  <span>结束</span>
                </button>
              </div>
            </section>

            <aside className="info-pane" aria-label="计时设置与完成记录">
              <header className="subsection-heading">
                <h2>设置</h2>
                <span className={`panel-hint${settingsLocked ? ' is-locked' : ''}`}>
                  {settingsLocked ? (
                    <>
                      <LockIcon />
                      计时中锁定
                    </>
                  ) : (
                    '可自定义'
                  )}
                </span>
              </header>

              <div className="settings-list">
                <SettingControl
                  id="work-duration"
                  label="工作时长"
                  value={settings.workMinutes}
                  unit="分钟"
                  min={SETTING_LIMITS.workMinutes.min}
                  max={SETTING_LIMITS.workMinutes.max}
                  disabled={settingsLocked}
                  onValueChange={(value) => updateSetting('workMinutes', value)}
                />
                <SettingControl
                  id="break-duration"
                  label="休息时长"
                  value={settings.breakMinutes}
                  unit="分钟"
                  min={SETTING_LIMITS.breakMinutes.min}
                  max={SETTING_LIMITS.breakMinutes.max}
                  disabled={settingsLocked}
                  onValueChange={(value) => updateSetting('breakMinutes', value)}
                />
                <SettingControl
                  id="cycle-count"
                  label="循环次数"
                  value={settings.cycles}
                  unit="次"
                  min={SETTING_LIMITS.cycles.min}
                  max={SETTING_LIMITS.cycles.max}
                  disabled={settingsLocked}
                  onValueChange={(value) => updateSetting('cycles', value)}
                />
              </div>

              <div className="section-divider" aria-hidden="true" />

              <header className="subsection-heading">
                <h2>完成记录</h2>
                <span className="panel-hint">自动保存</span>
              </header>

              <div className="stats-list">
                <div className="stat-row">
                  <span className="stat-row__label">今日完成</span>
                  <span className="stat-row__value">
                    <strong>{todayCount}</strong>
                    <span>个番茄</span>
                  </span>
                </div>
                <div className="stat-row">
                  <span className="stat-row__label">累计完成</span>
                  <span className="stat-row__value">
                    <strong>{totalCount}</strong>
                    <span>个番茄</span>
                  </span>
                </div>
                <div className="stat-row">
                  <span className="stat-row__label">本周专注</span>
                  <span className="stat-row__value">
                    <strong>{weekDuration.value}</strong>
                    <span>{weekDuration.unit}</span>
                  </span>
                </div>
              </div>

              <footer className="info-note">
                <span className="info-note__dot" aria-hidden="true" />
                完成专注后，数据会自动保存在本机
              </footer>
            </aside>
          </section>

          <JournalPanel onToast={showToast} onAvatarClick={() => setShowSettings(true)} />
        </main>
      </div>

            {/* 账号设置弹窗 */}
      {showSettings && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.4)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9999 }}>
          <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', width: '300px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h2 style={{ margin: 0, textAlign: 'center', fontSize: '20px' }}>账号设置</h2>
            
            <button onClick={() => { setShowSettings(false); switchPage('changePwd'); }} style={{ padding: '12px', cursor: 'pointer', borderRadius: '8px', border: '1px solid #ddd', background: '#f9f9f9' }}>
              修改密码
            </button>
            
            <button onClick={() => { setShowSettings(false); onLogout(); }} style={{ padding: '12px', cursor: 'pointer', borderRadius: '8px', border: '1px solid #ffcccc', background: '#fff0f0', color: '#d32f2f' }}>
              退出登录
            </button>
            
            <button onClick={() => setShowSettings(false)} style={{ padding: '8px', cursor: 'pointer', border: 'none', background: 'transparent', color: '#888' }}>
              取消
            </button>
          </div>
        </div>
      )}


      {toast ? (
        <div
          key={toast.id}
          className={`toast toast--${toast.tone}`}
          role="status"
          aria-live="polite"
        >
          <span className="toast__icon" aria-hidden="true">
            {toast.tone === 'neutral' ? <StopIcon /> : <CheckIcon />}
          </span>
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  )
}
