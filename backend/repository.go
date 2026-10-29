package main

import (
	"database/sql"
	"fmt"
	"regexp"
	_ "modernc.org/sqlite"
)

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

// 如果没有所需的数据库文件，就创建一个新的数据库文件，并创建所需的tables
func NewSQLiteUserRepository(path string) (*SQLiteUserRepository, error) {
	db, err := sql.Open("sqlite", path)
	if err != nil {
		return nil, err
	}
	repository := &SQLiteUserRepository{db: db}
	// 建表（不存在才建）：
	// users 改用自增 id 做主键，username 只做唯一约束——名字可能重复、可能改，编号不会。
	// 日记只有 diary_entries 这一张表，所有人共用，靠 user_id 区分是谁写的。
	// UNIQUE(user_id, date) 是"同一个人同一天只能有一篇"的硬性保证：由数据库来拦，
	// 而不是在 Go 里先查一遍再判断（并发时那种写法会漏）。
	_, err = db.Exec(`
		CREATE TABLE IF NOT EXISTS users (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			username TEXT NOT NULL UNIQUE,
			password_hash TEXT NOT NULL
		);
		CREATE TABLE IF NOT EXISTS settings (
			key TEXT PRIMARY KEY,
			value TEXT NOT NULL
		);
		CREATE TABLE IF NOT EXISTS diary_entries (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			user_id INTEGER NOT NULL,
			date TEXT NOT NULL,
			message TEXT NOT NULL,
			UNIQUE(user_id, date)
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
	} //新建一个存储全局盐的table
	if err != nil {
		db.Close()
		return nil, err
	}
	globalSalt = salt
	globalSaltErr = nil
	return repository, nil
}

// FindByUsername 根据用户名查找用户
func (r *SQLiteUserRepository) FindByUsername(username string) (User, bool, error) {
	var user User
	err := r.db.QueryRow(
		"SELECT username, password_hash FROM users WHERE username = ?", //以?作为占位符，防止SQL语句注入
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

// 用户名的格式限制（这个正则表达式是问的AI）：
// 禁止以数字开头，必须以字母或下划线开头，后面可以跟字母、数字或下划线。
// 注意：以前表名是用用户名拼出来的（"xxx_diary"），这个正则其实在兼职防 SQL 注入；
// 现在日记只有一张固定表、名字不再拼进 SQL，它就只负责"校验格式"这一件事了。
var diaryUsernamePattern = regexp.MustCompile(`^[A-Za-z_][A-Za-z0-9_]*$`)

// Create 创建一个新用户
func (r *SQLiteUserRepository) Create(user User) error {
	if !diaryUsernamePattern.MatchString(user.Username) {
		return fmt.Errorf("账号格式无效")
	}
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

// Update 更改密码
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

// findUserID 把用户名换成用户编号。
// 第二个返回值表示这个用户是否存在：不存在时返回 (0, false, nil)，由调用方自己决定怎么处理。
// 日记表里存的是这个编号，而不是用户名字符串。
func (r *SQLiteUserRepository) findUserID(username string) (int64, bool, error) {
	var id int64
	err := r.db.QueryRow("SELECT id FROM users WHERE username = ?", username).Scan(&id)
	if err == sql.ErrNoRows {
		return 0, false, nil
	}
	if err != nil {
		return 0, false, err
	}
	return id, true, nil
}

// SaveDiary 保存一篇日记
func (r *SQLiteUserRepository) SaveDiary(username, date, message string) error {
	if !diaryUsernamePattern.MatchString(username) {
		return fmt.Errorf("账号格式无效")
	}
	userID, exists, err := r.findUserID(username)
	if err != nil {
		return err
	}
	if !exists {
		return fmt.Errorf("用户不存在")
	}
	// ON CONFLICT ... DO UPDATE 的意思是：撞上 UNIQUE(user_id, date) 就把旧内容改掉。
	// 所以同一个人同一天写第二篇是"覆盖"，表里始终只留一行。
	_, err = r.db.Exec(`
		INSERT INTO diary_entries (user_id, date, message) VALUES (?, ?, ?)
		ON CONFLICT(user_id, date) DO UPDATE SET message = excluded.message`,
		userID,
		date,
		message,
	)
	return err
}

// ReadDiary 按写入顺序读取日记
func (r *SQLiteUserRepository) ReadDiary(username string, limit int) ([]Diary, error) {
	if !diaryUsernamePattern.MatchString(username) {
		return nil, fmt.Errorf("账号格式无效")
	}
	userID, exists, err := r.findUserID(username)
	if err != nil {
		return nil, err
	}
	if !exists {
		// 用户还没注册就没有日记可读，按空列表返回。
		// 以前每用户一张表时这里会报 "no such table"，现在不会再出现那个错误了。
		return []Diary{}, nil
	}
	// ORDER BY id 就是写入顺序（覆盖时 id 不变），最多返回 limit 条数据。
	rows, err := r.db.Query(
		`SELECT date, message FROM diary_entries WHERE user_id = ? ORDER BY id LIMIT ?`,
		userID,
		limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	diaries := make([]Diary, 0) //最后查询到的日记以数组的形式响应
	for rows.Next() {
		var diary Diary
		// 列名和对外 JSON 字段都叫 message，不用再做映射。
		if err := rows.Scan(&diary.Date, &diary.Message); err != nil {
			return nil, err
		}
		diary.Username = username
		diaries = append(diaries, diary) //将得到的diary添加到数组中
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return diaries, nil
}

// Close 关闭数据库
func (r *SQLiteUserRepository) Close() error {
	return r.db.Close()
} //每次打开数据库后都要关闭
