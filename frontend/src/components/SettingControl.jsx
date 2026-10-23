import { useEffect, useState } from 'react'

export function SettingControl({
  id,
  label,
  value,
  unit,
  min,
  max,
  disabled = false,
  onValueChange,
}) {
  const [draft, setDraft] = useState(String(value))
  const [isFocused, setIsFocused] = useState(false)

  useEffect(() => {
    if (!isFocused) setDraft(String(value))
  }, [isFocused, value])

  const commitDraft = () => {
    const parsed = Number.parseInt(draft, 10)
    const next = Number.isFinite(parsed)
      ? Math.min(max, Math.max(min, parsed))
      : value

    onValueChange(next)
    setDraft(String(next))
  }

  const adjust = (amount) => {
    if (disabled) return

    const next = Math.min(max, Math.max(min, value + amount))
    onValueChange(next)
    setDraft(String(next))
  }

  const handleInput = (event) => {
    const raw = event.target.value.replace(/\D/g, '').slice(0, 3)
    setDraft(raw)

    if (raw === '') return

    const parsed = Number.parseInt(raw, 10)
    if (parsed >= min && parsed <= max) {
      onValueChange(parsed)
    }
  }

  return (
    <div className={`setting-row${disabled ? ' is-disabled' : ''}`}>
      <label className="setting-row__label" htmlFor={`${id}-input`}>
        {label}
      </label>

      <div className="setting-stepper">
        <button
          className="setting-stepper__button"
          type="button"
          aria-label={`减少${label}`}
          disabled={disabled || value <= min}
          onClick={() => adjust(-1)}
        >
          <span aria-hidden="true">−</span>
        </button>

        <div className="setting-stepper__value">
          <input
            id={`${id}-input`}
            className="setting-stepper__input"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            role="spinbutton"
            aria-label={`${label}，单位${unit}`}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={value}
            value={draft}
            maxLength={3}
            disabled={disabled}
            onChange={handleInput}
            onFocus={(event) => {
              setIsFocused(true)
              event.currentTarget.select()
            }}
            onBlur={() => {
              setIsFocused(false)
              commitDraft()
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur()
            }}
          />
          <span className="setting-stepper__unit">{unit}</span>
        </div>

        <button
          className="setting-stepper__button"
          type="button"
          aria-label={`增加${label}`}
          disabled={disabled || value >= max}
          onClick={() => adjust(1)}
        >
          <span aria-hidden="true">＋</span>
        </button>
      </div>
    </div>
  )
}
