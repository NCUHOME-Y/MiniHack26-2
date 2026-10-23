package main

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

// registerHandler 处理前端的注册请求。
//
// 接口：POST /api/register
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
			status := http.StatusBadRequest
			if err.Error() == "账号已存在" {
				status = http.StatusConflict
			}
			c.JSON(status, apiResponse{Message: err.Error()})
			return
		}
		c.JSON(http.StatusCreated, apiResponse{Message: "注册成功"})
	}
}

// loginHandler 处理前端的登录请求。
//
// 接口：POST /api/login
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
			c.JSON(http.StatusUnauthorized, apiResponse{Message: err.Error()})
			return
		}
		token, err := auth.CreateToken(request.Username)
		if err != nil {
			c.JSON(http.StatusInternalServerError, apiResponse{Message: err.Error()})
			return
		}
		c.JSON(http.StatusOK, apiResponse{
			Message:  "登录成功",
			Username: request.Username,
			Token:    token,
		})
	}
}

// changePasswordHandler 处理前端的修改密码请求。
//
// 接口：PUT /api/password
// 请求：Authorization: Bearer <token>
//
//	{"username":"账号","old_password":"旧密码","new_password":"新密码","token":"可选"}
//
// 响应：修改结果 JSON；修改密码成功后当前 token 失效
func changePasswordHandler(auth *AuthService) gin.HandlerFunc {
	return func(c *gin.Context) {
		var request changePasswordRequest
		if err := c.ShouldBindJSON(&request); err != nil {
			c.JSON(http.StatusBadRequest, apiResponse{Message: "请求体必须是有效的 JSON"})
			return
		}
		username, err := auth.AuthenticateToken(request.Token)
		if err != nil {
			c.JSON(http.StatusUnauthorized, apiResponse{Message: err.Error()})
			return
		}
		if request.Username != "" && request.Username != username {
			c.JSON(http.StatusUnauthorized, apiResponse{Message: "身份 token 与账号不匹配"})
			return
		}
		if err := auth.ChangePassword(
			username,
			request.OldPassword,
			request.NewPassword,
		); err != nil {
			status := http.StatusBadRequest
			if err.Error() == "用户不存在" {
				status = http.StatusNotFound
			} else if err.Error() == "旧密码错误" {
				status = http.StatusUnauthorized
			}
			c.JSON(status, apiResponse{Message: err.Error()})
			return
		}
		auth.DeleteToken(request.Token)
		c.JSON(http.StatusOK, apiResponse{
			Message:  "密码修改成功",
			Username: username,
		})
	}
}

// logoutHandler 处理退出登录请求。
//
// 接口：POST /api/logout
// 请求头：Authorization: Bearer <token>
func logoutHandler(auth *AuthService) gin.HandlerFunc {
	return func(c *gin.Context) {
		var request logoutRequest
		if err := c.ShouldBindJSON(&request); err != nil {
			c.JSON(http.StatusBadRequest, apiResponse{Message: "请求体必须是有效的 JSON"})
			return
		}
		if _, err := auth.AuthenticateToken(request.Token); err != nil {
			c.JSON(http.StatusUnauthorized, apiResponse{Message: err.Error()})
			return
		}
		auth.DeleteToken(request.Token)
		c.JSON(http.StatusOK, apiResponse{Message: "退出登录成功"})
	}
}

// diaryHandler 保存一篇日记。
//
// 接口：POST /api/diary-storage
// 请求：{"username":"账号","date":"日期","message":"日记内容"}
func diaryHandler(auth *AuthService) gin.HandlerFunc {
	return func(c *gin.Context) {
		var request diaryRequest
		if err := c.ShouldBindJSON(&request); err != nil {
			c.JSON(http.StatusBadRequest, apiResponse{Message: "请求体必须是有效的 JSON"})
			return
		}
		if request.Username == "" || request.Date == "" || request.Message == "" {
			c.JSON(http.StatusBadRequest, apiResponse{Message: "账号、日期和日记内容不能为空"})
			return
		}
		if err := auth.repository.SaveDiary(request.Username, request.Date, request.Message); err != nil {
			status := http.StatusInternalServerError
			if err.Error() == "账号格式无效" {
				status = http.StatusBadRequest
			}
			c.JSON(status, apiResponse{Message: err.Error()})
			return
		}
		c.JSON(http.StatusCreated, apiResponse{Message: "日记保存成功", Username: request.Username})
	}
}

// diaryReadHandler 按写入顺序读取日记。
//
// 接口：POST /api/diary-read
// 请求：{"username":"账号","limit":10}
// 响应：[{"username":"账号","date":"日期","message":"日记内容"}]
func diaryReadHandler(auth *AuthService) gin.HandlerFunc {
	return func(c *gin.Context) {
		var request diaryReadRequest
		if err := c.ShouldBindJSON(&request); err != nil {
			c.JSON(http.StatusBadRequest, apiResponse{Message: "请求体必须是有效的 JSON"})
			return
		}
		if request.Username == "" || request.Limit <= 0 {
			c.JSON(http.StatusBadRequest, apiResponse{Message: "账号不能为空且 limit 必须大于 0"})
			return
		}
		diaries, err := auth.repository.ReadDiary(request.Username, request.Limit)
		if err != nil {
			status := http.StatusInternalServerError
			if err.Error() == "账号格式无效" {
				status = http.StatusBadRequest
			}
			c.JSON(status, apiResponse{Message: err.Error()})
			return
		}
		c.JSON(http.StatusOK, diaries)
	}
}