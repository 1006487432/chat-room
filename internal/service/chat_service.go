package service

import (
	"errors"
	"fmt"
	"io"
	"lan-chat/internal/models"
	"mime/multipart"
	"os"
	"path/filepath"
	"time"

	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type ChatService struct {
	db *gorm.DB
}

func NewChatService(db *gorm.DB) *ChatService {
	return &ChatService{db: db}
}

func (s *ChatService) SaveMessage(content, sender, avatar, roomID, msgType, filePath string) (*models.Message, error) {
	msg := &models.Message{
		Content:  content,
		Sender:   sender,
		Avatar:   avatar,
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

func (s *ChatService) GetRecentMessages(roomID string, limit int, query string, beforeID uint) ([]models.Message, error) {
	var messages []models.Message
	tx := s.db.Where("room_id = ?", roomID).Order("created_at desc").Limit(limit)
	if query != "" {
		tx = tx.Where("content LIKE ?", "%"+query+"%")
	}
	if beforeID > 0 {
		tx = tx.Where("id < ?", beforeID)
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

func (s *ChatService) DeleteRoom(id string) error {
	// Don't delete the general room
	return s.db.Where("id = ? AND name != ?", id, "General").Delete(&models.Room{}).Error
}

func (s *ChatService) DeleteMessage(id uint) error {
	return s.db.Delete(&models.Message{}, id).Error
}

// QuickLink Operations
func (s *ChatService) GetQuickLinks() ([]models.QuickLink, error) {
	var links []models.QuickLink
	err := s.db.Order("created_at asc").Find(&links).Error
	return links, err
}

func (s *ChatService) AddQuickLink(link *models.QuickLink) error {
	link.CreatedAt = time.Now()
	link.UpdatedAt = time.Now()
	return s.db.Create(link).Error
}

func (s *ChatService) UpdateQuickLink(id string, updates map[string]interface{}) error {
	updates["updated_at"] = time.Now()
	return s.db.Model(&models.QuickLink{}).Where("id = ?", id).Updates(updates).Error
}

func (s *ChatService) DeleteQuickLink(id string) error {
	return s.db.Where("id = ?", id).Delete(&models.QuickLink{}).Error
}

// Global Setting Operations
func (s *ChatService) GetGlobalSetting(key string) (string, error) {
	var setting models.GlobalSetting
	err := s.db.Where("key = ?", key).First(&setting).Error
	if err != nil {
		if err == gorm.ErrRecordNotFound {
			return "", nil // default is empty
		}
		return "", err
	}
	return setting.Value, nil
}

func (s *ChatService) UpdateGlobalSetting(key, value string) error {
	setting := models.GlobalSetting{
		Key:       key,
		Value:     value,
		UpdatedAt: time.Now(),
	}
	// Use Save or Clauses(clause.OnConflict{UpdateAll: true}).Create(&setting)
	// Actually, gorm v2 Save:
	var count int64
	s.db.Model(&models.GlobalSetting{}).Where("key = ?", key).Count(&count)
	if count == 0 {
		return s.db.Create(&setting).Error
	}
	return s.db.Model(&models.GlobalSetting{}).Where("key = ?", key).Updates(map[string]interface{}{
		"value":      value,
		"updated_at": time.Now(),
	}).Error
}

// User Operations
func (s *ChatService) LoginOrRegister(username, password, avatar string) (*models.User, error) {
	var user models.User
	result := s.db.Where("username = ?", username).First(&user)

	if result.Error != nil {
		if result.Error == gorm.ErrRecordNotFound {
			// User doesn't exist, create it
			hashedPassword, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
			if err != nil {
				return nil, err
			}
			user = models.User{
				Username:     username,
				PasswordHash: string(hashedPassword),
				Avatar:       avatar,
			}
			if err := s.db.Create(&user).Error; err != nil {
				return nil, err
			}
			return &user, nil
		}
		return nil, result.Error
	}

	// User exists, verify password
	err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(password))
	if err != nil {
		return nil, errors.New("invalid credentials")
	}

	// If password is correct and specific new avatar is provided, update it
	if avatar != "" && avatar != user.Avatar {
		user.Avatar = avatar
		s.db.Save(&user)
	}

	return &user, nil
}
