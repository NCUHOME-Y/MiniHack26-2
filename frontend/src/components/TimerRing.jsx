const RADIUS = 132
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function TimerRing({ progress, tone, children }) {
  const normalizedProgress = Math.min(1, Math.max(0, progress))
  const dashOffset = CIRCUMFERENCE * (1 - normalizedProgress)

  return (
    <div className={`timer-ring timer-ring--${tone}`}>
      <svg
        className="timer-ring__svg"
        viewBox="0 0 300 300"
        aria-hidden="true"
        focusable="false"
      >
        <circle className="timer-ring__track" cx="150" cy="150" r={RADIUS} />
        <circle
          className="timer-ring__progress"
          cx="150"
          cy="150"
          r={RADIUS}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 150 150)"
        />
      </svg>
      <div className="timer-ring__content">{children}</div>
    </div>
  )
}
