package main

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
)

// respondError 统一错误响应。
// 5xx 不把内部细节吐给客户端——数据库报错、表名、SQL 片段都属于不该外泄的信息，
// 只回一句通用文案；详细原因已经由 fmt.Println 打进服务端日志了。
func respondError(c *gin.Context, status int, err error) {
	message := err.Error()
	if status >= http.StatusInternalServerError {
		message = "服务内部错误，请稍后重试"
	}
	c.JSON(status, apiResponse{Message: message})
}

// registerHandler 处理前端的注册请求
// 接口：POST /api/register（公开）
// 请求：{"username":"账号","password":"密码"}
// 响应：注册结果 JSON，不返回 token
func registerHandler(auth *AuthService) gin.HandlerFunc {
	return func(c *gin.Context) {
		var request registerRequest
		if err := c.ShouldBindJSON(&request); err != nil {
			c.JSON(http.StatusBadRequest, apiResponse{Message: "请求体必须是有效的 JSON"})
			return
		}
		if err := auth.Register(request.Username, request.Password); err != nil {
			// 默认按"服务端故障"处理，只有明确是客户端传错了才降级成 4xx。
			// 反过来的写法（默认 400）会把数据库故障也说成"你请求错了"，很难排查。
			status := http.StatusInternalServerError
			switch {
			case errors.Is(err, ErrAccountExists):
				status = http.StatusConflict
			case errors.Is(err, ErrEmptyCredential), errors.Is(err, ErrInvalidUsername), errors.Is(err, ErrPasswordTooLong):
				status = http.StatusBadRequest
			}
			respondError(c, status, err)
			return
		}
		c.JSON(http.StatusCreated, apiResponse{Message: "注册成功"})
	}
}

// loginHandler 处理前端的登录请求
// 接口：POST /api/login（公开）
// 请求：{"username":"账号","password":"密码"}
// 响应：登录结果 JSON，包含身份 token。
func loginHandler(auth *AuthService) gin.HandlerFunc {
	return func(c *gin.Context) {
		var request loginRequest
		if err := c.ShouldBindJSON(&request); err != nil {
			c.JSON(http.StatusBadRequest, apiResponse{Message: "请求体必须是有效的 JSON"})
			return
		}
		if err := auth.Login(request.Username, request.Password); err != nil {
			// 账号或密码不对是 401（你没资格），请求体不完整是 400，
			// 数据库出错必须落到 500——否则库一抖，前端会把所有人当成"密码错误"踢出去。
			status := http.StatusInternalServerError
			switch {
			case errors.Is(err, ErrAccountNotExist), errors.Is(err, ErrPasswordMismatch):
				status = http.StatusUnauthorized
			case errors.Is(err, ErrEmptyCredential):
				status = http.StatusBadRequest
			}
			respondError(c, status, err)
			return
		}
		token, err := auth.CreateToken(request.Username)
		if err != nil {
			respondError(c, http.StatusInternalServerError, err)
			return
		}
		c.JSON(http.StatusOK, apiResponse{
			Message:  "登录成功",
			Username: request.Username,
			Token:    token,
		})
	}
}

// changePasswordHandler 处理前端的修改密码请求
// 接口：PUT /api/password（需要登录）
// 请求：{"old_password":"旧密码","new_password":"新密码"}
// 响应：修改结果 JSON；修改密码成功后当前 token 失效
func changePasswordHandler(auth *AuthService) gin.HandlerFunc {
	return func(c *gin.Context) {
		var request changePasswordRequest
		if err := c.ShouldBindJSON(&request); err != nil {
			c.JSON(http.StatusBadRequest, apiResponse{Message: "请求体必须是有效的 JSON"})
			return
		}

		// 是谁、用的是哪个 token，都由中间件验过票后写进 context，这里直接取。
		username := c.GetString(ctxUsername)
		token := c.GetString(ctxToken)

		if err := auth.ChangePassword(username, request.OldPassword, request.NewPassword); err != nil {
			// 默认 500（服务端故障），只有下面这几种"确实是你传错了"才降级。
			status := http.StatusInternalServerError
			switch {
			case errors.Is(err, ErrWrongPassword):
				status = http.StatusUnauthorized
			case errors.Is(err, ErrUserNotFound):
				status = http.StatusNotFound
			case errors.Is(err, ErrEmptyPassword), errors.Is(err, ErrPasswordTooLong):
				status = http.StatusBadRequest
			}
			respondError(c, status, err)
			return
		}

		// 改完密码让当前 token 立刻失效，强制重新登录
		auth.DeleteToken(token)
		c.JSON(http.StatusOK, apiResponse{
			Message:  "密码修改成功",
			Username: username,
		})
	}
}

// logoutHandler 处理退出登录请求
// 接口：POST /api/logout（需要登录）
// 不需要请求体：token 就在 Authorization 头里，中间件也已经校验过了。
func logoutHandler(auth *AuthService) gin.HandlerFunc {
	return func(c *gin.Context) {
		auth.DeleteToken(c.GetString(ctxToken))
		c.JSON(http.StatusOK, apiResponse{Message: "退出登录成功"})
	}
}

// diaryHandler 保存一篇日记
// 接口：POST /api/diary-storage（需要登录）
// 请求：{"date":"日期","message":"日记内容"}
// 响应：保存结果 JSON
func diaryHandler(auth *AuthService) gin.HandlerFunc {
	return func(c *gin.Context) {
		var request diaryRequest
		if err := c.ShouldBindJSON(&request); err != nil {
			c.JSON(http.StatusBadRequest, apiResponse{Message: "请求体必须是有效的 JSON"})
			return
		}
		if request.Date == "" || request.Message == "" {
			c.JSON(http.StatusBadRequest, apiResponse{Message: "日期和日记内容不能为空"})
			return
		}

		// 这篇日记属于谁，由 token 决定，客户端在请求体里写什么都不算数。
		username := c.GetString(ctxUsername)

		if err := auth.SaveDiary(username, request.Date, request.Message); err != nil {
			// 账号格式无效是请求方的问题（400）；数据库出错才算服务端问题（500）。
			status := http.StatusInternalServerError
			if errors.Is(err, ErrInvalidUsername) {
				status = http.StatusBadRequest
			}
			respondError(c, status, err)
			return
		}
		c.JSON(http.StatusCreated, apiResponse{Message: "日记保存成功", Username: username})
	}
}

// diaryReadHandler 按写入顺序读取日记
// 接口：POST /api/diary-read（需要登录）
// 请求：{"limit":10}
// 响应：[{"username":"账号","date":"日期","message":"日记内容"}]
func diaryReadHandler(auth *AuthService) gin.HandlerFunc {
	return func(c *gin.Context) {
		var request diaryReadRequest
		if err := c.ShouldBindJSON(&request); err != nil {
			c.JSON(http.StatusBadRequest, apiResponse{Message: "请求体必须是有效的 JSON"})
			return
		}
		if request.Limit <= 0 {
			c.JSON(http.StatusBadRequest, apiResponse{Message: "limit 必须大于 0"})
			return
		}

		// 只能读自己的日记：用户名来自 token，请求体里已经没有这个字段了。
		username := c.GetString(ctxUsername)

		diaries, err := auth.ReadDiary(username, request.Limit)
		if err != nil {
			status := http.StatusInternalServerError
			if errors.Is(err, ErrInvalidUsername) {
				status = http.StatusBadRequest
			}
			respondError(c, status, err)
			return
		}
		c.JSON(http.StatusOK, diaries)
	}
}
