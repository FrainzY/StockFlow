package repository

import (
	"context"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/shopspring/decimal"
)

type Inventory struct {
	ID            int64           `json:"id"`
	ProductID     int64           `json:"product_id"`
	ProductSKU    string          `json:"product_sku"`
	ProductName   string          `json:"product_name"`
	CategoryName  string          `json:"category_name"`
	UnitName      string          `json:"unit_name"`
	UnitSymbol    string          `json:"unit_symbol"`
	MinStock      decimal.Decimal `json:"min_stock"`
	WarehouseID   int64           `json:"warehouse_id"`
	WarehouseCode string          `json:"warehouse_code"`
	WarehouseName string          `json:"warehouse_name"`
	Quantity      decimal.Decimal `json:"quantity"`
	UpdatedAt     time.Time       `json:"updated_at"`
}

type InventoryRepository struct {
	db *pgxpool.Pool
}

func NewInventoryRepository(db *pgxpool.Pool) *InventoryRepository {
	return &InventoryRepository{db: db}
}

func (r *InventoryRepository) FindAll(
	ctx context.Context,
	limit, offset int,
	search string,
) ([]Inventory, int64, error) {
	var total int64

	err := r.db.QueryRow(ctx, `
		SELECT COUNT(*)
		FROM inventory_stocks i
		JOIN products p ON p.id = i.product_id
		JOIN categories c ON c.id = p.category_id
		JOIN units u ON u.id = p.unit_id
		JOIN warehouses w ON w.id = i.warehouse_id
		WHERE (
			$1 = ''
			OR p.sku ILIKE '%' || $1 || '%'
			OR p.name ILIKE '%' || $1 || '%'
			OR w.code ILIKE '%' || $1 || '%'
			OR w.name ILIKE '%' || $1 || '%'
		)
	`, search).Scan(&total)
	if err != nil {
		return nil, 0, err
	}

	rows, err := r.db.Query(ctx, `
		SELECT
			i.id,
			i.product_id,
			p.sku,
			p.name,
			c.name,
			u.name,
			u.symbol,
			p.min_stock,
			i.warehouse_id,
			w.code,
			w.name,
			i.quantity,
			i.updated_at
		FROM inventory_stocks i
		JOIN products p ON p.id = i.product_id
		JOIN categories c ON c.id = p.category_id
		JOIN units u ON u.id = p.unit_id
		JOIN warehouses w ON w.id = i.warehouse_id
		WHERE (
			$1 = ''
			OR p.sku ILIKE '%' || $1 || '%'
			OR p.name ILIKE '%' || $1 || '%'
			OR w.code ILIKE '%' || $1 || '%'
			OR w.name ILIKE '%' || $1 || '%'
		)
		ORDER BY i.id DESC
		LIMIT $2 OFFSET $3
	`, search, limit, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	inventories := make([]Inventory, 0)

	for rows.Next() {
		var inventory Inventory

		err := rows.Scan(
			&inventory.ID,
			&inventory.ProductID,
			&inventory.ProductSKU,
			&inventory.ProductName,
			&inventory.CategoryName,
			&inventory.UnitName,
			&inventory.UnitSymbol,
			&inventory.MinStock,
			&inventory.WarehouseID,
			&inventory.WarehouseCode,
			&inventory.WarehouseName,
			&inventory.Quantity,
			&inventory.UpdatedAt,
		)
		if err != nil {
			return nil, 0, err
		}

		inventories = append(inventories, inventory)
	}

	if err := rows.Err(); err != nil {
		return nil, 0, err
	}

	return inventories, total, nil
}

func (r *InventoryRepository) FindByID(
	ctx context.Context,
	id int64,
) (*Inventory, error) {
	var inventory Inventory

	err := r.db.QueryRow(ctx, `
		SELECT
			i.id,
			i.product_id,
			p.sku,
			p.name,
			c.name,
			u.name,
			u.symbol,
			p.min_stock,
			i.warehouse_id,
			w.code,
			w.name,
			i.quantity,
			i.updated_at
		FROM inventory_stocks i
		JOIN products p ON p.id = i.product_id
		JOIN categories c ON c.id = p.category_id
		JOIN units u ON u.id = p.unit_id
		JOIN warehouses w ON w.id = i.warehouse_id
		WHERE i.id = $1
	`, id).Scan(
		&inventory.ID,
		&inventory.ProductID,
		&inventory.ProductSKU,
		&inventory.ProductName,
		&inventory.CategoryName,
		&inventory.UnitName,
		&inventory.UnitSymbol,
		&inventory.MinStock,
		&inventory.WarehouseID,
		&inventory.WarehouseCode,
		&inventory.WarehouseName,
		&inventory.Quantity,
		&inventory.UpdatedAt,
	)

	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	return &inventory, nil
}

func (r *InventoryRepository) FindByProductID(
	ctx context.Context,
	productID int64,
) ([]Inventory, error) {
	rows, err := r.db.Query(ctx, `
		SELECT
			i.id,
			i.product_id,
			p.sku,
			p.name,
			c.name,
			u.name,
			u.symbol,
			p.min_stock,
			i.warehouse_id,
			w.code,
			w.name,
			i.quantity,
			i.updated_at
		FROM inventory_stocks i
		JOIN products p ON p.id = i.product_id
		JOIN categories c ON c.id = p.category_id
		JOIN units u ON u.id = p.unit_id
		JOIN warehouses w ON w.id = i.warehouse_id
		WHERE i.product_id = $1
		ORDER BY w.name ASC
	`, productID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	inventories := make([]Inventory, 0)

	for rows.Next() {
		var inventory Inventory

		err := rows.Scan(
			&inventory.ID,
			&inventory.ProductID,
			&inventory.ProductSKU,
			&inventory.ProductName,
			&inventory.CategoryName,
			&inventory.UnitName,
			&inventory.UnitSymbol,
			&inventory.MinStock,
			&inventory.WarehouseID,
			&inventory.WarehouseCode,
			&inventory.WarehouseName,
			&inventory.Quantity,
			&inventory.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}

		inventories = append(inventories, inventory)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return inventories, nil
}

func (r *InventoryRepository) FindByWarehouseID(
	ctx context.Context,
	warehouseID int64,
) ([]Inventory, error) {
	rows, err := r.db.Query(ctx, `
		SELECT
			i.id,
			i.product_id,
			p.sku,
			p.name,
			c.name,
			u.name,
			u.symbol,
			p.min_stock,
			i.warehouse_id,
			w.code,
			w.name,
			i.quantity,
			i.updated_at
		FROM inventory_stocks i
		JOIN products p ON p.id = i.product_id
		JOIN categories c ON c.id = p.category_id
		JOIN units u ON u.id = p.unit_id
		JOIN warehouses w ON w.id = i.warehouse_id
		WHERE i.warehouse_id = $1
		ORDER BY p.name ASC
	`, warehouseID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	inventories := make([]Inventory, 0)

	for rows.Next() {
		var inventory Inventory

		err := rows.Scan(
			&inventory.ID,
			&inventory.ProductID,
			&inventory.ProductSKU,
			&inventory.ProductName,
			&inventory.CategoryName,
			&inventory.UnitName,
			&inventory.UnitSymbol,
			&inventory.MinStock,
			&inventory.WarehouseID,
			&inventory.WarehouseCode,
			&inventory.WarehouseName,
			&inventory.Quantity,
			&inventory.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}

		inventories = append(inventories, inventory)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	return inventories, nil
}
