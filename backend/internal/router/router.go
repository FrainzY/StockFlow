package router

import (
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"

	"stockflow/backend/internal/handler"
	"stockflow/backend/internal/middleware"
	"stockflow/backend/internal/service"
)

func New(
	db *pgxpool.Pool,
	authHandler *handler.AuthHandler,
	jwtService *service.JWTService,
	categoryHandler *handler.CategoryHandler,
	unitHandler *handler.UnitHandler,
	productHandler *handler.ProductHandler,
) *gin.Engine {
	r := gin.New()

	r.Use(gin.Logger())
	r.Use(gin.Recovery())

	api := r.Group("/api/v1")
	{
		healthHandler := handler.NewHealthHandler(db)
		api.GET("/health", healthHandler.Check)
		api.GET("/health/db", healthHandler.CheckDatabase)

		auth := api.Group("/auth")
		{
			auth.POST("/login", authHandler.Login)
			auth.POST("/refresh", authHandler.Refresh)
			auth.POST("/logout", authHandler.Logout)
		}

		protected := api.Group("")
		protected.Use(middleware.AuthMiddleware(jwtService))
		{
			protected.GET("/auth/me", authHandler.Me)

			// Categories - semua role yang sudah login boleh membaca.
			protected.GET("/categories", categoryHandler.GetAll)
			protected.GET("/categories/:id", categoryHandler.GetByID)

			// Categories - hanya admin dan manager yang boleh mengubah.
			protected.POST(
				"/categories",
				middleware.RequireRoles("admin", "manager"),
				categoryHandler.Create,
			)

			protected.PUT(
				"/categories/:id",
				middleware.RequireRoles("admin", "manager"),
				categoryHandler.Update,
			)

			protected.PATCH(
				"/categories/:id/status",
				middleware.RequireRoles("admin", "manager"),
				categoryHandler.UpdateStatus,
			)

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
		}
	}

	return r
}
