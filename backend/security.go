package main

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
)

var globalSalt string
var globalSaltErr error

func generateGlobalSalt() (string, error) {
	salt := make([]byte, 32)
	if _, err := rand.Read(salt); err != nil {
		return "", fmt.Errorf("生成全局盐值失败: %w", err)
	}
	return hex.EncodeToString(salt), nil
}

func generateToken() (string, error) {
	tokenBytes := make([]byte, 32)
	if _, err := rand.Read(tokenBytes); err != nil {
		return "", fmt.Errorf("生成身份 token 失败: %w", err)
	}
	return hex.EncodeToString(tokenBytes), nil
}

func ensureGlobalSalt() error {
	if globalSaltErr != nil {
		return globalSaltErr
	}
	return nil
}

// hashPassword 用 SHA-256 计算密码和全局盐的哈希值
func hashPassword(password string) string {
	h := sha256.New()
	h.Write([]byte(password + globalSalt))
	return hex.EncodeToString(h.Sum(nil))
}