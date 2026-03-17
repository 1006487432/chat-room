package ws

import (
	"encoding/json"
	"log"
	"time"

	"github.com/gorilla/websocket"
)

const (
	// Time allowed to write a message to the peer.
	writeWait = 10 * time.Second

	// Time allowed to read the next pong message from the peer.
	pongWait = 60 * time.Second

	// Send pings to peer with this period. Must be less than pongWait.
	pingPeriod = (pongWait * 9) / 10

	// Maximum message size allowed from peer.
	maxMessageSize = 65536
)

// Client is a middleman between the websocket connection and the hub.
type Client struct {
	Hub *Hub

	// The websocket connection.
	Conn *websocket.Conn

	// Buffered channel of outbound messages.
	Send chan []byte

	// Current room ID
	RoomID string

	// Remote Address (IP:Port)
	Addr string

	// Username
	Username string

	// Avatar path
	Avatar string
}

func (c *Client) ReadPump() {
	defer func() {
		c.Hub.Unregister <- c
		c.Conn.Close()
	}()
	c.Conn.SetReadLimit(maxMessageSize)
	c.Conn.SetReadDeadline(time.Now().Add(pongWait))
	c.Conn.SetPongHandler(func(string) error { c.Conn.SetReadDeadline(time.Now().Add(pongWait)); return nil })
	for {
		_, message, err := c.Conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				log.Printf("error: %v", err)
			}
			break
		}

		// Parse incoming JSON
		var input struct {
			Content  string `json:"content"`
			Type     string `json:"type"`
			FilePath string `json:"file_path"`
			Avatar   string `json:"avatar"`
			// RoomID is ignored from payload, we use c.RoomID
		}
		if err := json.Unmarshal(message, &input); err != nil {
			log.Printf("error unmarshalling message: %v", err)
			continue
		}

		// Use the room ID from the client connection
		roomID := c.RoomID
		log.Printf("[WS] Received from %s (Room: %s): %+v", c.Username, roomID, input)

		// Save to DB
		// Use "Anonymous" if username is somehow empty, though it should be set
		senderName := c.Username
		if senderName == "" {
			senderName = "Anonymous"
		}

		savedMsg, err := c.Hub.ChatService.SaveMessage(input.Content, senderName, input.Avatar, roomID, input.Type, input.FilePath)
		if err != nil {
			log.Printf("error saving message: %v", err)
			continue
		}

		// Marshal the saved message to JSON (including ID, CreatedAt, etc)
		response, err := json.Marshal(savedMsg)
		if err != nil {
			log.Printf("error marshalling response: %v", err)
			continue
		}

		// Broadcast to room
		c.Hub.Broadcast <- &Message{
			RoomID:  roomID,
			Content: response,
			Sender:  c,
		}
		log.Printf("[WS] Broadcast message to Room: %s", roomID)
	}
}

func (c *Client) WritePump() {
	ticker := time.NewTicker(pingPeriod)
	defer func() {
		ticker.Stop()
		c.Conn.Close()
	}()
	for {
		select {
		case message, ok := <-c.Send:
			c.Conn.SetWriteDeadline(time.Now().Add(writeWait))
			if !ok {
				// The hub closed the channel.
				c.Conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}

			if err := c.Conn.WriteMessage(websocket.TextMessage, message); err != nil {
				return
			}

			// Send queued messages as separate WebSocket frames
			n := len(c.Send)
			for i := 0; i < n; i++ {
				if err := c.Conn.WriteMessage(websocket.TextMessage, <-c.Send); err != nil {
					return
				}
			}
		case <-ticker.C:
			c.Conn.SetWriteDeadline(time.Now().Add(writeWait))
			if err := c.Conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}
