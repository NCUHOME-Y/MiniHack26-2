package main

import (
	"crypto/rand"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"fmt"
	"net/http"
	"regexp"
	"sync"

	"github.com/gin-gonic/gin"
	_ "modernc.org/sqlite"
)

// User 表示一个用户
type User struct {
	Username     string
	PasswordHash string
}

// UserRepository 定义用户数据的存取操作
type UserRepository interface {
	FindByUsername(username string) (User, bool, error)
	Create(user User) error
	Update(user User) error
	SaveDiary(username, date, message string) error
	ReadDiary(username string, limit int) ([]Diary, error)
}

// SQLiteUserRepository 使用 SQLite 保存用户数据
type SQLiteUserRepository struct {
	db *sql.DB
}

func NewSQLiteUserRepository(path string) (*SQLiteUserRepository, error) {
	db, err := sql.Open("sqlite", path)
	if err != nil {
		return nil, err
	}
	repository := &SQLiteUserRepository{db: db}
	_, err = db.Exec(`
		CREATE TABLE IF NOT EXISTS users (
			username TEXT PRIMARY KEY,
			password_hash TEXT NOT NULL
		);
		CREATE TABLE IF NOT EXISTS settings (
			key TEXT PRIMARY KEY,
			value TEXT NOT NULL
		);
	`)
	if err != nil {
		db.Close()
		return nil, err
	}
	var salt string
	err = db.QueryRow("SELECT value FROM settings WHERE key = 'global_salt'").Scan(&salt)
	if err == sql.ErrNoRows {
		salt, err = generateGlobalSalt()
		if err == nil {
			_, err = db.Exec("INSERT INTO settings (key, value) VALUES ('global_salt', ?)", salt)
		}
	}
	if err != nil {
		db.Close()
		return nil, err
	}
	globalSalt = salt
	globalSaltErr = nil
	return repository, nil
}

func (r *SQLiteUserRepository) FindByUsername(username string) (User, bool, error) {
	var user User
	err := r.db.QueryRow(
		"SELECT username, password_hash FROM users WHERE username = ?",
		username,
	).Scan(&user.Username, &user.PasswordHash)
	if err == sql.ErrNoRows {
		return User{}, false, nil
	}
	if err != nil {
		return User{}, false, err
	}
	return user, true, nil
}

func (r *SQLiteUserRepository) Create(user User) error {
	_, exists, err := r.FindByUsername(user.Username)
	if err != nil {
		return err
	}
	if exists {
		return fmt.Errorf("账号已存在")
	}
	_, err = r.db.Exec(
		"INSERT INTO users (username, password_hash) VALUES (?, ?)",
		user.Username,
		user.PasswordHash,
	)
	return err
}

func (r *SQLiteUserRepository) Update(user User) error {
	result, err := r.db.Exec(
		"UPDATE users SET password_hash = ? WHERE username = ?",
		user.PasswordHash,
		user.Username,
	)
	if err != nil {
		return err
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return fmt.Errorf("用户不存在")
	}
	return nil
}

var diaryUsernamePattern = regexp.MustCompile(`^[A-Za-z_][A-Za-z0-9_]*$`)

func (r *SQLiteUserRepository) SaveDiary(username, date, message string) error {
	if !diaryUsernamePattern.MatchString(username) {
		return fmt.Errorf("账号格式无效")
	}
	tableName := username + "_diary"
	_, err := r.db.Exec(fmt.Sprintf(`
		CREATE TABLE IF NOT EXISTS "%s" (
			date TEXT PRIMARY KEY,
			message TEXT NOT NULL
		)`, tableName))
	if err != nil {
		return err
	}
	_, err = r.db.Exec(
		fmt.Sprintf(`INSERT INTO "%s" (date, message) VALUES (?, ?)`, tableName),
		date,
		message,
	)
	return err
}

func (r *SQLiteUserRepository) ReadDiary(username string, limit int) ([]Diary, error) {
	if !diaryUsernamePattern.MatchString(username) {
		return nil, fmt.Errorf("账号格式无效")
	}
	tableName := username + "_diary"
	rows, err := r.db.Query(
		fmt.Sprintf(`SELECT date, message FROM "%s" ORDER BY rowid LIMIT ?`, tableName),
		limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	diaries := make([]Diary, 0)
	for rows.Next() {
		var diary Diary
		if err := rows.Scan(&diary.Date, &diary.Message); err != nil {
			return nil, err
		}
		diary.Username = username
		diaries = append(diaries, diary)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return diaries, nil
}

func (r *SQLiteUserRepository) Close() error {
	return r.db.Close()
}

var globalSalt string
var globalSaltErr error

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

type authToken struct {
	username string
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
	s.tokens[token] = authToken{username: username}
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
	return auth.username, nil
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

// registerRequest 是注册接口预留的请求数据结构。
type registerRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

// loginRequest 是登录接口预留的请求数据结构。
type loginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

// changePasswordRequest 是修改密码接口预留的请求数据结构。
type changePasswordRequest struct {
	Username    string `json:"username"`
	OldPassword string `json:"old_password"`
	NewPassword string `json:"new_password"`
	Token       string `json:"token"`
}

type logoutRequest struct {
	Token string `json:"token"`
}

type diaryRequest struct {
	Username string `json:"username"`
	Date     string `json:"date"`
	Message  string `json:"message"`
}

type diaryReadRequest struct {
	Username string `json:"username"`
	Limit    int    `json:"limit"`
}

type Diary struct {
	Username string `json:"username"`
	Date     string `json:"date"`
	Message  string `json:"message"`
}

type apiResponse struct {
	Message  string `json:"message"`
	Username string `json:"username,omitempty"`
	Token    string `json:"token,omitempty"`
}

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

func main() {
	auth, err := NewAuthService()
	if err != nil {
		fmt.Println("初始化数据库失败：", err)
		return
	}
	defer auth.Close()
	router := gin.Default()

	// 前端接口路由。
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
