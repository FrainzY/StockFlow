package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"stockflow/backend/internal/config"
	"stockflow/backend/internal/database"
	"stockflow/backend/internal/handler"
	"stockflow/backend/internal/repository"
	"stockflow/backend/internal/router"
	"stockflow/backend/internal/service"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("gagal memuat konfigurasi: %v", err)
	}

	db, err := database.NewPostgresPool(cfg)
	if err != nil {
		log.Fatalf("gagal membuat koneksi ke database: %v", err)
	}
	defer db.Close()

	log.Println("koneksi ke database berhasil")

	jwtService, err := service.NewJWTService(
		cfg.JWTSecret,
		cfg.JWTExpiresIn,
	)
	if err != nil {
		log.Fatalf("gagal membuat JWT service: %v", err)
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
	)

	server := &http.Server{
		Addr:              ":" + cfg.AppPort,
		Handler:           r,
		ReadHeaderTimeout: 5 * time.Second,
	}

	go func() {
		log.Printf("server berjalan di http://localhost:%s", cfg.AppPort)

		if err := server.ListenAndServe(); err != nil &&
			!errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("HTTP server error: %v", err)
		}
	}()

	stop := make(chan os.Signal, 1)

	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)

	<-stop

	log.Println("mematikan server...")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := server.Shutdown(ctx); err != nil {
		log.Printf("gagal mematikan server: %v", err)
	}

	log.Println("server dimatikan")
}
