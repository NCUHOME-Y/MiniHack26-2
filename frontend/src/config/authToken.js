// 登录 token 的统一读写入口。
// 后端登录接口返回 token，前端把它保存在 localStorage，之后所有需要身份的
// 请求（日记、修改密码、退出登录）都从这里读取，避免各处 key 不一致。
//
// key 默认是 "token"，与 .env.example / docs/journal-api.md 中的约定一致，
// 也可以通过 VITE_AUTH_TOKEN_STORAGE_KEY 修改。
const AUTH_TOKEN_STORAGE_KEY =
  import.meta.env.VITE_AUTH_TOKEN_STORAGE_KEY || 'token'

// 兼容早期版本：登录页曾经把 token 存在 "myToken" 键下。
const LEGACY_AUTH_TOKEN_STORAGE_KEY = 'myToken'

export function getAuthToken() {
  try {
    const token =
      window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_AUTH_TOKEN_STORAGE_KEY)

    return (token || '').trim()
  } catch {
    return ''
  }
}

export function setAuthToken(token) {
  if (!token) {
    clearAuthToken()
    return
  }

  try {
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token)
    // 写入新 key 后清掉旧 key，避免同时存在两份 token。
    // 如果用户把 VITE_AUTH_TOKEN_STORAGE_KEY 配成 myToken，两者相同，不能删除。
    if (LEGACY_AUTH_TOKEN_STORAGE_KEY !== AUTH_TOKEN_STORAGE_KEY) {
      window.localStorage.removeItem(LEGACY_AUTH_TOKEN_STORAGE_KEY)
    }
  } catch {
    // localStorage 不可用时忽略，后续请求会以未登录状态发送。
  }
}

export function clearAuthToken() {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY)
    window.localStorage.removeItem(LEGACY_AUTH_TOKEN_STORAGE_KEY)
  } catch {
    // localStorage 不可用时忽略。
  }
}
