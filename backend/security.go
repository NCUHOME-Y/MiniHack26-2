package main

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
)

var globalSalt string // 全局盐值
var globalSaltErr error // 全局盐值生成失败的错误信息（这个是后面AI加的，不太知道为什么）

//生成全局盐值
func generateGlobalSalt() (string, error) {
	salt := make([]byte, 32)
	if _, err := rand.Read(salt); err != nil {
		return "", fmt.Errorf("生成全局盐值失败: %w", err)
	}
	return hex.EncodeToString(salt), nil
}

//随机token生成器
func generateToken() (string, error) {
	tokenBytes := make([]byte, 32)
	if _, err := rand.Read(tokenBytes); err != nil {
		return "", fmt.Errorf("生成身份 token 失败: %w", err)
	}
	return hex.EncodeToString(tokenBytes), nil
}

// ensureGlobalSalt 确保全局盐值已经生成（这个是和上面那个AI一起加的，不知道为什么要加）
func ensureGlobalSalt() error {
	if globalSaltErr != nil {
		return globalSaltErr  //在generateGlobalSalt处不应该已经有生成错误的提示了吗
	}
	return nil
}

// hashPassword 用 SHA-256 计算密码和全局盐的哈希值
func hashPassword(password string) string {
	h := sha256.New()
	h.Write([]byte(password + globalSalt))
	return hex.EncodeToString(h.Sum(nil))
}