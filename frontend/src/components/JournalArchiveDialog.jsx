import { BookIcon, PlusIcon, RefreshIcon } from './Icons'
import { Modal } from './Modal'
import { useJournals } from '../hooks/useJournals'
import { formatJournalDate } from '../utils/time'

export function JournalArchiveDialog({ open, onClose, onWrite }) {
  const { items, total, status, reload } = useJournals(100, { enabled: open })
  const isLoading = status === 'loading' || status === 'idle'

  return (
    <Modal
      open={open}
      onClose={onClose}
      titleId="journal-archive-title"
      eyebrow="JOURNAL ARCHIVE"
      title="全部日记"
      className="journal-archive-modal"
      footer={
        <>
          <span className="modal-footer__hint">
            {status === 'error'
              ? '日记接口未连接'
              : status === 'success'
                ? total > items.length
                  ? `共 ${total} 篇 · 显示最近 ${items.length} 篇`
                  : `共 ${total} 篇日记`
                : '日记数据来自数据库'}
          </span>
          <div className="modal-footer__actions">
            <button
              className="dialog-button dialog-button--primary dialog-button--with-icon"
              type="button"
              onClick={onWrite}
            >
              <PlusIcon />
              写日记
            </button>
          </div>
        </>
      }
    >
      {isLoading ? (
        <div className="archive-list" aria-label="正在加载全部日记">
          {[0, 1, 2, 3].map((index) => (
            <div className="archive-skeleton" key={index} aria-hidden="true">
              <span className="journal-skeleton__line journal-skeleton__line--short" />
              <span className="journal-skeleton__line" />
              <span className="journal-skeleton__line journal-skeleton__line--medium" />
            </div>
          ))}
        </div>
      ) : null}

      {status === 'error' ? (
        <div className="journal-state journal-state--error">
          <span className="journal-state__icon" aria-hidden="true">
            <BookIcon />
          </span>
          <strong>全部日记加载失败</strong>
          <p>请检查后端日记接口是否可用，然后重试。</p>
          <button
            className="journal-state__button"
            type="button"
            onClick={() => reload()}
          >
            <RefreshIcon />
            重新加载
          </button>
        </div>
      ) : null}

      {status === 'success' && items.length === 0 ? (
        <div className="journal-state">
          <span className="journal-state__icon" aria-hidden="true">
            <BookIcon />
          </span>
          <strong>还没有写过日记</strong>
          <p>从今天开始，记下每一次专注后的心情。</p>
          <button
            className="journal-state__button"
            type="button"
            onClick={onWrite}
          >
            <PlusIcon />
            写第一篇
          </button>
        </div>
      ) : null}

      {status === 'success' && items.length > 0 ? (
        <div className="archive-list">
          {items.map((entry) => (
            <article
              className="archive-entry"
              key={`${entry.username}-${entry.date}`}
            >
              <div className="journal-card__meta">
                <time dateTime={entry.date}>{formatJournalDate(entry.date)}</time>
              </div>
              <p className="archive-entry__content">{entry.message}</p>
            </article>
          ))}
        </div>
      ) : null}
    </Modal>
  )
}
