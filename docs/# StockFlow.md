# StockFlow

## Inventory & Warehouse Management System

**Project Type:** Full-Stack Web Application  
**Backend:** Golang + Gin  
**Frontend:** React + TypeScript  
**Database:** PostgreSQL  
**Architecture:** Modular Monolith  
**Project Level:** Intermediate

---

# 1. Project Overview

StockFlow adalah aplikasi Inventory & Warehouse Management System yang dirancang untuk membantu perusahaan mengelola persediaan barang di beberapa gudang.

Aplikasi ini menyediakan fasilitas untuk mengelola master data produk, memantau ketersediaan stok, mencatat barang masuk dan keluar, melakukan pemindahan stok antargudang, serta menghasilkan laporan persediaan.

Sistem dirancang untuk menggambarkan proses bisnis nyata pada perusahaan distribusi, retail, maupun manufaktur skala kecil hingga menengah.

## 1.1 Business Objectives

Tujuan utama pengembangan StockFlow:

- Memusatkan pengelolaan persediaan barang.
- Mengurangi kesalahan pencatatan stok secara manual.
- Memudahkan pemantauan persediaan di berbagai gudang.
- Menyediakan riwayat setiap perubahan stok.
- Membantu perusahaan mengidentifikasi barang yang hampir habis.
- Menyediakan laporan untuk mendukung pengambilan keputusan.

## 1.2 Scope

Versi pertama StockFlow (MVP) mencakup:

1. Authentication & Authorization.
2. User Management.
3. Product Management.
4. Category Management.
5. Unit Management.
6. Warehouse Management.
7. Inventory Management.
8. Stock In & Stock Out.
9. Stock Adjustment.
10. Stock Transfer.
11. Inventory Dashboard.
12. Stock Reports.

Fitur seperti supplier integration, purchase orders, barcode scanning, dan automatic purchasing akan dipertimbangkan untuk pengembangan berikutnya.

---

# 2. Business Roles

Sistem memiliki tiga jenis pengguna.

## 2.1 Admin

Admin bertanggung jawab atas pengelolaan sistem.

Hak akses:

- Mengelola pengguna.
- Mengelola produk, kategori, dan satuan.
- Mengelola gudang.
- Melihat seluruh transaksi.
- Melihat seluruh laporan.
- Mengakses dashboard keseluruhan.

## 2.2 Warehouse Manager

Warehouse Manager bertanggung jawab mengawasi aktivitas persediaan.

Hak akses:

- Melihat produk dan gudang.
- Melihat ketersediaan stok.
- Melakukan dan memantau transaksi persediaan.
- Melakukan stock adjustment.
- Melakukan stock transfer.
- Melihat laporan persediaan.

## 2.3 Warehouse Staff

Warehouse Staff bertanggung jawab menjalankan aktivitas operasional gudang.

Hak akses:

- Melihat produk.
- Melihat stok gudang yang ditugaskan.
- Mencatat barang masuk.
- Mencatat barang keluar.
- Melihat riwayat transaksi yang diizinkan.

---

# 3. Business Processes

## 3.1 Product Management

Admin mengelola data produk sebelum produk dapat digunakan dalam transaksi persediaan.

Setiap produk memiliki:

- SKU (Stock Keeping Unit).
- Nama produk.
- Kategori.
- Satuan.
- Minimum stock.
- Status aktif/nonaktif.

SKU harus unik untuk menghindari duplikasi identitas produk.

## 3.2 Stock In

Stock In digunakan ketika perusahaan menerima barang ke gudang.

Contoh:

Gudang Semarang menerima:

- Laptop: 20 unit.
- Mouse: 50 unit.

Sistem akan:

1. Memvalidasi produk dan gudang.
2. Membuat transaksi Stock In.
3. Menambahkan jumlah barang ke inventory.
4. Mencatat stock movement.
5. Menyimpan saldo stok setelah transaksi.

Seluruh proses harus berhasil atau dibatalkan secara keseluruhan.

## 3.3 Stock Out

Stock Out digunakan ketika barang keluar dari gudang.

Contoh:

Gudang Semarang mengeluarkan 5 unit Laptop.

Sistem harus memastikan bahwa stok tersedia sebelum melakukan pengurangan.

Stok tidak boleh menjadi negatif.

## 3.4 Stock Adjustment

Stock Adjustment digunakan untuk menyesuaikan stok sistem dengan hasil pemeriksaan fisik.

Contoh:

Stok dalam sistem: 20 unit.

Hasil stock opname: 18 unit.

Maka sistem melakukan adjustment sebesar -2 unit.

Adjustment wajib memiliki alasan agar perubahan persediaan dapat ditelusuri.

## 3.5 Stock Transfer

Stock Transfer digunakan untuk memindahkan barang dari satu gudang ke gudang lainnya.

Contoh:

Gudang Semarang memindahkan 10 unit Laptop ke Gudang Kudus.

Sistem harus:

1. Memvalidasi gudang asal dan tujuan.
2. Memastikan stok gudang asal mencukupi.
3. Mengurangi stok gudang asal.
4. Menambahkan stok gudang tujuan.
5. Mencatat dua stock movements yang saling berkaitan.

Semua proses dilakukan dalam satu database transaction.

---

# 4. Technical Architecture

StockFlow menggunakan Modular Monolith Architecture.

Backend dibangun sebagai satu aplikasi Golang, tetapi kode dipisahkan berdasarkan domain bisnis.

## 4.1 Technology Stack

| Component            | Technology     |
| -------------------- | -------------- |
| Backend Language     | Go             |
| Backend Framework    | Gin            |
| Database             | PostgreSQL     |
| Database Driver      | pgx            |
| SQL Code Generation  | sqlc           |
| Database Migration   | golang-migrate |
| Frontend             | React          |
| Programming Language | TypeScript     |
| Build Tool           | Vite           |
| Styling              | Tailwind CSS   |
| Data Fetching        | TanStack Query |
| HTTP Client          | Axios          |
| Charts               | Recharts       |
| Authentication       | JWT            |
| Password Hashing     | bcrypt         |
| API Documentation    | Swagger        |
| Containerization     | Docker         |

## 4.2 Application Flow

React Frontend  
↓ HTTP REST API  
Golang Gin Backend  
↓  
Handler  
↓  
Service  
↓  
Repository  
↓  
PostgreSQL

Handler bertanggung jawab menerima HTTP request dan mengembalikan response.

Service bertanggung jawab menjalankan business logic.

Repository bertanggung jawab berkomunikasi dengan database.

---

# 5. Database Design

Database menggunakan PostgreSQL dengan pendekatan relational database.

## 5.1 Database Tables

| Table                   | Purpose                                 |
| ----------------------- | --------------------------------------- |
| users                   | Menyimpan akun pengguna                 |
| categories              | Menyimpan kategori produk               |
| units                   | Menyimpan satuan barang                 |
| products                | Menyimpan master produk                 |
| warehouses              | Menyimpan informasi gudang              |
| inventory_stocks        | Menyimpan saldo stok produk per gudang  |
| stock_transactions      | Menyimpan informasi utama transaksi     |
| stock_transaction_items | Menyimpan detail barang dalam transaksi |
| stock_movements         | Menyimpan histori perubahan persediaan  |

## 5.2 Entity Relationships

- Satu kategori dapat memiliki banyak produk.
- Satu unit dapat digunakan oleh banyak produk.
- Satu produk dapat memiliki stok di banyak gudang.
- Satu gudang dapat menyimpan banyak jenis produk.
- Satu transaksi dapat memiliki banyak transaction items.
- Satu transaksi dapat menghasilkan satu atau lebih stock movements.
- Satu pengguna dapat membuat banyak transaksi.

## 5.3 Database Design Principles

**Users**

Menyimpan identitas pengguna, email, password hash, dan role.

Password tidak boleh disimpan dalam bentuk plaintext.

**Categories**

Memisahkan informasi kategori dari produk agar satu kategori dapat digunakan oleh banyak produk tanpa menduplikasi nama kategori.

**Units**

Menyimpan satuan seperti unit, pcs, box, kilogram, dan liter.

Pemisahan tabel satuan membuat data lebih konsisten.

**Products**

Menyimpan informasi utama produk.

Kategori dan satuan menggunakan foreign key sehingga perubahan informasi kategori tidak perlu dilakukan pada setiap produk.

**Warehouses**

Menyimpan informasi lokasi penyimpanan.

Pemisahan gudang memungkinkan satu produk mempunyai stok di beberapa lokasi.

**Inventory Stocks**

Menyimpan saldo stok terkini berdasarkan kombinasi produk dan gudang.

Kombinasi product_id dan warehouse_id harus unik.

Contoh:

| Product | Warehouse | Quantity |
| ------- | --------- | -------: |
| Laptop  | Semarang  |       20 |
| Laptop  | Kudus     |       10 |
| Mouse   | Semarang  |       50 |

Tabel ini digunakan untuk membaca ketersediaan stok dengan cepat tanpa menghitung seluruh histori transaksi setiap kali dashboard dibuka.

**Stock Transactions**

Menyimpan informasi utama transaksi, seperti jenis transaksi, nomor transaksi, gudang asal, gudang tujuan, dan pengguna yang membuat transaksi.

Tabel ini menjadi header dari suatu dokumen transaksi.

**Stock Transaction Items**

Menyimpan detail produk dan jumlah barang pada setiap transaksi.

Pemisahan header dan detail memungkinkan satu transaksi berisi banyak produk.

**Stock Movements**

Menyimpan catatan setiap perubahan stok.

Tabel ini berfungsi sebagai histori atau ledger persediaan.

Data movement yang sudah dicatat tidak boleh diubah melalui operasi normal aplikasi.

Apabila terjadi kesalahan, koreksi dilakukan melalui transaksi baru agar histori tetap dapat ditelusuri.

## 5.4 Important Database Rules

1. SKU harus unik.
2. Email pengguna harus unik.
3. Stok tidak boleh negatif.
4. Quantity transaksi harus lebih besar dari nol.
5. Setiap inventory stock harus mempunyai pasangan produk dan gudang yang valid.
6. Perubahan inventory dan stock movement harus berada dalam satu database transaction.
7. Stock Transfer harus memperbarui gudang asal dan tujuan secara atomik.
8. Transaksi yang sudah berhasil dicatat tidak boleh dihapus secara langsung.
9. Produk atau gudang yang memiliki histori transaksi sebaiknya dinonaktifkan, bukan dihapus.

---

# 6. API Design

Base URL:

`/api/v1`

## Authentication

- POST /auth/login
- POST /auth/refresh
- POST /auth/logout
- GET /auth/me

## Users

- GET /users
- GET /users/:id
- POST /users
- PUT /users/:id
- PATCH /users/:id/status

## Categories

- GET /categories
- POST /categories
- PUT /categories/:id
- DELETE /categories/:id

## Units

- GET /units
- POST /units

## Products

- GET /products
- GET /products/:id
- POST /products
- PUT /products/:id
- PATCH /products/:id/status

## Warehouses

- GET /warehouses
- GET /warehouses/:id
- POST /warehouses
- PUT /warehouses/:id
- PATCH /warehouses/:id/status

## Inventory

- GET /inventory
- GET /inventory/:productId
- GET /inventory/low-stock
- GET /warehouses/:id/inventory

## Transactions

- GET /transactions
- GET /transactions/:id
- POST /transactions/stock-in
- POST /transactions/stock-out
- POST /transactions/adjustment
- POST /transactions/transfer

## Dashboard & Reports

- GET /dashboard/summary
- GET /dashboard/stock-chart
- GET /reports/stock
- GET /reports/movements
- GET /reports/export

---

# 7. Non-Functional Requirements

## Performance

- Menggunakan pagination untuk data berukuran besar.
- Menambahkan index pada kolom yang sering digunakan untuk pencarian.
- Menghindari query N+1.
- Menggunakan database transaction untuk operasi stok.

## Security

- Password disimpan menggunakan bcrypt.
- Endpoint dilindungi JWT.
- Role-based access control diterapkan pada backend.
- Input divalidasi sebelum diproses.
- Secret dan database credentials disimpan dalam environment variables.

## Maintainability

- Menggunakan modular architecture.
- Memisahkan handler, service, dan repository.
- Menggunakan database migration.
- Menyediakan dokumentasi API.
- Menulis automated tests untuk business logic penting.

## Reliability

- Perubahan stok harus atomic.
- Stok tidak boleh negatif.
- Setiap perubahan stok harus mempunyai movement record.
- Kegagalan transaksi harus menyebabkan rollback.

---

# 8. Development Milestones

| Phase | Deliverable                             |
| ----- | --------------------------------------- |
| 1     | Project documentation & database design |
| 2     | Environment & project setup             |
| 3     | Backend foundation                      |
| 4     | Authentication & authorization          |
| 5     | Master data management                  |
| 6     | Inventory business logic                |
| 7     | Frontend development                    |
| 8     | API integration & dashboard             |
| 9     | Testing & quality assurance             |
| 10    | Deployment & portfolio preparation      |

**Definition of Done:**

Project dianggap selesai ketika seluruh fitur utama dapat digunakan, operasi persediaan menghasilkan data yang konsisten, pengujian utama berhasil, dokumentasi tersedia, dan aplikasi dapat dijalankan melalui Docker.

---

# 9. Future Improvements

Fitur yang dapat dikembangkan setelah MVP:

- Supplier Management.
- Purchase Order.
- Barcode / QR Code.
- Email Notifications.
- Stock Forecasting.
- Multi-tenant architecture.
- Export Excel dan PDF.
- Automated Reorder Suggestions.

---

**Project Name:** StockFlow  
**Version:** 1.0.0  
**Status:** Development Planning
