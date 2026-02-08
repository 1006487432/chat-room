package api

import (
	"github.com/gin-gonic/gin"
)

func SetupRoutes(r *gin.Engine, handler *Handler) {
	// Serve frontend static files
	r.Static("/assets", "web/dist/assets")
	r.Static("/uploads", "uploads")
	r.NoRoute(func(c *gin.Context) {
		c.File("web/dist/index.html")
	})

	apiGroup := r.Group("/api")
	{
		apiGroup.GET("/ping", func(c *gin.Context) {
			c.JSON(200, gin.H{"message": "pong"})
		})

		// We'll handle WS in main for now or pass hub here?
		// For now let's keep WS in main or pass hub to SetupRoutes.
		// Actually, let's just handle REST API here.

		apiGroup.POST("/upload", handler.UploadFile)
		apiGroup.GET("/files", handler.GetFiles)
		apiGroup.GET("/messages", handler.GetMessages)

		apiGroup.POST("/rooms", handler.CreateRoom)
		apiGroup.GET("/rooms", handler.GetRooms)
	}
}
