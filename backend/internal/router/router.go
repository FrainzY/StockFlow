package router

import (
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"

	"stockflow/backend/internal/config"
	"stockflow/backend/internal/handler"
	"stockflow/backend/internal/middleware"
	"stockflow/backend/internal/repository"
	"stockflow/backend/internal/service"

	swaggerFiles "github.com/swaggo/files"
	ginSwagger "github.com/swaggo/gin-swagger"
)

func New(
	cfg *config.Config,
	db *pgxpool.Pool,
	authHandler *handler.AuthHandler,
	jwtService *service.JWTService,
	categoryHandler *handler.CategoryHandler,
	unitHandler *handler.UnitHandler,
	productHandler *handler.ProductHandler,
	warehouseHandler *handler.WarehouseHandler,
	inventoryHandler *handler.InventoryHandler,
	stockInHandler *handler.StockInHandler,
	stockOutHandler *handler.StockOutHandler,
	stockAdjustmentHandler *handler.StockAdjustmentHandler,
	stockTransferHandler *handler.StockTransferHandler,
	dashboardHandler *handler.DashboardHandler,
	transactionHandler *handler.TransactionHandler,
	notificationHandler *handler.NotificationHandler,
	userHandler *handler.UserHandler,
	userRepository *repository.UserRepository,
) *gin.Engine {
	if cfg.AppEnv == "production" {
		gin.SetMode(gin.ReleaseMode)
	} else {
		gin.SetMode(gin.DebugMode)
	}

	r := gin.New()
	if err := r.SetTrustedProxies(nil); err != nil {
		panic(err)
	}

	r.Use(gin.Logger())
	r.Use(gin.Recovery())

	r.Use(cors.New(cors.Config{
		AllowOrigins: []string{
			cfg.FrontendURL,
		},
		AllowMethods: []string{
			"GET",
			"POST",
			"PUT",
			"PATCH",
			"DELETE",
			"OPTIONS",
		},
		AllowHeaders: []string{
			"Origin",
			"Content-Type",
			"Authorization",
		},
		ExposeHeaders: []string{
			"Content-Length",
		},
		AllowCredentials: false,
	}))

	// Swagger Documentation
	r.GET("/swagger/*any", ginSwagger.WrapHandler(swaggerFiles.Handler))

	loginLimiter := middleware.NewRateLimiter(5, time.Minute)
	forgotPasswordLimiter := middleware.NewRateLimiter(3, time.Minute)
	resetPasswordLimiter := middleware.NewRateLimiter(5, time.Minute)
	refreshLimiter := middleware.NewRateLimiter(10, time.Minute)

	api := r.Group("/api/v1")
	{
		healthHandler := handler.NewHealthHandler(db)
		api.GET("/health", healthHandler.Check)
		api.GET("/health/db", healthHandler.CheckDatabase)

		auth := api.Group("/auth")
		{
			auth.POST(
				"/login",
				loginLimiter.Middleware(),
				authHandler.Login,
			)

			auth.POST(
				"/refresh",
				refreshLimiter.Middleware(),
				authHandler.Refresh,
			)

			auth.POST("/logout", authHandler.Logout)

			auth.POST(
				"/forgot-password",
				forgotPasswordLimiter.Middleware(),
				authHandler.ForgotPassword,
			)

			auth.POST(
				"/reset-password",
				resetPasswordLimiter.Middleware(),
				authHandler.ResetPassword,
			)
		}

		protected := r.Group("/api/v1")
		protected.Use(middleware.AuthMiddleware(jwtService, userRepository))
		{
			protected.GET("/auth/me", authHandler.Me)

			// Categories
			categories := protected.Group("/categories")
			{
				categories.GET("", categoryHandler.GetAll)
				categories.GET("/:id", categoryHandler.GetByID)

				categories.POST(
					"",
					middleware.RequireRoles("admin", "manager"),
					categoryHandler.Create,
				)

				categories.PUT(
					"/:id",
					middleware.RequireRoles("admin", "manager"),
					categoryHandler.Update,
				)

				categories.PATCH(
					"/:id/status",
					middleware.RequireRoles("admin", "manager"),
					categoryHandler.UpdateStatus,
				)
			}

			// Units
			units := protected.Group("/units")
			{
				units.GET("", unitHandler.GetAll)
				units.GET("/:id", unitHandler.GetByID)

				units.POST(
					"",
					middleware.RequireRoles("admin", "manager"),
					unitHandler.Create,
				)

				units.PUT(
					"/:id",
					middleware.RequireRoles("admin", "manager"),
					unitHandler.Update,
				)

				units.PATCH(
					"/:id/status",
					middleware.RequireRoles("admin", "manager"),
					unitHandler.UpdateStatus,
				)
			}

			// Products
			products := protected.Group("/products")
			{
				products.GET("", productHandler.GetAll)
				products.GET("/:id", productHandler.GetByID)

				products.POST(
					"",
					middleware.RequireRoles("admin", "manager"),
					productHandler.Create,
				)

				products.PUT(
					"/:id",
					middleware.RequireRoles("admin", "manager"),
					productHandler.Update,
				)

				products.PATCH(
					"/:id/status",
					middleware.RequireRoles("admin", "manager"),
					productHandler.UpdateStatus,
				)
			}

			// Warehouses
			warehouses := protected.Group("/warehouses")
			{
				warehouses.GET("", warehouseHandler.GetAll)
				warehouses.GET("/:id", warehouseHandler.GetByID)

				warehouses.POST(
					"",
					middleware.RequireRoles("admin", "manager"),
					warehouseHandler.Create,
				)

				warehouses.PUT(
					"/:id",
					middleware.RequireRoles("admin", "manager"),
					warehouseHandler.Update,
				)

				warehouses.PATCH(
					"/:id/status",
					middleware.RequireRoles("admin", "manager"),
					warehouseHandler.UpdateStatus,
				)
			}

			// Inventory
			inventory := protected.Group("/inventory")
			{
				inventory.GET("", inventoryHandler.GetAll)
				inventory.GET("/:id", inventoryHandler.GetByID)
				inventory.GET("/product/:productId", inventoryHandler.GetByProductID)
				inventory.GET("/warehouse/:warehouseId", inventoryHandler.GetByWarehouseID)
			}

			// Stock In
			stockIn := protected.Group("/stock-in")
			{
				stockIn.GET("", stockInHandler.GetAll)
				stockIn.GET("/:id", stockInHandler.GetByID)
				stockIn.POST(
					"",
					middleware.RequireRoles("admin", "manager"),
					stockInHandler.Create,
				)
			}

			// Stock Out
			stockOut := protected.Group("/stock-out")
			{
				stockOut.GET("", stockOutHandler.GetAll)
				stockOut.GET("/:id", stockOutHandler.GetByID)
				stockOut.POST(
					"",
					middleware.RequireRoles("admin", "manager"),
					stockOutHandler.Create,
				)
			}

			// Stock Adjustment
			adjustment := protected.Group("/stock-adjustments")
			{
				adjustment.GET("", stockAdjustmentHandler.GetAll)
				adjustment.GET("/:id", stockAdjustmentHandler.GetByID)

				adjustment.POST(
					"",
					middleware.RequireRoles("admin", "manager"),
					stockAdjustmentHandler.Create,
				)
			}

			// Stock Transfer
			transfer := protected.Group("/stock-transfers")
			{
				transfer.GET("", stockTransferHandler.GetAll)
				transfer.GET("/:id", stockTransferHandler.GetByID)

				transfer.POST(
					"",
					middleware.RequireRoles("admin", "manager"),
					stockTransferHandler.Create,
				)
			}

			// Dashboard
			dashboard := protected.Group("/dashboard")
			{
				dashboard.GET("/summary", dashboardHandler.GetSummary)
				dashboard.GET("/low-stock", dashboardHandler.GetLowStock)
				dashboard.GET("/recent-transactions", dashboardHandler.GetRecentTransactions)
			}

			// Transactions
			transactions := protected.Group("/transactions")
			{
				transactions.GET("", transactionHandler.GetAll)
			}

			// Notifications
			notifications := protected.Group("/notifications")
			{
				notifications.GET("", notificationHandler.GetAll)
				notifications.GET("/unread-count", notificationHandler.GetUnreadCount)

				notifications.PATCH("/:id/read", notificationHandler.MarkAsRead)
				notifications.PATCH("/read-all", notificationHandler.MarkAllAsRead)
			}

			// User Management (Admin Only)
			users := protected.Group("/users")
			users.Use(middleware.RequireRoles("admin"))
			{
				users.GET("", userHandler.GetAll)
				users.POST("", userHandler.Create)
				users.PUT("/:id", userHandler.Update)
				users.PATCH("/:id/status", userHandler.UpdateStatus)
			}
		}
	}

	return r
}
