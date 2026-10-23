import { useEffect, useRef } from 'react'
import { CloseIcon } from './Icons'

export function Modal({
  open,
  onClose,
  titleId,
  eyebrow,
  title,
  className = '',
  footer,
  children,
}) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return undefined

    if (open) {
      if (!dialog.open) dialog.showModal()
      document.body.classList.add('has-modal')

      const frame = window.requestAnimationFrame(() => {
        dialog.querySelector('[data-autofocus]')?.focus()
      })

      return () => {
        window.cancelAnimationFrame(frame)
        document.body.classList.remove('has-modal')
      }
    }

    if (dialog.open) dialog.close()
    return undefined
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className={`journal-modal ${className}`.trim()}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      {open ? (
        <div className="modal-surface">
          <header className="modal-header">
            <div className="modal-header__copy">
              {eyebrow ? <span className="modal-header__eyebrow">{eyebrow}</span> : null}
              <h2 id={titleId}>{title}</h2>
            </div>
            <button
              className="modal-close"
              type="button"
              aria-label="关闭"
              onClick={onClose}
            >
              <CloseIcon />
            </button>
          </header>

          <div className="modal-body">{children}</div>

          {footer ? <footer className="modal-footer">{footer}</footer> : null}
        </div>
      ) : null}
    </dialog>
  )
}
