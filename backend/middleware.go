package main

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

// 存进 gin context 的键名。用常量而不是裸字符串，避免两边写错字导致取不到值。
const (
	ctxUsername = "auth_username"
	ctxToken    = "auth_token"
)

// authRequired 是鉴权中间件：只认 Authorization: Bearer <token>，不认请求体里的任何东西。
// 校验失败直接返回 401 并中断，后面的业务 handler 根本不会被调用。
//
// 这就是"刷卡机"：装一次，所有挂在它后面的接口都自动受保护。
func authRequired(auth *AuthService) gin.HandlerFunc {
	return func(c *gin.Context) {
		token, ok := bearerToken(c.GetHeader("Authorization"))
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, apiResponse{Message: "缺少身份 token"})
			return
		}

		username, err := auth.AuthenticateToken(token)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, apiResponse{Message: "身份 token 无效"})
			return
		}

		// 把校验过的身份写进 context，后面的 handler 只从这里取，不再读请求体。
		c.Set(ctxUsername, username)
		c.Set(ctxToken, token)
		c.Next()
	}
}

// bearerToken 从 "Bearer xxx" 这种格式里取出 xxx。
// 第二个返回值表示格式对不对，格式不对就当没带 token。
func bearerToken(header string) (string, bool) {
	const prefix = "Bearer "

	if len(header) <= len(prefix) {
		return "", false
	}
	// 用 EqualFold 忽略大小写，"bearer xxx" 也能认
	if !strings.EqualFold(header[:len(prefix)], prefix) {
		return "", false
	}

	token := strings.TrimSpace(header[len(prefix):])
	if token == "" {
		return "", false
	}
	return token, true
}
