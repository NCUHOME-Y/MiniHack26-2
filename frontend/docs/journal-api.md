# 日记接口说明

前端通过 Go 后端读写日记，日记数据保存在 SQLite 中。前端不直接访问数据库。

## 基础信息

- API 基础路径：`/api`
- Go 后端默认地址：`http://127.0.0.1:8080`
- 开发环境代理：Vite 将 `/api` 代理到 `http://127.0.0.1:8080`
- 请求和响应格式：`application/json`
- 日记数据字段：`username`、`date`、`message`
- 不包含：`id`、`weather`、`content`、`createdAt`、`updatedAt`、`offset`

## 用户身份如何处理

用户名和密码由另一个登录页面提交。本页面不显示登录表单，但当前后端日记接口需要 `username`，因此本页面从共享的登录状态读取用户名。

登录页面登录成功后，需要把用户名保存到：

```text
localStorage["username"]
```

如果登录页面用了别的 key，可以在 `.env.local` 中配置：

```env
VITE_USERNAME_STORAGE_KEY=你的用户名键名
```

如果 localStorage 中没有用户名，前端会使用默认值 `Lena`，方便本地调试。

前端还会读取登录 token 并发送：

```http
Authorization: Bearer <token>
```

token 默认从 `localStorage["token"]` 读取，也可以通过以下配置修改：

```env
VITE_AUTH_TOKEN_STORAGE_KEY=你的token键名
```

当前 Go 后端的日记接口只根据请求体中的 `username` 判断用户，不校验 token；token 头仍会正常发送，后续后端可以自行增加校验。

## 1. 读取日记

### 接口名

`读取日记` / `readDiaries`

### 请求

```http
POST /api/diary-read
Content-Type: application/json
Authorization: Bearer <token>
```

```json
{
  "username": "Lena",
  "limit": 1000
}
```

字段：

| 字段       | 类型   | 说明                       |
| ---------- | ------ | -------------------------- |
| `username` | string | 从登录状态读取的用户名     |
| `limit`    | number | 最多读取多少条，必须大于 0 |

### 成功响应 `200`

后端返回**数组**：

```json
[
  {
    "username": "Lena",
    "date": "2026-10-22",
    "message": "完成 4 个番茄，下午效率最高。"
  },
  {
    "username": "Lena",
    "date": "2026-10-21",
    "message": "状态一般，晚上看了会儿书。"
  }
]
```

### 前端处理

- 后端按 SQLite `rowid` 正序返回，前端请求 `limit: 1000` 后，再按 `date` 倒序显示
- 后端没有返回 `total`，前端使用返回数组长度显示日记数量
- 后端现在会在每条日记中返回 `username`，前端优先使用它作为列表 key
- 新用户还没有 diary 表时，后端返回 `500`，错误信息包含 `no such table`；前端将其处理为空列表

### 错误响应

```json
{
  "message": "账号不能为空且 limit 必须大于 0"
}
```

常见状态码：

- `400`：JSON 格式错误，或 username / limit 不合法
- `500`：数据库错误

## 2. 新增日记

### 接口名

`保存日记` / `saveDiary`

### 请求

```http
POST /api/diary-storage
Content-Type: application/json
Authorization: Bearer <token>
```

```json
{
  "username": "Lena",
  "date": "2026-10-22",
  "message": "今天完成了两组专注。"
}
```

字段：

| 字段       | 类型   | 说明                    |
| ---------- | ------ | ----------------------- |
| `username` | string | 从登录状态读取的用户名  |
| `date`     | string | 日期，格式 `YYYY-MM-DD` |
| `message`  | string | 日记正文                |

### 成功响应 `201`

```json
{
  "message": "日记保存成功",
  "username": "Lena"
}
```

后端只返回保存结果，不返回保存后的日记。因此前端保存成功后会再次调用读取日记接口刷新列表。

### 同一天重复保存

后端日记表使用 `date` 作为主键，同一天只能写一篇。重复保存会返回 `500`：

```json
{
  "message": "constraint failed: UNIQUE constraint failed: Lena_diary.date (1555)"
}
```

前端会转换成：

```text
这一天已经写过日记了，请选择其他日期
```

### 用户名格式

后端要求用户名匹配：

```text
^[A-Za-z_][A-Za-z0-9_]*$
```

例如 `Lena`、`user_1` 合法；中文或包含空格的用户名不合法。

## SQLite 存储

后端为每个用户创建一张日记表：

```text
Lena_diary
```

| 字段      | 说明                           |
| --------- | ------------------------------ |
| `date`    | 日期，主键，同一天只能保存一次 |
| `message` | 日记正文                       |

## 其他账号接口

登录页面负责调用以下接口：

- `POST /api/register`
- `POST /api/login`
- `POST /api/logout`
- `PUT /api/password`

番茄钟页面不直接调用这些接口，只读取登录页面保存在 localStorage 的用户名和 token。

## 调试示例

```bash
# 读取 Lena 的日记
curl -X POST "http://127.0.0.1:8080/api/diary-read" \
  -H "Content-Type: application/json" \
  -d '{"username":"Lena","limit":1000}'

# 保存一篇日记
curl -X POST "http://127.0.0.1:8080/api/diary-storage" \
  -H "Content-Type: application/json" \
  -d '{"username":"Lena","date":"2026-10-22","message":"今天完成了两组专注。"}'
```
