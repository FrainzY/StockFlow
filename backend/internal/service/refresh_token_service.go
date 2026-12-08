package service

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"time"
)

type RefreshTokenService struct {
	expiresIn time.Duration
}

func NewRefreshTokenService() *RefreshTokenService {
	return &RefreshTokenService{
		expiresIn: 7 * 24 * time.Hour,
	}
}

func (s *RefreshTokenService) Generate() (string, string, time.Time, error) {
	randomBytes := make([]byte, 32)

	if _, err := rand.Read(randomBytes); err != nil {
		return "", "", time.Time{}, fmt.Errorf("generate refresh token : %w", err)
	}

	rawToken := hex.EncodeToString(randomBytes)

	hash := sha256.Sum256([]byte(rawToken))
	tokenHash := hex.EncodeToString(hash[:])

	expiresAt := time.Now().Add(s.expiresIn)

	return rawToken, tokenHash, expiresAt, nil
}

func (s *RefreshTokenService) Hash(rawToken string) string {
	hash := sha256.Sum256([]byte(rawToken))
	return hex.EncodeToString(hash[:])
}
