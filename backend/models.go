package main

// User 表示一个用户
type User struct {
	Username     string
	PasswordHash string
}

type authToken struct {
	username string
}

// registerRequest 是注册接口预留的请求数据结构。
type registerRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

// loginRequest 是登录接口预留的请求数据结构。
type loginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

// changePasswordRequest 是修改密码接口预留的请求数据结构。
type changePasswordRequest struct {
	Username    string `json:"username"`
	OldPassword string `json:"old_password"`
	NewPassword string `json:"new_password"`
	Token       string `json:"token"`
}

type logoutRequest struct {
	Token string `json:"token"`
}

type diaryRequest struct {
	Username string `json:"username"`
	Date     string `json:"date"`
	Message  string `json:"message"`
}

type diaryReadRequest struct {
	Username string `json:"username"`
	Limit    int    `json:"limit"`
}

type Diary struct {
	Username string `json:"username"`
	Date     string `json:"date"`
	Message  string `json:"message"`
}

type apiResponse struct {
	Message  string `json:"message"`
	Username string `json:"username,omitempty"`
	Token    string `json:"token,omitempty"`
}