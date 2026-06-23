const path = require('path');
const Database = require('better-sqlite3');

const dbPath = path.join(__dirname, 'toko.sqlite');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initSchema() {
  db.exec(`
    -- =====================================================
    -- DATABASE 1: PRODUK
    -- =====================================================
    CREATE TABLE IF NOT EXISTS produk (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      nama_produk  TEXT NOT NULL,
      kategori     TEXT NOT NULL,
      harga        INTEGER NOT NULL,
      deskripsi    TEXT,
      created_at   DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- =====================================================
    -- DATABASE 2: STOCK PRODUK
    -- =====================================================
    CREATE TABLE IF NOT EXISTS stock_produk (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      produk_id      INTEGER NOT NULL UNIQUE,
      jumlah_stock   INTEGER NOT NULL DEFAULT 0,
      stock_minimum  INTEGER NOT NULL DEFAULT 10,
      updated_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (produk_id) REFERENCES produk(id) ON DELETE CASCADE
    );

    -- =====================================================
    -- DATABASE 3: PEMBELIAN
    -- =====================================================
    CREATE TABLE IF NOT EXISTS pembelian (
      id                 INTEGER PRIMARY KEY AUTOINCREMENT,
      produk_id          INTEGER NOT NULL,
      supplier           TEXT,
      jumlah             INTEGER NOT NULL,
      harga_satuan       INTEGER NOT NULL,
      total_harga        INTEGER NOT NULL,
      status             TEXT NOT NULL DEFAULT 'aktif', -- 'aktif' | 'dibatalkan'
      catatan            TEXT,
      alasan_batal       TEXT,
      tanggal_pembelian  DATETIME DEFAULT CURRENT_TIMESTAMP,
      tanggal_batal      DATETIME,
      FOREIGN KEY (produk_id) REFERENCES produk(id)
    );
  `);
}

module.exports = { db, initSchema };
