package service

import (
	"context"
	"errors"
	"strings"
	"unicode/utf8"

	"stockflow/backend/internal/repository"
)

var (
	ErrCategoryNotFound    = errors.New("kategori tidak ditemukan")
	ErrCategoryNameEmpty   = errors.New("nama kategori wajib diisi")
	ErrCategoryNameTooLong = errors.New("nama kategori maksimal 100 karakter")
	ErrCategoryDuplicate   = errors.New("nama kategori sudah digunakan")
	ErrInvalidPagination   = errors.New("parameter pagination tidak valid")
)

type CategoryService struct {
	categoryRepository *repository.CategoryRepository
}

func NewCategoryService(
	categoryRepository *repository.CategoryRepository,
) *CategoryService {
	return &CategoryService{
		categoryRepository: categoryRepository,
	}
}

func (s *CategoryService) GetAll(
	ctx context.Context,
	page, limit int,
	search string,
) ([]repository.Category, int64, error) {
	if page < 1 || limit < 1 || limit > 100 {
		return nil, 0, ErrInvalidPagination
	}

	maxInt := int(^uint(0) >> 1)

	if page-1 > maxInt/limit {
		return nil, 0, ErrInvalidPagination
	}

	offset := (page - 1) * limit

	search = strings.TrimSpace(search)

	return s.categoryRepository.FindAll(
		ctx,
		limit,
		offset,
		search,
	)
}

func (s *CategoryService) GetByID(
	ctx context.Context,
	id int64,
) (*repository.Category, error) {
	if id <= 0 {
		return nil, ErrCategoryNotFound
	}

	category, err := s.categoryRepository.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if category == nil {
		return nil, ErrCategoryNotFound
	}

	return category, nil
}

func (s *CategoryService) Create(
	ctx context.Context,
	name, description string,
) (*repository.Category, error) {
	name = strings.TrimSpace(name)
	description = strings.TrimSpace(description)

	if err := validateCategoryName(name); err != nil {
		return nil, err
	}

	duplicate, err := s.categoryRepository.IsDuplicateName(ctx, name, 0)
	if err != nil {
		return nil, err
	}

	if duplicate {
		return nil, ErrCategoryDuplicate
	}

	category := &repository.Category{
		Name:        name,
		Description: description,
	}

	if err := s.categoryRepository.Create(ctx, category); err != nil {
		if repository.IsUniqueViolation(err) {
			return nil, ErrCategoryDuplicate
		}

		return nil, err
	}

	return category, nil
}

func (s *CategoryService) Update(
	ctx context.Context,
	id int64,
	name, description string,
) (*repository.Category, error) {
	name = strings.TrimSpace(name)
	description = strings.TrimSpace(description)

	if err := validateCategoryName(name); err != nil {
		return nil, err
	}

	category, err := s.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	duplicate, err := s.categoryRepository.IsDuplicateName(ctx, name, id)
	if err != nil {
		return nil, err
	}

	if duplicate {
		return nil, ErrCategoryDuplicate
	}

	category.Name = name
	category.Description = description

	if err := s.categoryRepository.Update(ctx, category); err != nil {
		if errors.Is(err, repository.ErrCategoryNotFound) {
			return nil, ErrCategoryNotFound
		}

		if repository.IsUniqueViolation(err) {
			return nil, ErrCategoryDuplicate
		}

		return nil, err
	}

	return category, nil
}

func (s *CategoryService) UpdateStatus(
	ctx context.Context,
	id int64,
	isActive bool,
) (*repository.Category, error) {
	category, err := s.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if err := s.categoryRepository.UpdateStatus(ctx, id, isActive); err != nil {
		if errors.Is(err, repository.ErrCategoryNotFound) {
			return nil, ErrCategoryNotFound
		}

		return nil, err
	}

	category.IsActive = isActive

	return category, nil
}

func validateCategoryName(name string) error {
	if name == "" {
		return ErrCategoryNameEmpty
	}

	if utf8.RuneCountInString(name) > 100 {
		return ErrCategoryNameTooLong
	}

	return nil
}
