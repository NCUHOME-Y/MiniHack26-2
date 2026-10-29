import { useState } from 'react'
import {
  ArrowRightIcon,
  BookIcon,
  PlusIcon,
  RefreshIcon,
} from './Icons'
import { JournalArchiveDialog } from './JournalArchiveDialog'
import { JournalEditorDialog } from './JournalEditorDialog'
import { useJournals } from '../hooks/useJournals'
//import { CURRENT_USER } from '../config/user'
import { getSession } from '../config/session'
import { formatJournalDate } from '../utils/time'

function JournalSkeleton() {
  return (
    <div className="journal-skeleton" aria-hidden="true">
      <span className="journal-skeleton__line journal-skeleton__line--short" />
      <span className="journal-skeleton__line" />
      <span className="journal-skeleton__line journal-skeleton__line--medium" />
    </div>
  )
}

function JournalEntryCard({ entry }) {
  return (
    <article className="journal-card">
      <div className="journal-card__meta">
        <time dateTime={entry.date}>{formatJournalDate(entry.date)}</time>
      </div>
      <p className="journal-card__content">{entry.message}</p>
    </article>
  )
}

export function JournalPanel({ onToast, onAvatarClick }) {
  // const { items, total, status, addJournal, reload } = useJournals(3)
  // 用户名只从登录态里取，不再有 "新用户" 这种兜底；
  // 没登录时 App 只会渲染登录页，这里拿不到就显示空，绝不伪造身份
  const username = getSession()?.username ?? ''
  const initial = username ? username.charAt(0).toUpperCase() : ''
  const { items, total, status, addJournal, reload } = useJournals(3);

  const [editorOpen, setEditorOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)

  const openEditor = () => {
    setArchiveOpen(false)
    setEditorOpen(true)
  }

  const handleSave = async (draft) => {
    await addJournal(draft)
    setEditorOpen(false)
    onToast?.('日记已保存', 'success')
  }

  const isLoading = status === 'loading'

  return (
    <aside className="journal-panel" aria-labelledby="journal-heading">
      <div className="journal-profile">
        <div className="journal-avatar" onClick={onAvatarClick} style={{ cursor: 'pointer' }}>
          {initial}
        </div>
        <p className="journal-profile__name">{username}</p>
        <p className="journal-profile__email">{username}@example.com</p>
      </div>

      <button className="journal-write-button" type="button" onClick={openEditor}>
        <PlusIcon />
        写日记
      </button>

      <header className="journal-heading">
        <h2 id="journal-heading">我的日记</h2>
        <button
          className="journal-view-all"
          type="button"
          onClick={() => setArchiveOpen(true)}
        >
          查看全部
          <ArrowRightIcon />
        </button>
      </header>

      <div className="journal-feed" aria-live="polite">
        {isLoading ? (
          <div className="journal-feed__skeletons" aria-label="正在加载日记">
            <JournalSkeleton />
            <JournalSkeleton />
            <JournalSkeleton />
          </div>
        ) : null}

        {status === 'error' ? (
          <div className="journal-state journal-state--error">
            <span className="journal-state__icon" aria-hidden="true">
              <BookIcon />
            </span>
            <strong>日记加载失败</strong>
            <p>请检查后端接口是否已启动。</p>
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
            <strong>还没有日记</strong>
            <p>写下今天的第一笔记录吧。</p>
            <button className="journal-state__button" type="button" onClick={openEditor}>
              <PlusIcon />
              写第一篇
            </button>
          </div>
        ) : null}

        {status === 'success' && items.length > 0
          ? items.map((entry) => (
              <JournalEntryCard
                entry={entry}
                key={`${entry.username}-${entry.date}`}
              />
            ))
          : null}
      </div>

      <footer className="journal-source">
        <span
          className={`journal-source__dot journal-source__dot--${
            status === 'error' ? 'error' : status === 'success' ? 'ready' : 'loading'
          }`}
          aria-hidden="true"
        />
        {status === 'error'
          ? '日记接口未连接'
          : status === 'success'
            ? `SQLite · 共 ${total} 篇日记`
            : '正在同步日记…'}
      </footer>

      <JournalEditorDialog
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        onSave={handleSave}
      />

      <JournalArchiveDialog
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        onWrite={openEditor}
      />
    </aside>
  )
}
