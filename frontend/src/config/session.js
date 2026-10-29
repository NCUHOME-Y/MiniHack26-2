import { getAuthToken, setAuthToken, clearAuthToken } from './authToken'

const USERNAME_STORAGE_KEY = 'username'

// 返回 { token, username },未登录一律返回 null
export function getSession() {
  const token = getAuthToken()
  if (!token) return null

  try {
    const username = (window.localStorage.getItem(USERNAME_STORAGE_KEY) || '').trim()
    return username ? { token, username } : null
  } catch {
    return null
  }
}

// 登录成功后调用：token 由 authToken 统一保存,用户名只用于界面显示
export function saveSession({ token, username }) {
  setAuthToken(token)
  try {
    window.localStorage.setItem(USERNAME_STORAGE_KEY, username)
  } catch {
    // localStorage 不可用时忽略：刷新后会因为拿不到 session 而回到登录页
  }
}

// 退出登录 / 401 / 改密成功后调用
export function clearSession() {
  clearAuthToken()
  try {
    window.localStorage.removeItem(USERNAME_STORAGE_KEY)
  } catch {}
}
