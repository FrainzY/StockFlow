package service

import (
	"fmt"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

type JWTService struct {
	secret    []byte
	expiresIn time.Duration
}

type JWTClaims struct {
	UserID int64  `json:"user_id"`
	Role   string `json:"role"`
	jwt.RegisteredClaims
}

func NewJWTService(secret, expiresIn string) (*JWTService, error) {
	duration, err := time.ParseDuration(expiresIn)
	if err != nil {
		return nil, fmt.Errorf("invalid JWT expiration: %w", err)
	}

	if duration <= 0 {
		return nil, fmt.Errorf("JWT expiration must be positive")
	}

	if len(secret) < 32 {
		return nil, fmt.Errorf("JWT secret must contain at least 32 bytes")
	}

	return &JWTService{
		secret:    []byte(secret),
		expiresIn: duration,
	}, nil
}

func (s *JWTService) GenerateToken(userID int64, role string) (string, error) {
	now := time.Now()

	claims := JWTClaims{
		UserID: userID,
		Role:   role,
		RegisteredClaims: jwt.RegisteredClaims{
			IssuedAt:  jwt.NewNumericDate(now),
			ExpiresAt: jwt.NewNumericDate(now.Add(s.expiresIn)),
			Subject:   fmt.Sprintf("%d", userID),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)

	return token.SignedString(s.secret)
}

func (s *JWTService) ValidateToken(tokenString string) (*JWTClaims, error) {
	token, err := jwt.ParseWithClaims(
		tokenString,
		&JWTClaims{},
		func(token *jwt.Token) (interface{}, error) {
			if token.Method != jwt.SigningMethodHS256 {
				return nil, fmt.Errorf(
					"unexpected signing method: %v",
					token.Header["alg"],
				)
			}

			return s.secret, nil
		},
		jwt.WithExpirationRequired(),
		jwt.WithIssuedAt(),
	)

	if err != nil {
		return nil, err
	}

	claims, ok := token.Claims.(*JWTClaims)
	if !ok || !token.Valid {
		return nil, fmt.Errorf("invalid token")
	}

	if claims.UserID <= 0 {
		return nil, fmt.Errorf("invalid user ID")
	}

	if claims.IssuedAt == nil {
		return nil, fmt.Errorf("issued at claim is required")
	}

	expectedSubject := fmt.Sprintf("%d", claims.UserID)

	if claims.Subject != expectedSubject {
		return nil, fmt.Errorf("invalid subject")
	}

	switch claims.Role {
	case "admin", "manager", "staff":
	default:
		return nil, fmt.Errorf("invalid role")
	}

	return claims, nil
}
