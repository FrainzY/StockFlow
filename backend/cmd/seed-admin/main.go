package main

import (
	"bufio"
	"context"
	"database/sql"
	"fmt"
	"os"
	"strings"
	"syscall"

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

	var count int
	err = db.QueryRowContext(
		ctx,
		"SELECT COUNT(*) FROM users WHERE role = 'admin'",
	).Scan(&count)

	if err != nil {
		fmt.Println("Gagal memeriksa admin:", err)
		return
	}

	if count > 0 {
		fmt.Println("Admin sudah tersedia. Bootstrap dibatalkan.")
		return
	}

	reader := bufio.NewReader(os.Stdin)

	fmt.Print("Masukkan username admin: ")
	name, _ := reader.ReadString('\n')
	name = strings.TrimSpace(name)

	fmt.Print("Masukkan email admin: ")
	email, _ := reader.ReadString('\n')
	email = strings.ToLower(strings.TrimSpace(email))

	fmt.Print("Masukkan password admin: ")
	passwordBytes, err := term.ReadPassword(int(syscall.Stdin))
	fmt.Println() // Pindah ke baris baru setelah input password

	if err != nil {
		fmt.Println("Gagal membaca password:", err)
		return
	}

	password := string(passwordBytes)

	if len(name) == 0 || len(email) == 0 || len(password) < 12 {
		fmt.Println("Nama dan email wajib diisi. Password minimal 12 karakter.")
		return
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		fmt.Println("Gagal meng-hash password:", err)
		return
	}

	_, err = db.ExecContext(
		ctx,
		"INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'admin')",
		name,
		email,
		string(hash),
	)
	if err != nil {
		fmt.Println("Gagal membuat admin:", err)
		return
	}

	fmt.Println("Bootstrap admin berhasil.")
}
