package ws

import "lan-chat/internal/service"

type Message struct {
	RoomID  string
	Content []byte
	Sender  *Client
}

type Hub struct {
	// Registered clients.
	Clients map[string]*Client

	// Broadcast messages to the room.
	Broadcast chan *Message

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
		Broadcast:   make(chan *Message),
		Register:    make(chan *Client),
		Unregister:  make(chan *Client),
		Clients:     make(map[string]*Client),
		Rooms:       make(map[string]map[*Client]bool),
		ChatService: service,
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
		case client := <-h.Unregister:
			if _, ok := h.Clients[client.Addr]; ok {
				delete(h.Clients, client.Addr)
				delete(h.Rooms[client.RoomID], client)
				close(client.Send)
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
		}
	}
}
