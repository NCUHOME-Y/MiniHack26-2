package main

import (
	"fmt"
	"sync"
)

// CheckPassword 校验密码是否正确
func (u *User) CheckPassword(password string) bool {
	return hashPassword(password) == u.PasswordHash
}

// AuthService 封装用户信息
type AuthService struct {
	repository UserRepository
	close      func() error
	tokenMu    sync.RWMutex
	tokens     map[string]authToken
}

// NewAuthService 创建用户信息库，供注册、登录和修改密码使用
func NewAuthService() (*AuthService, error) {
	repository, err := NewSQLiteUserRepository("TomatoClockDate.db")
	if err != nil {
		return nil, err
	}
	return &AuthService{
		repository: repository,
		close:      repository.Close,
		tokens:     make(map[string]authToken),
	}, nil
}

// Close 关闭数据库连接
func (s *AuthService) Close() error {
	return s.close()
}

// Register 注册一个新用户
func (s *AuthService) Register(username, password string) error {
	if username == "" || password == "" {
		err := fmt.Errorf("账号或密码不能为空")
		fmt.Println("注册失败，", err)
		return err
	}
	if err := ensureGlobalSalt(); err != nil {
		fmt.Println("注册失败，", err)
		return err
	}
	user := User{
		Username:     username,
		PasswordHash: hashPassword(password),
	}
	if err := s.repository.Create(user); err != nil {
		fmt.Println("注册失败，", err)
		return err
	}
	fmt.Println("注册成功！请登录后修改密码。")
	return nil
}

// Login 校验账号密码
func (s *AuthService) Login(username, password string) error {
	if username == "" || password == "" {
		err := fmt.Errorf("账号或密码不能为空")
		fmt.Println("登录失败，", err)
		return err
	}

	user, exists, err := s.repository.FindByUsername(username)
	if err != nil {
		fmt.Println("登录失败，", err)
		return err
	}
	if !exists {
		err := fmt.Errorf("账号不存在")
		fmt.Println("登录失败，", err)
		return err
	}
	if !user.CheckPassword(password) {
		err := fmt.Errorf("密码错误")
		fmt.Println("登录失败，", err)
		return err
	}

	fmt.Println("登录成功！")
	return nil
}

// CreateToken 为登录成功的用户创建临时 token。
func (s *AuthService) CreateToken(username string) (string, error) {
	if _, exists, err := s.repository.FindByUsername(username); err != nil {
		return "", err
	} else if !exists {
		return "", fmt.Errorf("用户不存在")
	}
	token, err := generateToken()
	if err != nil {
		return "", err
	}
	s.tokenMu.Lock()
	s.tokens[token] = authToken{usertoken: username}
	s.tokenMu.Unlock()
	return token, nil
}

// DeleteToken 使登录 token 立即失效。
func (s *AuthService) DeleteToken(token string) {
	s.tokenMu.Lock()
	delete(s.tokens, token)
	s.tokenMu.Unlock()
}

// AuthenticateToken 校验 token 并返回对应的用户名。
func (s *AuthService) AuthenticateToken(token string) (string, error) {
	if token == "" {
		return "", fmt.Errorf("身份 token 不能为空")
	}

	s.tokenMu.RLock()
	auth, exists := s.tokens[token]
	s.tokenMu.RUnlock()
	if !exists {
		return "", fmt.Errorf("身份 token 无效")
	}
	return auth.usertoken, nil
}

// SetPassword 修改用户密码
func (s *AuthService) SetPassword(username, password string) error {
	if password == "" {
		return fmt.Errorf("密码不能为空")
	}
	user, exists, err := s.repository.FindByUsername(username)
	if err != nil {
		return err
	}
	if !exists {
		return fmt.Errorf("用户不存在")
	}
	if err := ensureGlobalSalt(); err != nil {
		return err
	}
	user.PasswordHash = hashPassword(password)
	return s.repository.Update(user)
}

// ChangePassword 校验旧密码后修改用户密码。
func (s *AuthService) ChangePassword(username, oldPassword, newPassword string) error {
	user, exists, err := s.repository.FindByUsername(username)
	if err != nil {
		return err
	}
	if !exists {
		return fmt.Errorf("用户不存在")
	}
	if !user.CheckPassword(oldPassword) {
		return fmt.Errorf("旧密码错误")
	}
	return s.SetPassword(username, newPassword)
}