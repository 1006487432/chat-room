# LAN Chat Room (局域网聊天室)

一个基于 Go + React 的轻量级局域网聊天应用。支持多房间、文件共享、实时消息和 Docker 部署。

## 功能特性

-   **实时聊天**：基于 WebSocket 的低延迟消息传输。
-   **多房间支持**：用户可以创建和加入不同的聊天室。
-   **文件共享**：支持发送图片和文件。
-   **房间隔离**：文件资源按房间隔离，只有同一房间的用户可见。
-   **数据持久化**：使用 SQLite 存储消息和文件元数据。
-   **容器化部署**：提供 Docker 和 Docker Compose 一键部署。

## 技术栈

-   **后端**：Go 1.23, Gin, GORM (SQLite), Gorilla WebSocket
-   **前端**：React 19, TypeScript, Vite, Tailwind CSS v4, Zustand

## 快速开始

### Docker 部署（推荐）

确保已安装 Docker，在项目根目录运行：

```bash
docker-compose up -d --build
```
访问：`http://localhost:8080`

详细部署指南请参阅 [DEPLOY.md](DEPLOY.md)。

## 开发环境

### 后端
```bash
go mod download
go run cmd/server/main.go
```

### 前端
```bash
cd web
npm install
npm run dev
```

## 许可证
MIT
