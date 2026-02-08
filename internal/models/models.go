package models

import (
	"time"

	"gorm.io/gorm"
)

type Message struct {
	gorm.Model
	Content  string
	Sender   string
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
