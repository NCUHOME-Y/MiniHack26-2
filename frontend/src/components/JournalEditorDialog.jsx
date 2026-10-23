import { useEffect, useState } from 'react'
import { Modal } from './Modal'
import { formatDateInput } from '../utils/time'

const MAX_CONTENT_LENGTH = 500

export function JournalEditorDialog({ open, onClose, onSave }) {
  const [date, setDate] = useState(() => formatDateInput())
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const today = formatDateInput()

  useEffect(() => {
    if (!open) return

    setDate(today)
    setMessage('')
    setError('')
    setSaving(false)
  }, [open, today])

  const handleClose = () => {
    if (!saving) onClose()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (saving) return

    const trimmedMessage = message.trim()

    if (!date) {
      setError('请选择日记日期')
      return
    }

    if (date > today) {
      setError('不能记录未来日期的日记')
      return
    }

    if (!trimmedMessage) {
      setError('写点什么再保存吧')
      return
    }

    if (trimmedMessage.length > MAX_CONTENT_LENGTH) {
      setError(`日记内容不能超过 ${MAX_CONTENT_LENGTH} 个字`)
      return
    }

    setSaving(true)
    setError('')

    try {
      await onSave({ date, message: trimmedMessage })
    } catch (saveError) {
      setError(saveError?.message || '日记保存失败，请稍后重试')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      titleId="journal-editor-title"
      eyebrow="NEW ENTRY"
      title="写日记"
      className="journal-editor-modal"
      footer={
        <>
          <span className="modal-footer__hint">保存后同步到日记列表</span>
          <div className="modal-footer__actions">
            <button
              className="dialog-button dialog-button--ghost"
              type="button"
              onClick={handleClose}
              disabled={saving}
            >
              取消
            </button>
            <button
              className="dialog-button dialog-button--primary"
              type="submit"
              form="journal-editor-form"
              disabled={saving}
            >
              {saving ? '保存中…' : '保存日记'}
            </button>
          </div>
        </>
      }
    >
      <form id="journal-editor-form" className="journal-form" onSubmit={handleSubmit} noValidate>
        <div className="form-field form-field--date">
          <label className="form-label" htmlFor="journal-date">
            日期
          </label>
          <input
            id="journal-date"
            className="form-control"
            type="date"
            value={date}
            max={today}
            disabled={saving}
            onChange={(event) => setDate(event.target.value)}
          />
        </div>

        <div className="form-field">
          <div className="form-label-row">
            <label className="form-label" htmlFor="journal-content">
              今天发生了什么？
            </label>
            <span
              className={`form-counter${
                message.length >= MAX_CONTENT_LENGTH ? ' is-full' : ''
              }`}
            >
              {message.length} / {MAX_CONTENT_LENGTH}
            </span>
          </div>
          <textarea
            id="journal-content"
            className="form-control form-textarea"
            data-autofocus
            rows={7}
            maxLength={MAX_CONTENT_LENGTH}
            placeholder="记录今天的状态、收获，或者一件值得记住的小事…"
            value={message}
            disabled={saving}
            onChange={(event) => setMessage(event.target.value)}
          />
        </div>

        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  )
}
