package ws

import (
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

// TokenValidator is a function that validates a token and returns the username
type TokenValidator func(token string) (string, bool)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		return true
	},
}

// HandleWebSocket handles websocket requests from the peer.
func HandleWebSocket(hub *Hub, validateToken TokenValidator, c *gin.Context) {
	// Validate token
	token := c.Query("token")
	if token == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Token required"})
		return
	}

	tokenUsername, valid := validateToken(token)
	if !valid {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token"})
		return
	}

	username := c.Query("username")
	if username == "" || username != tokenUsername {
		username = tokenUsername
	}

	roomID := c.Query("room_id")
	if roomID == "" {
		roomID = "general"
	}

	avatar := c.Query("avatar")

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		log.Println(err)
		return
	}
	client := &Client{
		Hub:      hub,
		Conn:     conn,
		Send:     make(chan []byte, 256),
		RoomID:   roomID,
		Addr:     conn.RemoteAddr().String(),
		Username: username,
		Avatar:   avatar,
	}
	client.Hub.Register <- client

	go client.WritePump()
	go client.ReadPump()
}
