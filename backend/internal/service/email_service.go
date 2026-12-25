package service

import (
	"crypto/tls"
	"fmt"
	"html"
	"net"
	"net/mail"
	"net/smtp"
	"net/url"
	"strings"
	"time"

	"stockflow/backend/internal/config"
)

type EmailService struct {
	host     string
	port     string
	username string
	password string
	from     string
}

func NewEmailService(cfg *config.Config) *EmailService {
	return &EmailService{
		host:     cfg.SMTPHost,
		port:     fmt.Sprintf("%d", cfg.SMTPPort),
		username: cfg.SMTPUsername,
		password: cfg.SMTPPassword,
		from:     cfg.SMTPFrom,
	}
}

func (s *EmailService) SendPasswordResetEmail(
	to string,
	resetURL string,
) error {
	// Parse alamat pengirim dan penerima.
	fromAddress, err := mail.ParseAddress(s.from)
	if err != nil {
		return fmt.Errorf("format SMTP_FROM tidak valid: %w", err)
	}

	toAddress, err := mail.ParseAddress(to)
	if err != nil {
		return fmt.Errorf("format email penerima tidak valid: %w", err)
	}

	parsedURL, err := url.ParseRequestURI(resetURL)
	if err != nil {
		return fmt.Errorf("reset URL tidak valid: %w", err)
	}

	if parsedURL.Scheme != "https" && parsedURL.Scheme != "http" {
		return fmt.Errorf("scheme reset URL tidak valid")
	}

	if parsedURL.Host == "" {
		return fmt.Errorf("host reset URL tidak valid")
	}

	address := net.JoinHostPort(s.host, s.port)

	auth := smtp.PlainAuth(
		"",
		s.username,
		s.password,
		s.host,
	)

	conn, err := net.DialTimeout(
		"tcp",
		address,
		10*time.Second,
	)
	if err != nil {
		return fmt.Errorf("gagal terhubung ke SMTP: %w", err)
	}
	defer conn.Close()

	if err := conn.SetDeadline(
		time.Now().Add(15 * time.Second),
	); err != nil {
		return fmt.Errorf("gagal mengatur SMTP deadline: %w", err)
	}

	client, err := smtp.NewClient(conn, s.host)
	if err != nil {
		return fmt.Errorf("gagal membuat SMTP client: %w", err)
	}
	defer client.Close()

	if err := client.Hello("stockflow.local"); err != nil {
		return fmt.Errorf("SMTP hello gagal: %w", err)
	}

	ok, _ := client.Extension("STARTTLS")
	if !ok {
		return fmt.Errorf("server SMTP tidak mendukung STARTTLS")
	}

	tlsConfig := &tls.Config{
		ServerName: s.host,
		MinVersion: tls.VersionTLS12,
	}

	if err := client.StartTLS(tlsConfig); err != nil {
		return fmt.Errorf("SMTP STARTTLS gagal: %w", err)
	}

	if err := client.Auth(auth); err != nil {
		return fmt.Errorf("SMTP authentication gagal: %w", err)
	}

	// Envelope sender hanya menggunakan alamat email,
	// bukan format "Nama <email>".
	if err := client.Mail(fromAddress.Address); err != nil {
		return fmt.Errorf("SMTP sender gagal: %w", err)
	}

	if err := client.Rcpt(toAddress.Address); err != nil {
		return fmt.Errorf("SMTP recipient gagal: %w", err)
	}

	writer, err := client.Data()
	if err != nil {
		return fmt.Errorf("SMTP data gagal: %w", err)
	}

	subject := "Reset Password - StockFlow"

	// Escape URL sebelum dimasukkan ke dalam HTML.
	safeResetURL := html.EscapeString(resetURL)

	body := fmt.Sprintf(`
		<!DOCTYPE html>
		<html>
		<body>
			<h2>Reset Password StockFlow</h2>

			<p>
				Kami menerima permintaan untuk mengatur ulang
				password akun StockFlow kamu.
			</p>

			<p>
				Klik tombol berikut untuk membuat password baru:
			</p>

			<p>
				<a href="%s"
					style="
						display: inline-block;
						padding: 12px 20px;
						background-color: #2563eb;
						color: white;
						text-decoration: none;
						border-radius: 6px;
					">
					Reset Password
				</a>
			</p>

			<p>
				Link ini hanya berlaku selama 30 menit
				dan hanya dapat digunakan satu kali.
			</p>

			<p>
				Jika kamu tidak meminta reset password,
				abaikan email ini.
			</p>

			<p>Salam,<br>Tim StockFlow</p>
		</body>
		</html>
		`, safeResetURL,
	)

	message := strings.Join([]string{
		"From: " + fromAddress.String(),
		"To: " + toAddress.String(),
		"Subject: " + subject,
		"MIME-Version: 1.0",
		"Content-Type: text/html; charset=UTF-8",
		"",
		body,
	}, "\r\n")

	if _, err := writer.Write([]byte(message)); err != nil {
		_ = writer.Close()
		return fmt.Errorf("gagal menulis email: %w", err)
	}

	if err := writer.Close(); err != nil {
		return fmt.Errorf("gagal mengirim email: %w", err)
	}

	if err := client.Quit(); err != nil {
		return fmt.Errorf("SMTP quit gagal: %w", err)
	}

	return nil
}
