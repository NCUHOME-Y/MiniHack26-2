package main

import (
	"errors"
	"fmt"
	"sync"
)

// 把错误定义成固定的变量，调用方用 errors.Is 判断。
// 以前是拿 err.Error() == "用户不存在" 这种字符串比较，改一个字就悄悄失效了。
//
// 分成两类的意义：handler 靠它区分"客户端传错了"和"服务端出故障了"，
// 前者返回 4xx，后者必须返回 5xx，不能混在一起。
var (
	// 客户端问题
	ErrInvalidUsername  = errors.New("账号格式无效")
	ErrAccountExists    = errors.New("账号已存在")
	ErrEmptyCredential  = errors.New("账号或密码不能为空")
	ErrEmptyPassword    = errors.New("密码不能为空")
	ErrPasswordTooLong  = errors.New("密码过长（最多 72 字节）")
	ErrAccountNotExist  = errors.New("账号不存在")
	ErrPasswordMismatch = errors.New("密码错误")
	ErrUserNotFound     = errors.New("用户不存在")
	ErrWrongPassword    = errors.New("旧密码错误")
)

// CheckPassword 校验密码是否正确。
// 具体怎么比对交给 bcrypt：它会从存下来的哈希里读出当初用的盐。
func (u *User) CheckPassword(password string) bool {
	return checkPasswordHash(u.PasswordHash, password)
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
		fmt.Println("注册失败，", ErrEmptyCredential)
		return ErrEmptyCredential
	}
	if err := validatePassword(password); err != nil {
		fmt.Println("注册失败，", err)
		return err
	}
	passwordHash, err := hashPassword(password)
	if err != nil {
		fmt.Println("注册失败，", err)
		return err
	}
	user := User{
		Username:     username,
		PasswordHash: passwordHash,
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
		fmt.Println("登录失败，", ErrEmptyCredential)
		return ErrEmptyCredential
	}

	user, exists, err := s.repository.FindByUsername(username)
	if err != nil {
		fmt.Println("登录失败，", err)
		return err
	}
	if !exists {
		fmt.Println("登录失败，", ErrAccountNotExist)
		return ErrAccountNotExist
	}
	if !user.CheckPassword(password) {
		fmt.Println("登录失败，", ErrPasswordMismatch)
		return ErrPasswordMismatch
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
		return ErrEmptyPassword
	}
	if err := validatePassword(password); err != nil {
		return err
	}
	user, exists, err := s.repository.FindByUsername(username)
	if err != nil {
		return err
	}
	if !exists {
		return ErrUserNotFound
	}
	passwordHash, err := hashPassword(password)
	if err != nil {
		return err
	}
	user.PasswordHash = passwordHash
	return s.repository.Update(user)
}

// ChangePassword 校验旧密码后修改用户密码。
func (s *AuthService) ChangePassword(username, oldPassword, newPassword string) error {
	user, exists, err := s.repository.FindByUsername(username)
	if err != nil {
		return err
	}
	if !exists {
		return ErrUserNotFound
	}
	if !user.CheckPassword(oldPassword) {
		return ErrWrongPassword
	}
	return s.SetPassword(username, newPassword)
}

// SaveDiary 保存日记。
// 加这一层包装是为了让 handler 拿不到 repository——身份只能从 token 来，
// 没有别的入口可以绕过鉴权。
func (s *AuthService) SaveDiary(username, date, message string) error {
	return s.repository.SaveDiary(username, date, message)
}

// ReadDiary 读取日记
func (s *AuthService) ReadDiary(username string, limit int) ([]Diary, error) {
	return s.repository.ReadDiary(username, limit)
}