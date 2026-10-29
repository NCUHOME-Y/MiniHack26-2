package main

import (
	"crypto/rand"
	"encoding/hex"
	"fmt"

	"golang.org/x/crypto/bcrypt"
)

// bcrypt 只会处理密码的前 72 字节，超出部分被静默忽略。
// 这里显式拦掉，避免出现"密码后半截根本没参与校验"这种很难察觉的问题。
const maxPasswordBytes = 72

// hashPassword 用 bcrypt 计算密码哈希。
//
// 相比以前"SHA-256 + 全局盐"的做法，这里有两个根本区别：
//  1. 每次调用都会生成一个独立的随机盐，盐和 cost 一起编码在返回的字符串里
//     （形如 $2a$10$...），所以不同用户就算密码相同，哈希也完全不同，
//     而且不需要在数据库里另存盐。
//  2. bcrypt 是故意设计得"慢"的算法：算一次要几十毫秒，正常登录感觉不到，
//     但攻击者想暴力穷举就变得不可行。SHA-256 恰恰相反，GPU 每秒能算几十亿次。
func hashPassword(password string) (string, error) {
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return "", fmt.Errorf("生成密码哈希失败: %w", err)
	}
	return string(hash), nil
}

// checkPasswordHash 校验明文密码和已存储的哈希是否匹配。
// bcrypt 会从 hash 里读出当初用的盐，所以不需要额外传盐。
func checkPasswordHash(hash, password string) bool {
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) == nil
}

// validatePassword 校验密码长度是否在 bcrypt 能完整处理的范围内。
func validatePassword(password string) error {
	if len([]byte(password)) > maxPasswordBytes {
		return ErrPasswordTooLong
	}
	return nil
}

//随机token生成器
func generateToken() (string, error) {
	tokenBytes := make([]byte, 32)
	if _, err := rand.Read(tokenBytes); err != nil {
		return "", fmt.Errorf("生成身份 token 失败: %w", err)
	}
	return hex.EncodeToString(tokenBytes), nil
}
