const express = require('express');
const router = express.Router();
const { db } = require('../db/database');

router.get('/', (req, res) => {
  const stockList = db.prepare(`
    SELECT s.*, p.nama_produk, p.kategori, p.harga
    FROM stock_produk s
    JOIN produk p ON p.id = s.produk_id
    ORDER BY p.nama_produk ASC
  `).all();

  res.render('stock/index', { title: 'Stock Produk', stockList });
});

module.exports = router;
