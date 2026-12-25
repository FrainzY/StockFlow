package service

import (
	"context"
	"errors"

	"stockflow/backend/internal/repository"
)

type TransactionService struct {
	transactionRepository *repository.TransactionRepository
}

var ErrTransactionInvalidPagination = errors.New("pagination tidak valid")

func NewTransactionService(
	transactionRepository *repository.TransactionRepository,
) *TransactionService {
	return &TransactionService{
		transactionRepository: transactionRepository,
	}
}

func (s *TransactionService) GetAll(
	ctx context.Context,
	page int,
	limit int,
	search string,
	transactionType string,
) ([]repository.TransactionHistory, int64, error) {
	maxInt := int(^uint(0) >> 1)

	if page < 1 || limit < 1 || limit > 100 {
		return nil, 0, ErrTransactionInvalidPagination
	}

	if page-1 > maxInt/limit {
		return nil, 0, ErrTransactionInvalidPagination
	}

	return s.transactionRepository.FindAll(
		ctx,
		page,
		limit,
		search,
		transactionType,
	)
}
