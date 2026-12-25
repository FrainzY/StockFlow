package config

import (
	"errors"
	"fmt"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/joho/godotenv"
)

type Config struct {
	AppPort         string
	AppEnv          string
	PostgresHost    string
	PostgresPort    uint16
	PostgresDB      string
	PostgresUser    string
	PostgresPass    string
	PostgresSSLMode string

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
	// .env opsional: production dapat menggunakan environment sistem.
	if err := godotenv.Load("../.env"); err != nil &&
		!errors.Is(err, os.ErrNotExist) {
		return nil, fmt.Errorf("gagal membaca file .env: %w", err)
	}

	appPort := getEnv("APP_PORT", "8080")
	if err := validatePort("APP_PORT", appPort); err != nil {
		return nil, err
	}

	postgresPort, err := parsePort(
		"POSTGRES_PORT",
		getEnv("POSTGRES_PORT", "5432"),
	)
	if err != nil {
		return nil, err
	}

	smtpPort, err := parsePort(
		"SMTP_PORT",
		getEnv("SMTP_PORT", "587"),
	)
	if err != nil {
		return nil, err
	}

	jwtSecret := os.Getenv("JWT_SECRET")
	if strings.TrimSpace(jwtSecret) == "" {
		return nil, fmt.Errorf("JWT_SECRET wajib diisi")
	}

	if len(strings.TrimSpace(jwtSecret)) < 32 {
		return nil, fmt.Errorf("JWT_SECRET minimal 32 byte")
	}

	jwtExpiresIn := getEnv("JWT_EXPIRES_IN", "15m")
	duration, err := time.ParseDuration(jwtExpiresIn)
	if err != nil || duration <= 0 {
		return nil, fmt.Errorf("JWT_EXPIRES_IN tidak valid")
	}

	frontendURL := getEnv(
		"FRONTEND_URL",
		"http://localhost:5173",
	)

	parsedURL, err := url.ParseRequestURI(frontendURL)
	if err != nil ||
		(parsedURL.Scheme != "http" && parsedURL.Scheme != "https") ||
		parsedURL.Host == "" ||
		parsedURL.Path != "" ||
		parsedURL.RawQuery != "" ||
		parsedURL.Fragment != "" ||
		parsedURL.User != nil {
		return nil, fmt.Errorf("FRONTEND_URL tidak valid")
	}

	appEnv := getEnv("APP_ENV", "development")

	if appEnv != "development" && appEnv != "production" {
		return nil, fmt.Errorf("APP_ENV tidak valid")
	}

	postgresSSLMode := getEnv("POSTGRES_SSLMODE", "disable")

	switch postgresSSLMode {
	case "disable", "allow", "prefer", "require", "verify-ca", "verify-full":
		// SSL mode valid.
	default:
		return nil, fmt.Errorf("POSTGRES_SSLMODE tidak valid")
	}

	if appEnv == "production" && postgresSSLMode == "disable" {
		return nil, fmt.Errorf(
			"POSTGRES_SSLMODE tidak boleh disable di production",
		)
	}

	cfg := &Config{
		AppEnv:          appEnv,
		AppPort:         appPort,
		PostgresHost:    getEnv("POSTGRES_HOST", "localhost"),
		PostgresPort:    postgresPort,
		PostgresDB:      os.Getenv("POSTGRES_DB"),
		PostgresUser:    os.Getenv("POSTGRES_USER"),
		PostgresPass:    os.Getenv("POSTGRES_PASSWORD"),
		PostgresSSLMode: postgresSSLMode,

		JWTSecret:    jwtSecret,
		JWTExpiresIn: jwtExpiresIn,

		FrontendURL:  frontendURL,
		SMTPHost:     getEnv("SMTP_HOST", "sandbox.smtp.mailtrap.io"),
		SMTPPort:     smtpPort,
		SMTPUsername: os.Getenv("SMTP_USERNAME"),
		SMTPPassword: os.Getenv("SMTP_PASSWORD"),
		SMTPFrom:     getEnv("SMTP_FROM", "StockFlow <no-reply@stockflow.local>"),
	}

	if appEnv == "production" &&
		cfg.SMTPFrom == "StockFlow <no-reply@stockflow.local>" {
		return nil, fmt.Errorf("SMTP_FROM wajib dikonfigurasi di production")
	}

	if strings.TrimSpace(cfg.PostgresHost) == "" ||
		strings.TrimSpace(cfg.PostgresDB) == "" ||
		strings.TrimSpace(cfg.PostgresUser) == "" ||
		strings.TrimSpace(cfg.PostgresPass) == "" {
		return nil, fmt.Errorf("konfigurasi database tidak lengkap")
	}

	if strings.TrimSpace(cfg.SMTPHost) == "" ||
		strings.TrimSpace(cfg.SMTPUsername) == "" ||
		strings.TrimSpace(cfg.SMTPPassword) == "" {
		return nil, fmt.Errorf("konfigurasi SMTP tidak lengkap")
	}

	return cfg, nil
}

func parsePort(name, value string) (uint16, error) {
	port, err := strconv.ParseUint(value, 10, 16)
	if err != nil || port == 0 {
		return 0, fmt.Errorf("%s tidak valid", name)
	}

	return uint16(port), nil
}

func validatePort(name, value string) error {
	_, err := parsePort(name, value)
	return err
}

func getEnv(key, fallback string) string {
	value := os.Getenv(key)

	if value == "" {
		return fallback
	}

	return value
}
