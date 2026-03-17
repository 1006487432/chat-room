package api

import (
	"crypto/rand"
	"encoding/hex"
	"net/http"
	"sync"

	"github.com/gin-gonic/gin"
)

// TokenStore holds active auth tokens mapped to usernames
type TokenStore struct {
	mu     sync.RWMutex
	tokens map[string]string // token -> username
}

var globalTokenStore = &TokenStore{
	tokens: make(map[string]string),
}

// GenerateToken creates a new random token for a user
func (ts *TokenStore) GenerateToken(username string) (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	token := hex.EncodeToString(b)

	ts.mu.Lock()
	defer ts.mu.Unlock()

	// Remove old tokens for the same user
	for k, v := range ts.tokens {
		if v == username {
			delete(ts.tokens, k)
		}
	}
	ts.tokens[token] = username
	return token, nil
}

// ValidateToken checks if a token is valid and returns the username
func (ts *TokenStore) ValidateToken(token string) (string, bool) {
	ts.mu.RLock()
	defer ts.mu.RUnlock()
	username, ok := ts.tokens[token]
	return username, ok
}

// RemoveToken removes a token (for logout)
func (ts *TokenStore) RemoveToken(token string) {
	ts.mu.Lock()
	defer ts.mu.Unlock()
	delete(ts.tokens, token)
}

// GetTokenStore returns the global token store
func GetTokenStore() *TokenStore {
	return globalTokenStore
}

// AuthMiddleware validates the Authorization header token
func AuthMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		token := c.GetHeader("Authorization")
		if token == "" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Authorization token required"})
			c.Abort()
			return
		}

		username, valid := globalTokenStore.ValidateToken(token)
		if !valid {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired token"})
			c.Abort()
			return
		}

		c.Set("username", username)
		c.Next()
	}
}
