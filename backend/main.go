package main

import (
	"fmt"
	"github.com/gin-gonic/gin"
)

func main() {
	auth, err := NewAuthService()
	if err != nil {
		fmt.Println("初始化数据库失败：", err)
		return
	}
	defer auth.Close()
	router := gin.Default() //以默认方式创建一个路由器，默认使用了日志和恢复中间件

	// 公开接口：还没登录的人也要能访问
	api := router.Group("/api")
	api.POST("/register", registerHandler(auth))
	api.POST("/login", loginHandler(auth))

	// 需要登录的接口：统一挂鉴权中间件。
	// 以后新加的接口只要挂在 secured 这个组下就自动受保护，
	// 不会像以前那样"每个 handler 自己判一次"，结果漏掉两个。
	secured := router.Group("/api")
	secured.Use(authRequired(auth))
	secured.POST("/logout", logoutHandler(auth))
	secured.PUT("/password", changePasswordHandler(auth))
	secured.POST("/diary-storage", diaryHandler(auth))
	secured.POST("/diary-read", diaryReadHandler(auth))

	fmt.Println("后端服务启动：http://localhost:8080")
	if err := router.Run(":8080"); err != nil {
		fmt.Println("后端服务启动失败：", err)
	}
}