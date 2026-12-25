package service

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"time"
)

type PasswordResetTokenService struct {
	expiresIn time.Duration
}

func NewPasswordResetTokenService() *PasswordResetTokenService {
	return &PasswordResetTokenService{
		expiresIn: 30 * time.Minute,
	}
}

func (s *PasswordResetTokenService) Generate() (
	string,
	string,
	time.Time,
	error,
) {
	randomBytes := make([]byte, 32)

	if _, err := rand.Read(randomBytes); err != nil {
		return "", "", time.Time{},
			fmt.Errorf("generate password reset token: %w", err)
	}

	rawToken := hex.EncodeToString(randomBytes)

	tokenHash := s.Hash(rawToken)
	expiresAt := time.Now().Add(s.expiresIn)

	return rawToken, tokenHash, expiresAt, nil
}

func (s *PasswordResetTokenService) Hash(rawToken string) string {
	hash := sha256.Sum256([]byte(rawToken))
	return hex.EncodeToString(hash[:])
}
