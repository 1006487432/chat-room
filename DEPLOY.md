# 局域网聊天室部署文档

本文档提供两种部署方式：**Docker 容器化部署**（推荐）和 **本地源码部署**。

## 方式一：Docker 部署（推荐）

适用于快速体验或服务器部署。

### 前置要求
-   安装 [Docker](https://www.docker.com/) 和 Docker Compose。

### 步骤
1.  **准备依赖（重要）**
    由于 Docker 构建构建过程中使用了本地依赖缓存以加速构建并避免网络问题，本项目配置为使用本地 `vendor` 目录构建后端。
    请确保项目根目录下存在 `vendor` 文件夹。如果不存在，请先在本地安装 Go 并运行：
    ```bash
    go mod vendor
    ```
    *注意：如果是从完整源码包解压，通常已包含 vendor 目录。*

2.  **构建并启动**
    在项目根目录下运行：
    ```bash
    docker-compose up -d --build
    ```

3.  **访问**
    打开浏览器访问：`http://localhost:8080`
    或者局域网内其他电脑访问：`http://<你的电脑IP>:8080`

4.  **数据持久化**
    -   聊天记录数据库保存在 `./data/chat.db`
    -   上传的文件保存在 `./uploads/`

5.  **停止服务**
    ```bash
    docker-compose down
    ```

---

## 方式二：本地源码部署

适用于开发调试或不支持 Docker 的环境。

### 前置要求
-   [Go 1.23+](https://go.dev/) (后端依赖)
-   [Node.js 20+](https://nodejs.org/) (前端依赖)
-   **GCC 编译器** (Windows 上推荐安装 [TDM-GCC](https://jmeubank.github.io/tdm-gcc/) 或 MinGW-w64)，因为 SQLite 需要 CGO 支持。

### 步骤

#### 1. 启动后端
```bash
# 进入项目根目录
go mod download
go mod vendor

# 运行服务器 (Windows)
# 确保 GCC 在 PATH 中
go run cmd/server/main.go
```
后端服务将运行在 `:8080` 端口。

#### 2. 启动前端
打开一个新的终端窗口：
```bash
# 进入前端目录
cd web

# 安装依赖（推荐使用镜像）
npm config set registry https://registry.npmmirror.com
npm install

# 运行开发服务器
npm run dev
```
前端服务通常运行在 `:5173` 端口，会自动代理 API 请求到后端的 8080 端口。

访问地址：`http://localhost:5173`

### 生产环境编译（非 Docker）
如果你想在本地编译出生产环境文件：

1.  **编译前端**
    ```bash
    cd web
    npm run build
    ```
    生成的文件在 `web/dist` 目录。

2.  **编译后端**
    ```bash
    # 回到根目录
    # -tags json1 是可选的，但在某些 SQLite 版本中推荐
    go build -o chat-server.exe cmd/server/main.go
    ```

3.  **运行**
    确保 `chat-server.exe` 同级目录下有 `web/dist` 文件夹（后端代码会去加载这个目录的静态资源）。
    ```bash
    ./chat-server.exe
    ```
    访问地址：`http://localhost:8080`
