# Stage 1: Build Frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/web
COPY web/package*.json ./
RUN npm config set registry https://registry.npmmirror.com
RUN npm install
COPY web/ ./
RUN npm run build

# Stage 2: Build Backend
FROM golang:1.23-alpine AS backend-builder
WORKDIR /app
COPY go.mod go.sum ./
COPY vendor/ ./vendor/
COPY . .
RUN apk add --no-cache build-base
RUN CGO_ENABLED=1 go build -mod=vendor -o server cmd/server/main.go

# Stage 3: Final Runtime
FROM alpine:latest
WORKDIR /app

# Install runtime dependencies for SQLite (CGO)
RUN apk add --no-cache ca-certificates sqlite-libs libc6-compat

# Copy artifacts
COPY --from=backend-builder /app/server .
COPY --from=frontend-builder /app/web/dist ./web/dist

# Create directories for volumes
RUN mkdir -p uploads

# Expose port
EXPOSE 8080

# Run
CMD ["./server"]
