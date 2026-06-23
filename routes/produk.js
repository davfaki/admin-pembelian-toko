const express = require('express');
const router = express.Router();
const { db } = require('../db/database');

router.get('/', (req, res) => {
  const produkList = db.prepare(`
    SELECT p.*,
           COALESCE(s.jumlah_stock, 0) as jumlah_stock,
           COALESCE(s.stock_minimum, 0) as stock_minimum
    FROM produk p
    LEFT JOIN stock_produk s ON s.produk_id = p.id
    ORDER BY p.nama_produk ASC
  `).all();

  res.render('produk/index', { title: 'Data Produk', produkList });
});

module.exports = router;
