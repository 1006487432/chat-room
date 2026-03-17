package api

import (
	"github.com/gin-gonic/gin"
)

func SetupRoutes(r *gin.Engine, handler *Handler) {
	// Serve frontend static files
	r.Static("/assets", "web/dist/assets")

	// Serve uploads with Content-Disposition: attachment for non-image files
	r.GET("/uploads/:filename", func(c *gin.Context) {
		filename := c.Param("filename")
		filepath := "uploads/" + filename
		c.File(filepath)
	})

	r.NoRoute(func(c *gin.Context) {
		c.File("web/dist/index.html")
	})

	apiGroup := r.Group("/api")
	{
		apiGroup.GET("/ping", func(c *gin.Context) {
			c.JSON(200, gin.H{"message": "pong"})
		})

		apiGroup.POST("/login", handler.HandleLogin)

		// Protected routes
		protected := apiGroup.Group("/")
		protected.Use(AuthMiddleware())
		{
			protected.POST("/upload", handler.UploadFile)
			protected.GET("/files", handler.GetFiles)
			protected.GET("/messages", handler.GetMessages)

			protected.POST("/rooms", handler.CreateRoom)
			protected.GET("/rooms", handler.GetRooms)
			protected.DELETE("/rooms/:id", handler.DeleteRoom)

			// Global Setting
			protected.GET("/global_ip", handler.GetGlobalIP)
			protected.PUT("/global_ip", handler.UpdateGlobalIP)

			// QuickLinks
			protected.GET("/quicklinks", handler.GetQuickLinks)
			protected.POST("/quicklinks", handler.AddQuickLink)
			protected.PUT("/quicklinks/:id", handler.UpdateQuickLink)
			protected.DELETE("/quicklinks/:id", handler.DeleteQuickLink)

			// Message operations
			protected.DELETE("/messages/:id", handler.DeleteMessage)
		}
	}
}
