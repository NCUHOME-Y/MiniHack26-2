import { request, ApiError as JournalApiError } from './client'

// 日记接口复用 client 发请求：token 只在那一个地方注入 Authorization 头，
// 这里只负责拼业务参数，不再自己 fetch、不再自己带 token。
// ApiError 换个名字对外暴露，错误信息格式与以前保持一致。
export { JournalApiError }

// 后端接口按 id 正序返回，先取足够多的记录，再由前端按日期倒序显示。
const READ_LIMIT = 1000

// 读取当前登录用户的日记。
// 对应后端接口：POST /api/diary-read（需要登录）
// 请求：{"limit":1000}
// 请求体里不出现 username：日记属于谁由 Authorization 头里的 token 决定。
export async function fetchJournals({ signal } = {}) {
  // 不再需要 "no such table" 的特判：所有用户共用一张固定表，建库时就已存在。
  const payload = await request('/diary-read', {
    method: 'POST',
    body: {
      limit: READ_LIMIT,
    },
    signal,
  })

  if (!Array.isArray(payload)) {
    throw new JournalApiError('日记接口应返回数组', {
      code: 'INVALID_RESPONSE',
    })
  }

  const items = payload
    .filter((item) => item && item.date && item.message)
    .map((item) => ({
      username: item.username,
      date: item.date,
      message: item.message,
    }))
    .sort((first, second) => second.date.localeCompare(first.date))

  return {
    items,
    total: items.length,
  }
}

// 新增日记。
// 对应后端接口：POST /api/diary-storage（需要登录）
// 请求：{"date":"2026-10-22","message":"..."}
// 同样不带 username：后端用 UNIQUE(user_id, date) + 覆盖写保证同一天只有一篇。
export async function createJournal({ date, message, signal }) {
  // "同一天只有一篇"由数据库 UNIQUE(user_id, date) + 覆盖写保证，
  // 前端不再用 if 判断，也不再靠错误信息猜冲突。
  return await request('/diary-storage', {
    method: 'POST',
    body: {
      date,
      message,
    },
    signal,
  })
}
