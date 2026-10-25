# 番茄专注

一个带日记功能的番茄钟应用：React + Vite 前端，Go + SQLite 后端。

支持工作时长、休息时长、循环次数自定义，自动记录今日完成、累计完成和本周专注时长；右侧可以查看、新增日记，日记按用户保存到 SQLite。

![界面预览](frontend/screenshots/desktop.png)

## 项目结构

```text
MiniHack26-2/
├─ backend/       Go 后端，监听 8080 端口
└─ frontend/      React 前端，默认监听 3000 端口
```

## 一、环境要求

请先安装：

- Node.js 20.19 以上，或 22.12 以上
- Go 1.27 以上
- Chrome、Edge 或其他现代浏览器

检查版本：

```bash
node -v
npm -v
go version
```

如果都能显示版本号，就可以继续。

## 二、获取代码

```bash
git clone https://github.com/NCUHOME-Y/MiniHack26-2.git
cd MiniHack26-2
```

后面的启动命令都需要在仓库根目录 `MiniHack26-2` 下执行。

## 三、启动项目

需要打开两个终端窗口。

### 终端 1：启动后端

```bash
cd backend
go run .
```

第一次启动会自动下载 Go 依赖。看到下面的输出表示启动成功：

```text
后端服务启动：http://localhost:8080
```

> 保持这个终端运行。按 `Ctrl + C` 可以停止后端。

首次启动时，数据库会自动创建在：

```text
backend/TomatoClockDate.db
```

### 终端 2：启动前端

```bash
cd frontend
npm install
npm run dev
```

说明：

- 第一次运行需要执行 `npm install`
- 以后可以直接执行 `npm run dev`
- 前端依赖不会提交到仓库，所以每个人拉取代码后都需要安装一次
- 如果npm命令无效，尝试
  ```bash
  Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
  ```

启动成功后，终端会显示类似：

```text
Local: http://localhost:3000/
```

在浏览器中打开这个地址即可使用。

前端端口已在 `frontend/vite.config.js` 中固定为 `3000`。如果 3000 被占用，Vite 会自动使用其他端口，以终端实际显示的地址为准。

## 四、使用方法

### 番茄钟

默认配置：

- 工作时长：25 分钟
- 休息时长：5 分钟
- 循环次数：2 次

点击「开始专注」开始倒计时。支持暂停、继续和结束；每轮工作结束后自动进入休息，休息结束后进入下一轮。

未开始或已结束时，可以修改工作时长、休息时长和循环次数。计时过程中设置会锁定。

### 完成记录

右侧会显示：

- 今日完成
- 累计完成
- 本周专注时长

这些设置和统计数据保存在浏览器 `localStorage` 中，刷新页面不会丢失，但换浏览器后不会同步。

### 我的日记

- 点击「写日记」可以新增日记
- 点击「查看全部」可以查看完整日记列表
- 保存成功后最近列表会立即刷新

同一天只能保存一篇日记。重复保存同一日期时，页面会提示选择其他日期。

默认使用演示用户 `Lena`，因此不需要登录就可以体验日记功能。

如果项目中有单独的登录页面，登录页需要把用户名和 token 写入共享的 `localStorage`：

```text
username = 登录用户名
token = 登录返回的 token
```

登录页和本应用需要处于同一来源（相同协议、域名、端口），才能共享这些数据。没有写入用户名时，本应用会使用默认用户 `Lena`。

## 五、数据保存位置

| 数据 | 保存位置 |
| --- | --- |
| 番茄钟设置 | 浏览器 `localStorage` |
| 完成统计 | 浏览器 `localStorage` |
| 日记内容 | `backend/TomatoClockDate.db` |

数据库文件会在后端第一次启动时自动生成，不需要手动创建。

## 六、生产构建

```bash
cd frontend
npm run build
```

构建产物位于：

```text
frontend/dist
```

## 七、常见问题

### 页面显示「日记接口未连接」

后端没有启动，或者没有监听 8080 端口。请检查终端 1 是否仍在运行，并刷新页面。

### `go run .` 提示端口被占用

本机的 8080 端口已被其他程序占用。关闭占用该端口的程序后重新启动后端。

### 前端提示找不到 `vite`

请确认已经进入 `frontend` 目录并执行：

```bash
npm install
```

### 页面能打开，但日记区域是空的

这是正常状态。新用户还没有写过日记，点击「写日记」保存第一篇即可。

### 刷新后专注统计消失

统计数据保存在浏览器中。清理浏览器数据或更换浏览器后会丢失；日记保存在后端数据库中，不受影响。

## 八、开发者接口文档

日记接口说明见 [frontend/docs/journal-api.md](frontend/docs/journal-api.md)。

[apifox链接](https://s.apifox.cn/688d7b39-e265-466a-b5b1-9e0669569d50)
