package main

import (
	"log"
	"os"

	"github.com/gin-gonic/gin"
	"github.com/glebarez/sqlite"
	"gorm.io/gorm"

	"lan-chat/internal/api"
	"lan-chat/internal/models"
	"lan-chat/internal/service"
	"lan-chat/internal/ws"
)

func main() {
	// Database connection
	db, err := gorm.Open(sqlite.Open("chat.db"), &gorm.Config{})
	if err != nil {
		log.Fatal("failed to connect database:", err)
	}

	// Migrate the schema
	db.AutoMigrate(&models.Message{}, &models.File{}, &models.Room{})

	// Initialize services
	chatService := service.NewChatService(db)
	hub := ws.NewHub(chatService)
	go hub.Run()

	handler := api.NewHandler(chatService)

	// Ensure uploads directory exists
	if _, err := os.Stat("uploads"); os.IsNotExist(err) {
		os.Mkdir("uploads", 0755)
	}

	// Initialize Router
	r := gin.Default()
	// Set a lower memory limit for multipart forms (default is 32 MiB)
	// We set it to 128 MiB to handle larger file parts in memory if needed
	r.MaxMultipartMemory = 128 << 20 // 128 MiB

	// WebSocket route
	r.GET("/api/ws", func(c *gin.Context) {
		ws.HandleWebSocket(hub, c)
	})

	// Setup other routes
	api.SetupRoutes(r, handler)

	log.Println("Server starting on :8080")
	if err := r.Run(":8080"); err != nil {
		log.Fatal(err)
	}
}
