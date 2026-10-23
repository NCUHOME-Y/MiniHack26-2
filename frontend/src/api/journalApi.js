import { getCurrentUsername } from '../config/user'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')

// 用户名和密码由另一个登录页面提交。
// 登录成功后，把后端返回的 token 保存到 localStorage 即可。
// token 的 key 可以通过 VITE_AUTH_TOKEN_STORAGE_KEY 修改，默认是 "token"。
const AUTH_TOKEN_STORAGE_KEY =
  import.meta.env.VITE_AUTH_TOKEN_STORAGE_KEY || 'token'

// 后端接口按 rowid 正序返回，先取足够多的记录，再由前端按日期倒序显示。
const READ_LIMIT = 1000

// 从 localStorage 读取另一个登录页面保存的 token。
// 没有 token 时返回空对象，请求仍然会带上同源 cookie。
function getAuthHeaders() {
  const token = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)

  if (!token) return {}

  return {
    Authorization: `Bearer ${token}`,
  }
}

export class JournalApiError extends Error {
  constructor(message, options = {}) {
    super(message)
    this.name = 'JournalApiError'
    this.status = options.status ?? 0
    this.code = options.code ?? 'REQUEST_FAILED'
    this.cause = options.cause
  }
}

async function request(path, options = {}) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...getAuthHeaders(),
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error

    throw new JournalApiError('无法连接日记接口，请确认后端服务已启动', {
      code: 'NETWORK_ERROR',
      cause: error,
    })
  }

  const contentType = response.headers.get('content-type') || ''
  let payload = null

  if (contentType.includes('application/json')) {
    try {
      payload = await response.json()
    } catch {
      throw new JournalApiError('日记接口返回了无法解析的数据', {
        status: response.status,
        code: 'INVALID_RESPONSE',
      })
    }
  }

  if (!response.ok) {
    throw new JournalApiError(
      payload?.message || '日记接口请求失败，请稍后重试',
      {
        status: response.status,
        code: payload?.code ?? 'REQUEST_FAILED',
      },
    )
  }

  if (payload === null) {
    throw new JournalApiError('日记接口未返回 JSON 数据，请检查接口地址', {
      status: response.status,
      code: 'INVALID_RESPONSE',
    })
  }

  return payload
}

// 读取当前登录用户的日记。
// 对应后端接口：POST /api/diary-read
// 请求：{"username":"Lena","limit":1000}
// 当前后端必须通过 username 确定日记表，因此这里从共享登录状态读取用户名。
export async function fetchJournals({ signal } = {}) {
  let payload
  const username = getCurrentUsername()

  try {
    payload = await request('/diary-read', {
      method: 'POST',
      body: {
        username,
        limit: READ_LIMIT,
      },
      signal,
    })
  } catch (error) {
    // 新用户第一次打开页面时，后端还没有创建 diary 表。
    // 这种情况应显示空列表，而不是报错。
    if (/no such table/i.test(error.message)) {
      return { items: [], total: 0 }
    }

    throw error
  }

  if (!Array.isArray(payload)) {
    throw new JournalApiError('日记接口应返回数组', {
      code: 'INVALID_RESPONSE',
    })
  }

  const items = payload
    .filter((item) => item && item.date && item.message)
    .map((item) => ({
      username: item.username || username,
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
// 对应后端接口：POST /api/diary-storage
// 请求：{"username":"Lena","date":"2026-10-22","message":"..."}
export async function createJournal({ date, message, signal }) {
  try {
    return await request('/diary-storage', {
      method: 'POST',
      body: {
        username: getCurrentUsername(),
        date,
        message,
      },
      signal,
    })
  } catch (error) {
    // 后端 diary 表使用 date 作为主键，同一天只能保存一篇。
    if (/UNIQUE constraint failed/i.test(error.message)) {
      throw new JournalApiError('这一天已经写过日记了，请选择其他日期', {
        status: 409,
        code: 'DUPLICATE_DATE',
      })
    }

    throw error
  }
}
