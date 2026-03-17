package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/glebarez/sqlite"
	"gorm.io/gorm"

	"lan-chat/internal/api"
	"lan-chat/internal/models"
	"lan-chat/internal/service"
	"lan-chat/internal/ws"
)

func main() {
	// Ensure data directory exists for SQLite
	if _, err := os.Stat("data"); os.IsNotExist(err) {
		os.Mkdir("data", 0755)
	}

	// Database connection
	db, err := gorm.Open(sqlite.Open("data/chat.db"), &gorm.Config{})
	if err != nil {
		log.Fatal("failed to connect database:", err)
	}

	// Migrate the schema
	db.AutoMigrate(&models.Message{}, &models.File{}, &models.Room{}, &models.QuickLink{}, &models.GlobalSetting{}, &models.User{})

	// Initialize services
	chatService := service.NewChatService(db)
	hub := ws.NewHub(chatService)
	go hub.Run()

	handler := api.NewHandler(chatService, hub)

	// Ensure uploads directory exists
	if _, err := os.Stat("uploads"); os.IsNotExist(err) {
		os.Mkdir("uploads", 0755)
	}

	// Initialize Router
	r := gin.Default()
	r.MaxMultipartMemory = 50 << 20 // 50 MiB max multipart memory

	// WebSocket route with token validation
	tokenStore := api.GetTokenStore()
	r.GET("/api/ws", func(c *gin.Context) {
		ws.HandleWebSocket(hub, tokenStore.ValidateToken, c)
	})

	// Setup other routes
	api.SetupRoutes(r, handler)

	// Graceful shutdown
	srv := &http.Server{
		Addr:    ":8080",
		Handler: r,
	}

	go func() {
		log.Println("Server starting on :8080")
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatal(err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	log.Println("Shutting down server...")

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := srv.Shutdown(ctx); err != nil {
		log.Fatal("Server forced to shutdown:", err)
	}
	log.Println("Server exited")
}
