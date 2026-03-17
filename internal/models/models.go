package models

import (
	"time"

	"gorm.io/gorm"
)

type User struct {
	gorm.Model
	Username     string `gorm:"uniqueIndex"`
	PasswordHash string
	Avatar       string
}

type Message struct {
	gorm.Model
	Content  string
	Sender   string
	Avatar   string // for user custom avatar
	RoomID   string `gorm:"index"`
	Type     string // text, image, file
	FilePath string // for files/images
}

type Room struct {
	ID        string `gorm:"primaryKey"`
	Name      string
	CreatedAt time.Time
}

type File struct {
	gorm.Model
	Name     string
	Size     int64
	MimeType string
	Path     string
	Uploader string
	RoomID   string `gorm:"index"`
}

type QuickLink struct {
	ID             string    `gorm:"primaryKey" json:"id"`
	Name           string    `json:"name"`
	URL            string    `json:"url"`
	Path           string    `json:"path"`
	UseCurrentHost bool      `json:"useCurrentHost"`
	CreatedAt      time.Time `json:"createdAt"`
	UpdatedAt      time.Time `json:"updatedAt"`
}

type GlobalSetting struct {
	Key       string `gorm:"primaryKey"`
	Value     string
	UpdatedAt time.Time
}
