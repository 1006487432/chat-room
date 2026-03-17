package ws

import (
	"encoding/json"
	"lan-chat/internal/service"
	"log"
)

type Message struct {
	RoomID  string
	Content []byte
	Sender  *Client
}

type OnlineUser struct {
	Username string `json:"username"`
	Avatar   string `json:"avatar"`
	RoomID   string `json:"roomId"`
}

type Hub struct {
	// Registered clients.
	Clients map[string]*Client

	// Broadcast messages to the room.
	Broadcast chan *Message

	// Broadcast messages globally.
	BroadcastGlobal chan []byte

	// Register requests from the clients.
	Register chan *Client

	// Unregister requests from clients.
	Unregister chan *Client

	// Rooms map
	Rooms map[string]map[*Client]bool

	// Chat Service
	ChatService *service.ChatService
}

func NewHub(service *service.ChatService) *Hub {
	return &Hub{
		Broadcast:       make(chan *Message),
		BroadcastGlobal: make(chan []byte),
		Register:        make(chan *Client),
		Unregister:      make(chan *Client),
		Clients:         make(map[string]*Client),
		Rooms:           make(map[string]map[*Client]bool),
		ChatService:     service,
	}
}

// broadcastOnlineUsers sends the current online user list to all clients
func (h *Hub) broadcastOnlineUsers() {
	users := make([]OnlineUser, 0, len(h.Clients))
	seen := make(map[string]bool)
	for _, client := range h.Clients {
		if !seen[client.Username] {
			seen[client.Username] = true
			users = append(users, OnlineUser{
				Username: client.Username,
				Avatar:   client.Avatar,
				RoomID:   client.RoomID,
			})
		}
	}

	data, err := json.Marshal(map[string]interface{}{
		"Type":    "system",
		"Content": "ONLINE_USERS",
		"Users":   users,
	})
	if err != nil {
		log.Printf("error marshalling online users: %v", err)
		return
	}

	for _, client := range h.Clients {
		select {
		case client.Send <- data:
		default:
		}
	}
}

func (h *Hub) Run() {
	for {
		select {
		case client := <-h.Register:
			h.Clients[client.Addr] = client
			if _, ok := h.Rooms[client.RoomID]; !ok {
				h.Rooms[client.RoomID] = make(map[*Client]bool)
			}
			h.Rooms[client.RoomID][client] = true
			h.broadcastOnlineUsers()
		case client := <-h.Unregister:
			if _, ok := h.Clients[client.Addr]; ok {
				delete(h.Clients, client.Addr)
				delete(h.Rooms[client.RoomID], client)
				close(client.Send)
				h.broadcastOnlineUsers()
			}
		case message := <-h.Broadcast:
			// Broadcast only to clients in the same room
			if clients, ok := h.Rooms[message.RoomID]; ok {
				for client := range clients {
					select {
					case client.Send <- message.Content:
					default:
						close(client.Send)
						delete(h.Clients, client.Addr)
						delete(h.Rooms[message.RoomID], client)
					}
				}
			}
		case message := <-h.BroadcastGlobal:
			// Broadcast to all clients
			for _, client := range h.Clients {
				select {
				case client.Send <- message:
				default:
					close(client.Send)
					delete(h.Clients, client.Addr)
					if _, ok := h.Rooms[client.RoomID]; ok {
						delete(h.Rooms[client.RoomID], client)
					}
				}
			}
		}
	}
}
