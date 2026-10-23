// 右上角展示用的用户资料。
// 真正的登录由另一个页面负责；登录页面把用户名写入 localStorage，
// 这个页面再读取它并传给后端日记接口。
const DEFAULT_USERNAME = 'Lena'

// 默认从 localStorage 的 "username" 读取。
// 如果登录页面使用了其他 key，可以通过 VITE_USERNAME_STORAGE_KEY 修改。
const USERNAME_STORAGE_KEY =
  import.meta.env.VITE_USERNAME_STORAGE_KEY || 'username'

export const CURRENT_USER = {
  name: 'Lena',
  email: 'lena@example.com',
  initial: 'L',
}

// 当前后端要求日记接口在请求体中携带 username。
// 用户名由登录页面提供；没有登录信息时使用默认值，方便本地调试。
export function getCurrentUsername() {
  try {
    const savedUsername = window.localStorage.getItem(USERNAME_STORAGE_KEY)

    if (savedUsername && savedUsername.trim()) {
      return savedUsername.trim()
    }
  } catch {
    // localStorage 不可用时使用默认用户名。
  }

  return DEFAULT_USERNAME
}
