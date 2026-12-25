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
	Name     string `json:"name"`
	Email    string `json:"email"`
	Password string `json:"password"`
	Role     string `json:"role"`
	Status   string `json:"status"`
}

type updateUserRequest struct {
	Name  string `json:"name"`
	Email string `json:"email"`
	Role  string `json:"role"`
}

type updateUserStatusRequest struct {
	Status string `json:"status"`
}

// Response DTO
// PasswordHash sengaja tidak disertakan.

type userResponse struct {
	ID        int64     `json:"id"`
	Name      string    `json:"name"`
	Email     string    `json:"email"`
	Role      string    `json:"role"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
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

// GET /users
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

// POST /users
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

// PUT /users/:id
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

// PATCH /users/:id/status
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

// Mengambil user ID dari context JWT middleware.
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

// Error mapping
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
