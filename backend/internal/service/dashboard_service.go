package service

import (
	"context"

	"stockflow/backend/internal/repository"
)

type DashboardService struct {
	dashboardRepository *repository.DashboardRepository
}

func NewDashboardService(
	dashboardRepository *repository.DashboardRepository,
) *DashboardService {
	return &DashboardService{
		dashboardRepository: dashboardRepository,
	}
}

func (s *DashboardService) GetSummary(
	ctx context.Context,
) (*repository.DashboardSummary, error) {
	return s.dashboardRepository.GetSummary(ctx)
}

func (s *DashboardService) GetLowStock(
	ctx context.Context,
	limit, offset int,
	search string,
) ([]repository.LowStockProduct, int64, error) {
	return s.dashboardRepository.FindLowStock(ctx, limit, offset, search)
}

func (s *DashboardService) GetRecentTransactions(
	ctx context.Context,
	limit, offset int,
) ([]repository.RecentTransaction, int64, error) {
	return s.dashboardRepository.FindRecentTransactions(ctx, limit, offset)
}
