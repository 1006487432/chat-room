package service

import (
	"fmt"
	"io"
	"lan-chat/internal/models"
	"mime/multipart"
	"os"
	"path/filepath"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type ChatService struct {
	db *gorm.DB
}

func NewChatService(db *gorm.DB) *ChatService {
	return &ChatService{db: db}
}

func (s *ChatService) SaveMessage(content, sender, roomID, msgType, filePath string) (*models.Message, error) {
	msg := &models.Message{
		Content:  content,
		Sender:   sender,
		RoomID:   roomID,
		Type:     msgType,
		FilePath: filePath,
	}
	err := s.db.Create(msg).Error
	if err != nil {
		fmt.Printf("DB Create Error: %v\n", err)
	}
	return msg, err
}

func (s *ChatService) GetRecentMessages(roomID string, limit int, query string) ([]models.Message, error) {
	var messages []models.Message
	tx := s.db.Where("room_id = ?", roomID).Order("created_at desc").Limit(limit)
	if query != "" {
		tx = tx.Where("content LIKE ?", "%"+query+"%")
	}
	err := tx.Find(&messages).Error
	// Reverse to chronological order
	for i, j := 0, len(messages)-1; i < j; i, j = i+1, j-1 {
		messages[i], messages[j] = messages[j], messages[i]
	}
	return messages, err
}

func (s *ChatService) HandleFileUpload(file *multipart.FileHeader, uploader, roomID string) (*models.File, error) {
	// Create uploads directory if not exists
	uploadDir := "uploads"
	if err := os.MkdirAll(uploadDir, 0755); err != nil {
		return nil, err
	}

	// Generate unique filename
	ext := filepath.Ext(file.Filename)
	uniqueName := fmt.Sprintf("%s%s", uuid.New().String(), ext)
	dst := filepath.Join(uploadDir, uniqueName)

	// Open source
	src, err := file.Open()
	if err != nil {
		return nil, err
	}
	defer src.Close()

	// Create destination
	out, err := os.Create(dst)
	if err != nil {
		return nil, err
	}
	defer out.Close()

	// Copy
	if _, err = io.Copy(out, src); err != nil {
		return nil, err
	}

	// Save metadata
	fileRecord := &models.File{
		Name:     file.Filename,
		Size:     file.Size,
		MimeType: file.Header.Get("Content-Type"),
		Path:     dst,
		Uploader: uploader,
		RoomID:   roomID,
	}
	if err := s.db.Create(fileRecord).Error; err != nil {
		return nil, err
	}

	return fileRecord, nil
}

func (s *ChatService) ListFiles(roomID string) ([]models.File, error) {
	var files []models.File
	err := s.db.Where("room_id = ?", roomID).Order("created_at desc").Find(&files).Error
	return files, err
}

func (s *ChatService) CreateRoom(name string) (*models.Room, error) {
	id := uuid.New().String()
	room := &models.Room{
		ID:        id,
		Name:      name,
		CreatedAt: time.Now(),
	}
	err := s.db.Create(room).Error
	return room, err
}

func (s *ChatService) GetRooms() ([]models.Room, error) {
	var rooms []models.Room
	err := s.db.Order("created_at asc").Find(&rooms).Error
	// If no rooms exist, create general
	if len(rooms) == 0 {
		general := &models.Room{
			ID:        "general",
			Name:      "General",
			CreatedAt: time.Now(),
		}
		s.db.Create(general)
		return []models.Room{*general}, nil
	}
	return rooms, err
}
