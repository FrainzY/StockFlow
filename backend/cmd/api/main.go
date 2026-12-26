package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	docs "stockflow/backend/docs"

	"stockflow/backend/internal/config"
	"stockflow/backend/internal/database"
	"stockflow/backend/internal/handler"
	"stockflow/backend/internal/repository"
	"stockflow/backend/internal/router"
	"stockflow/backend/internal/service"
)

const (
	shutdownTimeout = 10 * time.Second
)

// @title StockFlow API
// @version 1.0
// @description REST API documentation for StockFlow Inventory & Warehouse Management System.
// @termsOfService http://swagger.io/terms/

// @contact.name StockFlow Development

// @BasePath /api/v1

// @securityDefinitions.apikey BearerAuth
// @in header
// @name Authorization
// @description Enter your JWT token using this format: Bearer <your_access_token>

func main() {
	if err := run(); err != nil {
		log.Fatalf("aplikasi berhenti: %v", err)
	}
}

func run() error {
	cfg, err := config.Load()
	if err != nil {
		return fmt.Errorf("gagal memuat konfigurasi: %w", err)
	}

	docs.SwaggerInfo.Title = "StockFlow API"
	docs.SwaggerInfo.Version = "1.0"
	docs.SwaggerInfo.Description = "REST API documentation for StockFlow Inventory & Warehouse Management System."
	docs.SwaggerInfo.Host = "localhost:" + cfg.AppPort
	docs.SwaggerInfo.BasePath = "/api/v1"

	db, err := database.NewPostgresPool(cfg)
	if err != nil {
		return fmt.Errorf("gagal membuat koneksi database: %w", err)
	}
	defer db.Close()

	log.Println("koneksi ke database berhasil")

	jwtService, err := service.NewJWTService(
		cfg.JWTSecret,
		cfg.JWTExpiresIn,
	)
	if err != nil {
		return fmt.Errorf("gagal membuat JWT service: %w", err)
	}

	userRepository := repository.NewUserRepository(db)
	refreshTokenRepository := repository.NewRefreshTokenRepository(db)
	refreshTokenService := service.NewRefreshTokenService()

	authService := service.NewAuthService(
		db,
		userRepository,
		refreshTokenRepository,
		jwtService,
		refreshTokenService,
	)

	passwordResetTokenRepository := repository.NewPasswordResetTokenRepository(db)
	passwordResetTokenService := service.NewPasswordResetTokenService()
	emailService := service.NewEmailService(cfg)

	passwordResetService := service.NewPasswordResetService(
		db,
		userRepository,
		passwordResetTokenRepository,
		refreshTokenRepository,
		passwordResetTokenService,
		emailService,
		cfg.FrontendURL,
	)

	authHandler := handler.NewAuthHandler(
		authService,
		passwordResetService,
	)

	userService := service.NewUserService(
		db,
		userRepository,
		refreshTokenRepository,
	)
	userHandler := handler.NewUserHandler(userService)

	categoryRepository := repository.NewCategoryRepository(db)
	categoryService := service.NewCategoryService(categoryRepository)
	categoryHandler := handler.NewCategoryHandler(categoryService)

	unitRepository := repository.NewUnitRepository(db)
	unitService := service.NewUnitService(unitRepository)
	unitHandler := handler.NewUnitHandler(unitService)

	productRepository := repository.NewProductRepository(db)
	productService := service.NewProductService(
		productRepository,
		categoryRepository,
		unitRepository,
	)
	productHandler := handler.NewProductHandler(productService)

	warehouseRepository := repository.NewWarehouseRepository(db)
	warehouseService := service.NewWarehouseService(warehouseRepository)
	warehouseHandler := handler.NewWarehouseHandler(warehouseService)

	inventoryRepository := repository.NewInventoryRepository(db)
	inventoryService := service.NewInventoryService(
		inventoryRepository,
		productRepository,
		warehouseRepository,
	)
	inventoryHandler := handler.NewInventoryHandler(inventoryService)

	notificationRepository := repository.NewNotificationRepository(db)
	notificationService := service.NewNotificationService(notificationRepository)
	notificationHandler := handler.NewNotificationHandler(notificationService)

	stockInRepository := repository.NewStockInRepository(
		db,
		notificationRepository,
	)
	stockInService := service.NewStockInService(
		stockInRepository,
		productRepository,
		warehouseRepository,
	)
	stockInHandler := handler.NewStockInHandler(stockInService)

	stockOutRepository := repository.NewStockOutRepository(
		db,
		notificationRepository,
	)
	stockOutService := service.NewStockOutService(
		stockOutRepository,
		productRepository,
		warehouseRepository,
	)
	stockOutHandler := handler.NewStockOutHandler(stockOutService)

	stockAdjustmentRepository := repository.NewStockAdjustmentRepository(
		db,
		notificationRepository,
	)
	stockAdjustmentService := service.NewStockAdjustmentService(
		stockAdjustmentRepository,
		productRepository,
		warehouseRepository,
	)
	stockAdjustmentHandler := handler.NewStockAdjustmentHandler(
		stockAdjustmentService,
	)

	stockTransferRepository := repository.NewStockTransferRepository(
		db,
		notificationRepository,
	)
	stockTransferService := service.NewStockTransferService(
		stockTransferRepository,
		productRepository,
		warehouseRepository,
	)
	stockTransferHandler := handler.NewStockTransferHandler(
		stockTransferService,
	)

	dashboardRepository := repository.NewDashboardRepository(db)
	dashboardService := service.NewDashboardService(dashboardRepository)
	dashboardHandler := handler.NewDashboardHandler(dashboardService)

	transactionRepository := repository.NewTransactionRepository(db)
	transactionService := service.NewTransactionService(transactionRepository)
	transactionHandler := handler.NewTransactionHandler(transactionService)

	r := router.New(
		cfg,
		db,
		authHandler,
		jwtService,
		categoryHandler,
		unitHandler,
		productHandler,
		warehouseHandler,
		inventoryHandler,
		stockInHandler,
		stockOutHandler,
		stockAdjustmentHandler,
		stockTransferHandler,
		dashboardHandler,
		transactionHandler,
		notificationHandler,
		userHandler,
		userRepository,
	)

	server := &http.Server{
		Addr:              ":" + cfg.AppPort,
		Handler:           r,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	serverErrors := make(chan error, 1)

	go func() {
		log.Printf("server berjalan di http://localhost:%s", cfg.AppPort)

		if err := server.ListenAndServe(); err != nil &&
			!errors.Is(err, http.ErrServerClosed) {
			serverErrors <- fmt.Errorf("HTTP server gagal: %w", err)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)
	defer signal.Stop(stop)

	select {
	case err := <-serverErrors:
		return err

	case sig := <-stop:
		log.Printf("menerima signal %s, memulai graceful shutdown", sig)
	}

	ctx, cancel := context.WithTimeout(
		context.Background(),
		shutdownTimeout,
	)
	defer cancel()

	if err := server.Shutdown(ctx); err != nil {
		log.Printf("graceful shutdown gagal: %v", err)

		if closeErr := server.Close(); closeErr != nil {
			return fmt.Errorf(
				"gagal menghentikan HTTP server: %w",
				closeErr,
			)
		}

		return fmt.Errorf("graceful shutdown melewati batas waktu: %w", err)
	}

	log.Println("HTTP server berhasil dihentikan")

	return nil
}
