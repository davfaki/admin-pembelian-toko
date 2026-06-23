const express = require('express');
const router = express.Router();
const { db } = require('../db/database');

router.get('/', (req, res) => {
  const totalProduk = db.prepare('SELECT COUNT(*) as count FROM produk').get().count;
  const totalStock = db.prepare('SELECT SUM(jumlah_stock) as total FROM stock_produk').get().total || 0;
  const totalPembelianAktif = db.prepare(
    "SELECT COUNT(*) as count FROM pembelian WHERE status = 'aktif'"
  ).get().count;
  const totalPembelianBatal = db.prepare(
    "SELECT COUNT(*) as count FROM pembelian WHERE status = 'dibatalkan'"
  ).get().count;
  const nilaiPembelianAktif = db.prepare(
    "SELECT SUM(total_harga) as total FROM pembelian WHERE status = 'aktif'"
  ).get().total || 0;

  const stockMenipis = db.prepare(`
    SELECT p.nama_produk, s.jumlah_stock, s.stock_minimum
    FROM stock_produk s
    JOIN produk p ON p.id = s.produk_id
    WHERE s.jumlah_stock <= s.stock_minimum
    ORDER BY s.jumlah_stock ASC
  `).all();

  const pembelianTerbaru = db.prepare(`
    SELECT pb.*, p.nama_produk
    FROM pembelian pb
    JOIN produk p ON p.id = pb.produk_id
    ORDER BY pb.tanggal_pembelian DESC
    LIMIT 6
  `).all();

  res.render('dashboard', {
    title: 'Dashboard',
    totalProduk,
    totalStock,
    totalPembelianAktif,
    totalPembelianBatal,
    nilaiPembelianAktif,
    stockMenipis,
    pembelianTerbaru
  });
});

module.exports = router;
