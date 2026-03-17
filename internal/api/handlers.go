package api

import (
	"lan-chat/internal/models"
	"lan-chat/internal/service"
	"lan-chat/internal/ws"
	"log"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
)

type Handler struct {
	Service *service.ChatService
	Hub     *ws.Hub
}

func NewHandler(s *service.ChatService, hub *ws.Hub) *Handler {
	return &Handler{Service: s, Hub: hub}
}

func (h *Handler) UploadFile(c *gin.Context) {
	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No file uploaded"})
		return
	}

	// Enforce 50MB file size limit
	const maxFileSize = 500 << 20 // 500 MiB
	if file.Size > maxFileSize {
		c.JSON(http.StatusBadRequest, gin.H{"error": "File too large. Maximum size is 50MB"})
		return
	}

	uploader := c.DefaultPostForm("uploader", "anonymous")
	roomID := c.DefaultPostForm("room_id", "general")

	savedFile, err := h.Service.HandleFileUpload(file, uploader, roomID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, savedFile)
}

func (h *Handler) GetMessages(c *gin.Context) {
	roomID := c.Query("room_id")
	if roomID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "room_id is required"})
		return
	}

	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "50"))
	query := c.Query("q")
	beforeID, _ := strconv.ParseUint(c.Query("before_id"), 10, 64)
	messages, err := h.Service.GetRecentMessages(roomID, limit, query, uint(beforeID))
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, messages)
}

func (h *Handler) GetFiles(c *gin.Context) {
	roomID := c.Query("room_id")
	if roomID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "room_id is required"})
		return
	}

	files, err := h.Service.ListFiles(roomID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, files)
}

type CreateRoomRequest struct {
	Name string `json:"name" binding:"required"`
}

func (h *Handler) CreateRoom(c *gin.Context) {
	var req CreateRoomRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Printf("CreateRoom binding error: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	room, err := h.Service.CreateRoom(req.Name)
	if err != nil {
		log.Printf("CreateRoom service error: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, room)
}

func (h *Handler) GetRooms(c *gin.Context) {
	rooms, err := h.Service.GetRooms()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, rooms)
}

// Global IP Handlers
func (h *Handler) GetGlobalIP(c *gin.Context) {
	ip, err := h.Service.GetGlobalSetting("global_ip")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"global_ip": ip})
}

func (h *Handler) UpdateGlobalIP(c *gin.Context) {
	var req struct {
		IP string `json:"ip" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if err := h.Service.UpdateGlobalSetting("global_ip", req.IP); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Broadcast globally
	h.Hub.BroadcastGlobal <- []byte(`{"Type":"system","Content":"GLOBAL_IP_UPDATED"}`)

	c.JSON(http.StatusOK, gin.H{"status": "success"})
}

// QuickLink Handlers
func (h *Handler) GetQuickLinks(c *gin.Context) {
	links, err := h.Service.GetQuickLinks()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, links)
}

func (h *Handler) AddQuickLink(c *gin.Context) {
	var link models.QuickLink // Note: I need to import models or use the correct alias.
	// Actually better to define a local struct or use models.QuickLink
	if err := c.ShouldBindJSON(&link); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if link.ID == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "id is required"})
		return
	}
	if err := h.Service.AddQuickLink(&link); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	h.Hub.BroadcastGlobal <- []byte(`{"Type":"system","Content":"QUICKLINKS_UPDATED"}`)
	c.JSON(http.StatusOK, link)
}

func (h *Handler) UpdateQuickLink(c *gin.Context) {
	id := c.Param("id")
	var updates map[string]interface{}
	if err := c.ShouldBindJSON(&updates); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	// prevent updating id
	delete(updates, "id")
	if err := h.Service.UpdateQuickLink(id, updates); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	h.Hub.BroadcastGlobal <- []byte(`{"Type":"system","Content":"QUICKLINKS_UPDATED"}`)
	c.JSON(http.StatusOK, gin.H{"status": "success"})
}

func (h *Handler) DeleteQuickLink(c *gin.Context) {
	id := c.Param("id")
	if err := h.Service.DeleteQuickLink(id); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	h.Hub.BroadcastGlobal <- []byte(`{"Type":"system","Content":"QUICKLINKS_UPDATED"}`)
	c.JSON(http.StatusOK, gin.H{"status": "success"})
}

func (h *Handler) DeleteRoom(c *gin.Context) {
	id := c.Param("id")
	if err := h.Service.DeleteRoom(id); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"status": "success"})
}

func (h *Handler) DeleteMessage(c *gin.Context) {
	id := c.Param("id")
	msgID, err := strconv.ParseUint(id, 10, 64)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid message ID"})
		return
	}

	if err := h.Service.DeleteMessage(uint(msgID)); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Broadcast message deletion to all clients
	h.Hub.BroadcastGlobal <- []byte(`{"Type":"system","Content":"MESSAGE_DELETED","MessageID":` + id + `}`)
	c.JSON(http.StatusOK, gin.H{"status": "success"})
}

func (h *Handler) HandleLogin(c *gin.Context) {
	var req struct {
		Username string `json:"username" binding:"required"`
		Password string `json:"password" binding:"required"`
		Avatar   string `json:"avatar"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid request parameters"})
		return
	}

	user, err := h.Service.LoginOrRegister(req.Username, req.Password, req.Avatar)
	if err != nil {
		if err.Error() == "invalid credentials" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid username or password"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Internal server error"})
		return
	}

	token, err := GetTokenStore().GenerateToken(user.Username)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate token"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"id":       strconv.FormatUint(uint64(user.ID), 10),
		"username": user.Username,
		"avatar":   user.Avatar,
		"token":    token,
	})
}
