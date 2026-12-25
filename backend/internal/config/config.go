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

	FrontendURL  string
	SMTPHost     string
	SMTPPort     uint16
	SMTPUsername string
	SMTPPassword string
	SMTPFrom     string
}

func Load() (*Config, error) {
	if err := godotenv.Load("../.env"); err != nil {
		return nil, fmt.Errorf("gagal membaca file .env: %w", err)
	}

	postgresPort, err := strconv.ParseUint(
		getEnv("POSTGRES_PORT", "5432"),
		10,
		16,
	)
	if err != nil {
		return nil, fmt.Errorf("POSTGRES_PORT tidak valid: %w", err)
	}

	smtpPort, err := strconv.ParseUint(
		getEnv("SMTP_PORT", "587"),
		10,
		16,
	)
	if err != nil || smtpPort == 0 {
		return nil, fmt.Errorf("SMTP_PORT tidak valid")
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
		PostgresPort: uint16(postgresPort),
		PostgresDB:   os.Getenv("POSTGRES_DB"),
		PostgresUser: os.Getenv("POSTGRES_USER"),
		PostgresPass: os.Getenv("POSTGRES_PASSWORD"),

		JWTSecret:    jwtSecret,
		JWTExpiresIn: jwtExpiresIn,

		FrontendURL:  getEnv("FRONTEND_URL", "http://localhost:5173"),
		SMTPHost:     getEnv("SMTP_HOST", "sandbox.smtp.mailtrap.io"),
		SMTPPort:     uint16(smtpPort),
		SMTPUsername: os.Getenv("SMTP_USERNAME"),
		SMTPPassword: os.Getenv("SMTP_PASSWORD"),
		SMTPFrom:     getEnv("SMTP_FROM", "StockFlow <no-reply@stockflow.local>"),
	}

	if cfg.PostgresDB == "" ||
		cfg.PostgresUser == "" ||
		cfg.PostgresPass == "" {
		return nil, fmt.Errorf("konfigurasi database tidak lengkap")
	}

	if cfg.SMTPUsername == "" || cfg.SMTPPassword == "" {
		return nil, fmt.Errorf("konfigurasi SMTP tidak lengkap")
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
