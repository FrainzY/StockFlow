package config

import (
	"fmt"
	"os"
	"strconv"

	"github.com/joho/godotenv"
)

type Config struct {
	AppPort      string
	PostgresHost string
	PostgresPort uint16
	PostgresDB   string
	PostgresUser string
	PostgresPass string
	JWTSecret    string
	JWTExpiresIn string
}

func Load() (*Config, error) {
	if err := godotenv.Load("../.env"); err != nil {
		return nil, fmt.Errorf("gagal membaca file .env: %w", err)
	}

	port, err := strconv.ParseUint(
		getEnv("POSTGRES_PORT", "5432"),
		10,
		16,
	)

	if err != nil {
		return nil, fmt.Errorf("POSTGRES_PORT tidak valid: %w", err)
	}

	jwtSecret := os.Getenv("JWT_SECRET")
	jwtExpiresIn := os.Getenv("JWT_EXPIRES_IN")

	if jwtSecret == "" {
		return nil, fmt.Errorf("JWT_SECRET wajib diisi")
	}

	if jwtExpiresIn == "" {
		jwtExpiresIn = "15m"
	}

	cfg := &Config{
		AppPort:      getEnv("APP_PORT", "8080"),
		PostgresHost: getEnv("POSTGRES_HOST", "localhost"),
		PostgresPort: uint16(port),
		PostgresDB:   os.Getenv("POSTGRES_DB"),
		PostgresUser: os.Getenv("POSTGRES_USER"),
		PostgresPass: os.Getenv("POSTGRES_PASSWORD"),
		JWTSecret:    jwtSecret,
		JWTExpiresIn: jwtExpiresIn,
	}

	if cfg.PostgresDB == "" ||
		cfg.PostgresUser == "" ||
		cfg.PostgresPass == "" {
		return nil, fmt.Errorf("konfigurasi database tidak lengkap")
	}

	return cfg, nil
}

func getEnv(key, fallback string) string {
	value := os.Getenv(key)

	if value == "" {
		return fallback
	}

	return value
}
