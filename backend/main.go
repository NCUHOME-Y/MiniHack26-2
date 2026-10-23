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

	// 启动前端接口路由
	router.POST("/api/register", registerHandler(auth))
	router.POST("/api/login", loginHandler(auth))
	router.POST("/api/logout", logoutHandler(auth))
	router.PUT("/api/password", changePasswordHandler(auth))
	router.POST("/api/diary-storage", diaryHandler(auth))
	router.POST("/api/diary-read", diaryReadHandler(auth))

	fmt.Println("后端服务启动：http://localhost:8080")
	if err := router.Run(":8080"); err != nil {
		fmt.Println("后端服务启动失败：", err)
	}
}