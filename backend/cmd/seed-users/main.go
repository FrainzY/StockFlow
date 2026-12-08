package main

import (
	"bufio"
	"context"
	"database/sql"
	"fmt"
	"os"
	"strings"

	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/joho/godotenv"
	"golang.org/x/crypto/bcrypt"
	"golang.org/x/term"
)

func main() {
	if err := godotenv.Load("../.env"); err != nil {
		fmt.Println("Gagal membaca .env:", err)
		return
	}

	db, err := sql.Open("pgx", fmt.Sprintf(
		"postgres://%s:%s@%s:%s/%s?sslmode=disable",
		os.Getenv("POSTGRES_USER"),
		os.Getenv("POSTGRES_PASSWORD"),
		os.Getenv("POSTGRES_HOST"),
		os.Getenv("POSTGRES_PORT"),
		os.Getenv("POSTGRES_DB"),
	))
	if err != nil {
		fmt.Println("Gagal membuka koneksi database:", err)
		return
	}
	defer db.Close()

	ctx := context.Background()

	if err := db.PingContext(ctx); err != nil {
		fmt.Println("Gagal terhubung ke database:", err)
		return
	}

	reader := bufio.NewReader(os.Stdin)

	fmt.Print("Masukkan nama user: ")
	name, _ := reader.ReadString('\n')
	name = strings.TrimSpace(name)

	fmt.Print("Masukkan email user: ")
	email, _ := reader.ReadString('\n')
	email = strings.ToLower(strings.TrimSpace(email))

	fmt.Print("Pilih role (manager/staff): ")
	role, _ := reader.ReadString('\n')
	role = strings.ToLower(strings.TrimSpace(role))

	if name == "" || email == "" {
		fmt.Println("Nama dan email wajib diisi.")
		return
	}

	if role != "manager" && role != "staff" {
		fmt.Println("Role hanya boleh manager atau staff.")
		return
	}

	var exists bool

	err = db.QueryRowContext(ctx, `
		SELECT EXISTS (
			SELECT 1 FROM users WHERE LOWER(email) = LOWER($1)
		)
	`, email).Scan(&exists)

	if err != nil {
		fmt.Println("Gagal memeriksa email:", err)
		return
	}

	if exists {
		fmt.Println("Email sudah digunakan. Pembuatan user dibatalkan.")
		return
	}

	fmt.Print("Masukkan password (minimal 12 karakter): ")
	passwordBytes, err := term.ReadPassword(int(os.Stdin.Fd()))
	fmt.Println()

	if err != nil {
		fmt.Println("Gagal membaca password:", err)
		return
	}

	fmt.Print("Konfirmasi password: ")
	confirmBytes, err := term.ReadPassword(int(os.Stdin.Fd()))
	fmt.Println()

	if err != nil {
		fmt.Println("Gagal membaca konfirmasi password:", err)
		return
	}

	password := string(passwordBytes)
	confirmPassword := string(confirmBytes)

	if len(password) < 12 {
		fmt.Println("Password minimal 12 karakter.")
		return
	}

	if len(password) > 72 {
		fmt.Println("Password maksimal 72 byte untuk bcrypt.")
		return
	}

	if password != confirmPassword {
		fmt.Println("Konfirmasi password tidak cocok.")
		return
	}

	hash, err := bcrypt.GenerateFromPassword(
		[]byte(password),
		bcrypt.DefaultCost,
	)
	if err != nil {
		fmt.Println("Gagal meng-hash password:", err)
		return
	}

	_, err = db.ExecContext(ctx, `
		INSERT INTO users (name, email, password_hash, role)
		VALUES ($1, $2, $3, $4)
	`, name, email, string(hash), role)

	if err != nil {
		fmt.Println("Gagal membuat user:", err)
		return
	}

	fmt.Printf("User berhasil dibuat dengan role %s.\n", role)
}
