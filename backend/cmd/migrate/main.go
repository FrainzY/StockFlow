package main

import (
	"database/sql"
	"fmt"
	"log"
	"net"
	"net/url"
	"os"

	"github.com/golang-migrate/migrate/v4"
	"github.com/golang-migrate/migrate/v4/database/postgres"
	"github.com/golang-migrate/migrate/v4/source/file"
	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/joho/godotenv"
)

func main() {
	if err := run(); err != nil {
		log.Fatal(err)
	}
}

func run() error {
	// Load environment variables from the project root.
	if err := godotenv.Load("../.env"); err != nil {
		return fmt.Errorf("failed to load .env file: %w", err)
	}

	if len(os.Args) < 2 {
		return fmt.Errorf(
			"usage: %s <up|down|version>",
			os.Args[0],
		)
	}

	command := os.Args[1]

	if command != "up" && command != "down" && command != "version" {
		return fmt.Errorf(
			"unknown command %q: use up, down, or version",
			command,
		)
	}

	// Read database configuration.
	host := getEnv("POSTGRES_HOST", "localhost")
	port := getEnv("POSTGRES_PORT", "5432")
	database := os.Getenv("POSTGRES_DB")
	username := os.Getenv("POSTGRES_USER")
	password := os.Getenv("POSTGRES_PASSWORD")
	sslMode := getEnv("POSTGRES_SSLMODE", "disable")

	if database == "" || username == "" || password == "" {
		return fmt.Errorf("database configuration is incomplete")
	}

	// Build a URL-safe PostgreSQL DSN.
	dsnURL := url.URL{
		Scheme: "postgres",
		User:   url.UserPassword(username, password),
		Host:   net.JoinHostPort(host, port),
		Path:   database,
	}

	query := dsnURL.Query()
	query.Set("sslmode", sslMode)
	dsnURL.RawQuery = query.Encode()

	db, err := sql.Open("pgx", dsnURL.String())
	if err != nil {
		return fmt.Errorf("failed to open database: %w", err)
	}
	defer db.Close()

	if err := db.Ping(); err != nil {
		return fmt.Errorf("failed to connect to database: %w", err)
	}

	driver, err := postgres.WithInstance(
		db,
		&postgres.Config{},
	)
	if err != nil {
		return fmt.Errorf("failed to create migration driver: %w", err)
	}

	source, err := (&file.File{}).Open("file://migrations")
	if err != nil {
		return fmt.Errorf("failed to open migration source: %w", err)
	}

	m, err := migrate.NewWithInstance(
		"file",
		source,
		"postgres",
		driver,
	)
	if err != nil {
		return fmt.Errorf("failed to create migration instance: %w", err)
	}
	defer func() {
		sourceErr, databaseErr := m.Close()

		if sourceErr != nil {
			log.Printf("failed to close migration source: %v", sourceErr)
		}

		if databaseErr != nil {
			log.Printf("failed to close migration database: %v", databaseErr)
		}
	}()

	switch command {
	case "up":
		err = m.Up()

	case "down":
		err = m.Down()

	case "version":
		version, dirty, versionErr := m.Version()
		if versionErr != nil {
			if versionErr == migrate.ErrNilVersion {
				return fmt.Errorf("no migration has been applied yet")
			}

			return fmt.Errorf("failed to get migration version: %w", versionErr)
		}

		fmt.Printf("Version: %d, Dirty: %t\n", version, dirty)
		return nil
	}

	if err != nil && err != migrate.ErrNoChange {
		return fmt.Errorf("migration %s failed: %w", command, err)
	}

	if err == migrate.ErrNoChange {
		fmt.Println("Database is already up to date")
		return nil
	}

	fmt.Printf("Migration %s completed successfully\n", command)
	return nil
}

func getEnv(key, fallback string) string {
	value := os.Getenv(key)

	if value == "" {
		return fallback
	}

	return value
}
