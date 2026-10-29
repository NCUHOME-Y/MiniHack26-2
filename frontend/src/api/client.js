// token只在这个文件里注入Authorization头
import { getAuthToken } from '../config/authToken'
import { clearSession } from '../config/session'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, options = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = options.status ?? 0
    this.code = options.code ?? 'REQUEST_FAILED'
    this.cause = options.cause
  }
}

// 401——清登录态、回登录页
let unauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

export async function request(path, options = {}) {
  const token = getAuthToken()
  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error

    throw new ApiError('无法连接服务，请确认后端已启动', {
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
      throw new ApiError('接口返回了无法解析的数据', {
        status: response.status,
        code: 'INVALID_RESPONSE',
      })
    }
  }

  // token无效/过期=401，数据库=500（分开处理
  if (response.status === 401) {
    clearSession()
    unauthorizedHandler?.()
    throw new ApiError(payload?.message || '登录已失效，请重新登录', {
      status: 401,
      code: 'UNAUTHORIZED',
    })
  }

  if (!response.ok) {
    throw new ApiError(payload?.message || '请求失败，请稍后重试', {
      status: response.status,
      code: payload?.code ?? 'REQUEST_FAILED',
    })
  }

  return payload
}
