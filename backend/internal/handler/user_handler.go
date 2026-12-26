package handler

import (
	"errors"
	"log"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"

	"stockflow/backend/internal/repository"
	"stockflow/backend/internal/service"
)

type UserHandler struct {
	userService *service.UserService
}

func NewUserHandler(
	userService *service.UserService,
) *UserHandler {
	return &UserHandler{
		userService: userService,
	}
}

// Request DTO

type createUserRequest struct {
	Name     string `json:"name" binding:"required" example:"John Doe"`
	Email    string `json:"email" binding:"required,email" example:"john@example.com"`
	Password string `json:"password" binding:"required" example:"StrongPassword123"`
	Role     string `json:"role" binding:"required" example:"staff" enums:"admin,manager,staff"`
	Status   string `json:"status" example:"ACTIVE" enums:"ACTIVE,INACTIVE"`
}

type updateUserRequest struct {
	Name  string `json:"name" binding:"required" example:"John Doe"`
	Email string `json:"email" binding:"required,email" example:"john@example.com"`
	Role  string `json:"role" binding:"required" example:"manager" enums:"admin,manager,staff"`
}

type updateUserStatusRequest struct {
	Status string `json:"status" binding:"required" example:"INACTIVE" enums:"ACTIVE,INACTIVE"`
}

// Response DTO
// PasswordHash sengaja tidak disertakan.

type userResponse struct {
	ID        int64     `json:"id" example:"4"`
	Name      string    `json:"name" example:"John Doe"`
	Email     string    `json:"email" example:"john@example.com"`
	Role      string    `json:"role" example:"staff"`
	Status    string    `json:"status" example:"ACTIVE"`
	CreatedAt time.Time `json:"created_at" example:"2026-12-26T09:00:00Z"`
}

func toUserResponse(user repository.User) userResponse {
	return userResponse{
		ID:        user.ID,
		Name:      user.Name,
		Email:     user.Email,
		Role:      user.Role,
		Status:    user.Status,
		CreatedAt: user.CreatedAt,
	}
}

type UserSuccessResponse struct {
	Status  string       `json:"status" example:"success"`
	Message string       `json:"message,omitempty" example:"User berhasil dibuat"`
	Data    userResponse `json:"data"`
}

type UserListSuccessResponse struct {
	Status     string         `json:"status" example:"success"`
	Data       []userResponse `json:"data"`
	Pagination struct {
		Page       int   `json:"page" example:"1"`
		Limit      int   `json:"limit" example:"10"`
		Total      int64 `json:"total" example:"25"`
		TotalPages int64 `json:"total_pages" example:"3"`
	} `json:"pagination"`
}

type UserSimpleSuccessResponse struct {
	Status  string `json:"status" example:"success"`
	Message string `json:"message" example:"Status user berhasil diperbarui"`
}

type UserErrorResponse struct {
	Status  string `json:"status" example:"error"`
	Message string `json:"message" example:"Email sudah digunakan"`
}

// GetAll godoc
// @Summary Get all users
// @Description Retrieve a paginated list of users with optional search. Only administrators can access this endpoint.
// @Tags Users
// @Security BearerAuth
// @Produce json
// @Param page query int false "Page number" default(1) minimum(1)
// @Param limit query int false "Items per page" default(10) minimum(1) maximum(100)
// @Param search query string false "Search users by name or email"
// @Success 200 {object} UserListSuccessResponse
// @Failure 400 {object} UserErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 500 {object} UserErrorResponse
// @Router /users [get]
func (h *UserHandler) GetAll(c *gin.Context) {
	page, err := strconv.Atoi(c.DefaultQuery("page", "1"))
	if err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Parameter page tidak valid",
		)
		return
	}

	limit, err := strconv.Atoi(c.DefaultQuery("limit", "10"))
	if err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Parameter limit tidak valid",
		)
		return
	}

	maxInt := int(^uint(0) >> 1)

	if page <= 0 || limit <= 0 {
		respondError(
			c,
			http.StatusBadRequest,
			"Parameter pagination tidak valid",
		)
		return
	}

	if limit > 100 {
		respondError(
			c,
			http.StatusBadRequest,
			"Limit maksimal adalah 100",
		)
		return
	}

	if page-1 > maxInt/limit {
		respondError(
			c,
			http.StatusBadRequest,
			"Parameter page terlalu besar",
		)
		return
	}

	offset := (page - 1) * limit
	search := c.Query("search")

	users, total, err := h.userService.GetAll(
		c.Request.Context(),
		search,
		limit,
		offset,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	data := make([]userResponse, 0, len(users))
	for _, user := range users {
		data = append(data, toUserResponse(user))
	}

	respondPaginated(c, data, page, limit, total)
}

// Create godoc
// @Summary Create a user
// @Description Create a new user account. Only administrators can access this endpoint. Password hashes are never included in responses.
// @Tags Users
// @Security BearerAuth
// @Accept json
// @Produce json
// @Param request body createUserRequest true "User data"
// @Success 201 {object} UserSuccessResponse
// @Failure 400 {object} UserErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 409 {object} UserErrorResponse
// @Failure 500 {object} UserErrorResponse
// @Router /users [post]
func (h *UserHandler) Create(c *gin.Context) {
	var req createUserRequest

	if err := bindAuthJSON(c, &req); err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Format request tidak valid",
		)
		return
	}

	user, err := h.userService.Create(
		c.Request.Context(),
		service.CreateUserInput{
			Name:     req.Name,
			Email:    req.Email,
			Password: req.Password,
			Role:     req.Role,
			Status:   req.Status,
		},
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusCreated,
		"User berhasil dibuat",
		toUserResponse(*user),
	)
}

// Update godoc
// @Summary Update a user
// @Description Update a user's name, email, and role. Only administrators can access this endpoint. Password is not modified by this operation.
// @Tags Users
// @Security BearerAuth
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Param request body updateUserRequest true "Updated user data"
// @Success 200 {object} UserSuccessResponse
// @Failure 400 {object} UserErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} AuthErrorResponse
// @Failure 404 {object} UserErrorResponse
// @Failure 409 {object} UserErrorResponse
// @Failure 500 {object} UserErrorResponse
// @Router /users/{id} [put]
func (h *UserHandler) Update(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(
			c,
			http.StatusBadRequest,
			"ID user tidak valid",
		)
		return
	}

	var req updateUserRequest

	if err := bindJSON(c, &req); err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Format request tidak valid",
		)
		return
	}

	user, err := h.userService.Update(
		c.Request.Context(),
		id,
		service.UpdateUserInput{
			Name:  req.Name,
			Email: req.Email,
			Role:  req.Role,
		},
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"User berhasil diperbarui",
		toUserResponse(*user),
	)
}

// UpdateStatus godoc
// @Summary Update user status
// @Description Activate or deactivate a user account. Only administrators can access this endpoint. Administrators cannot deactivate themselves or deactivate the last active administrator.
// @Tags Users
// @Security BearerAuth
// @Accept json
// @Produce json
// @Param id path int true "User ID"
// @Param request body updateUserStatusRequest true "New user status"
// @Success 200 {object} UserSimpleSuccessResponse
// @Failure 400 {object} UserErrorResponse
// @Failure 401 {object} AuthErrorResponse
// @Failure 403 {object} UserErrorResponse
// @Failure 404 {object} UserErrorResponse
// @Failure 409 {object} UserErrorResponse
// @Failure 500 {object} UserErrorResponse
// @Router /users/{id}/status [patch]
func (h *UserHandler) UpdateStatus(c *gin.Context) {
	id, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || id <= 0 {
		respondError(
			c,
			http.StatusBadRequest,
			"ID user tidak valid",
		)
		return
	}

	var req updateUserStatusRequest

	if err := bindJSON(c, &req); err != nil {
		respondError(
			c,
			http.StatusBadRequest,
			"Format request tidak valid",
		)
		return
	}

	currentUserID, exists := getCurrentUserID(c)
	if !exists {
		respondError(
			c,
			http.StatusUnauthorized,
			"Identitas user tidak ditemukan",
		)
		return
	}

	err = h.userService.UpdateStatus(
		c.Request.Context(),
		id,
		req.Status,
		currentUserID,
	)
	if err != nil {
		h.handleError(c, err)
		return
	}

	respondSuccess(
		c,
		http.StatusOK,
		"Status user berhasil diperbarui",
		nil,
	)
}

// getCurrentUserID retrieves the user ID from the JWT middleware context.
func getCurrentUserID(c *gin.Context) (int64, bool) {
	value, exists := c.Get("user_id")
	if !exists {
		return 0, false
	}

	switch id := value.(type) {
	case int64:
		return id, id > 0
	case int:
		return int64(id), id > 0
	default:
		return 0, false
	}
}

// handleError maps service errors to HTTP responses.
func (h *UserHandler) handleError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, service.ErrUserNotFound):
		respondError(
			c,
			http.StatusNotFound,
			err.Error(),
		)

	case errors.Is(err, service.ErrEmailAlreadyExists):
		respondError(
			c,
			http.StatusConflict,
			"Email sudah digunakan",
		)

	case errors.Is(err, service.ErrLastActiveAdmin):
		respondError(
			c,
			http.StatusConflict,
			"Tidak dapat mengubah admin aktif terakhir",
		)

	case errors.Is(err, service.ErrCannotDeactivateSelf):
		respondError(
			c,
			http.StatusForbidden,
			err.Error(),
		)

	case errors.Is(err, service.ErrInvalidUserInput):
		respondError(
			c,
			http.StatusBadRequest,
			err.Error(),
		)

	default:
		log.Printf("ERROR UserHandler: %+v", err)

		respondError(
			c,
			http.StatusInternalServerError,
			"Terjadi kesalahan pada server",
		)
	}
}
