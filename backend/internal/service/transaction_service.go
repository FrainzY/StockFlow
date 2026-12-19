package service

import (
	"context"

	"stockflow/backend/internal/repository"
)

type TransactionService struct {
	transactionRepository *repository.TransactionRepository
}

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
	return s.transactionRepository.FindAll(
		ctx,
		page,
		limit,
		search,
		transactionType,
	)
}
