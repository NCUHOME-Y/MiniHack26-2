package main

// User 表示一个用户
type User struct {
	Username     string
	PasswordHash string
}

// authToken 表示一个身份 token
type authToken struct {
	usertoken string
}

// registerRequest 是注册接口预留的请求数据结构
type registerRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

// loginRequest 是登录接口预留的请求数据结构
type loginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

// changePasswordRequest 是修改密码接口的请求数据结构。
// 只需要新旧密码：是谁、用的是哪个 token，都从 Authorization 头里来。
type changePasswordRequest struct {
	OldPassword string `json:"old_password"`
	NewPassword string `json:"new_password"`
}

// logoutRequest 已经不需要了：退出登录只认 Authorization 头，没有请求体。

// diaryRequest 是保存日记接口的请求数据结构。
// 没有 username：日记属于谁由 token 决定，客户端说了不算。
type diaryRequest struct {
	Date    string `json:"date"`
	Message string `json:"message"`
}

// diaryReadRequest 是读取日记接口的请求数据结构。
// 同样没有 username：只能读自己的日记。
type diaryReadRequest struct {
	Limit int `json:"limit"`
}

// Diary 表示一篇日记
type Diary struct {
	Username string `json:"username"`
	Date     string `json:"date"`
	Message  string `json:"message"`
}

// apiResponse 是 API 响应的通用的JSON格式
type apiResponse struct {
	Message  string `json:"message"`
	Username string `json:"username,omitempty"`
	Token    string `json:"token,omitempty"`
}