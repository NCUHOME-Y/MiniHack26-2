const baseProps = {
  width: 16,
  height: 16,
  viewBox: '0 0 20 20',
  fill: 'none',
  'aria-hidden': true,
  focusable: false,
}

export function PlayIcon() {
  return (
    <svg {...baseProps}>
      <path
        d="M6.8 4.9c0-.9 1-1.4 1.7-.9l6.1 4.4c.6.4.6 1.3 0 1.7l-6.1 4.4c-.7.5-1.7 0-1.7-.9V4.9Z"
        fill="currentColor"
      />
    </svg>
  )
}

export function PauseIcon() {
  return (
    <svg {...baseProps}>
      <rect x="5.2" y="4.3" width="3.4" height="11.4" rx="1.2" fill="currentColor" />
      <rect x="11.4" y="4.3" width="3.4" height="11.4" rx="1.2" fill="currentColor" />
    </svg>
  )
}

export function StopIcon() {
  return (
    <svg {...baseProps}>
      <rect
        x="5.2"
        y="5.2"
        width="9.6"
        height="9.6"
        rx="2.1"
        stroke="currentColor"
        strokeWidth="1.7"
      />
    </svg>
  )
}

export function CheckIcon() {
  return (
    <svg {...baseProps}>
      <path
        d="m4.6 10.4 3.4 3.3 7.4-7.4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function LockIcon() {
  return (
    <svg {...baseProps} width="13" height="13">
      <rect
        x="4.6"
        y="9"
        width="10.8"
        height="7.6"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M6.9 9V7.3a3.1 3.1 0 0 1 6.2 0V9"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function PlusIcon() {
  return (
    <svg {...baseProps}>
      <path
        d="M10 4.5v11M4.5 10h11"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function ArrowRightIcon() {
  return (
    <svg {...baseProps} width="14" height="14">
      <path
        d="M4 10h11.2M11 5.6l4.4 4.4-4.4 4.4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CloseIcon() {
  return (
    <svg {...baseProps}>
      <path
        d="m5.2 5.2 9.6 9.6M14.8 5.2l-9.6 9.6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function BookIcon() {
  return (
    <svg {...baseProps} width="22" height="22" viewBox="0 0 22 22">
      <path
        d="M4.3 5.3c2.7-.8 4.9-.4 6.7 1.2 1.8-1.6 4-2 6.7-1.2v11c-2.7-.8-4.9-.4-6.7 1.2-1.8-1.6-4-2-6.7-1.2v-11Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M11 6.7v10.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function RefreshIcon() {
  return (
    <svg {...baseProps} width="14" height="14">
      <path
        d="M15.8 8.3A6.1 6.1 0 1 0 16 12"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M15.9 4.2v4.4h-4.4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function TomatoIcon({ className = '' }) {
  return (
    <svg
      className={className}
      width="22"
      height="22"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M16 28.5c6.3 0 10.8-4.5 10.8-10.4C26.8 11.9 21.9 7.2 16 7.2S5.2 11.9 5.2 18.1c0 5.9 4.5 10.4 10.8 10.4Z"
        fill="currentColor"
      />
      <path
        d="M16 8.1c-.7-2.2.4-4.4 2.9-5.4M16 7.9c1.7-.9 3.4-1 5.1-.3M16 7.9c-1.7-.8-3.3-.8-4.8.1"
        stroke="#587a62"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}
