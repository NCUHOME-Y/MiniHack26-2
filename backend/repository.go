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
	_, err = db.Exec(`
		CREATE TABLE IF NOT EXISTS users ( 
			username TEXT PRIMARY KEY,
			password_hash TEXT NOT NULL
		);
		CREATE TABLE IF NOT EXISTS settings (
			key TEXT PRIMARY KEY,
			value TEXT NOT NULL
		);
	`) //看是否存在这样的table，如果不存在就创建一个，主键为username，password_hash不能为空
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

//这里是设置用户名的限制，防止一些非法用户名（这个正则表达式是问的AI）
var diaryUsernamePattern = regexp.MustCompile(`^[A-Za-z_][A-Za-z0-9_]*$`) //禁止用户名以数字开头，必须以字母或下划线开头，后面可以跟字母、数字或下划线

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

// SaveDiary 保存一篇日记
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

// ReadDiary 按写入顺序读取日记
func (r *SQLiteUserRepository) ReadDiary(username string, limit int) ([]Diary, error) {
	if !diaryUsernamePattern.MatchString(username) {
		return nil, fmt.Errorf("账号格式无效")
	}
	tableName := username + "_diary"
	rows, err := r.db.Query(
		fmt.Sprintf(`SELECT date, message FROM "%s" ORDER BY rowid LIMIT ?`, tableName),
		limit,
	) //按照数据库里面的顺序一行行的找，最多返回limit条数据
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	diaries := make([]Diary, 0) //最后查询到的日记以数组的形式响应
	for rows.Next() {
		var diary Diary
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
