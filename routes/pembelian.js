const express = require('express');
const router = express.Router();
const { db } = require('../db/database');

// =======================================================
// LIST SEMUA PEMBELIAN (dengan filter status opsional)
// =======================================================
router.get('/', (req, res) => {
  const statusFilter = req.query.status;

  let query = `
    SELECT pb.*, p.nama_produk
    FROM pembelian pb
    JOIN produk p ON p.id = pb.produk_id
  `;
  const params = [];

  if (statusFilter === 'aktif' || statusFilter === 'dibatalkan') {
    query += ' WHERE pb.status = ?';
    params.push(statusFilter);
  }
  query += ' ORDER BY pb.tanggal_pembelian DESC';

  const pembelianList = db.prepare(query).all(...params);

  res.render('pembelian/index', {
    title: 'Data Pembelian',
    pembelianList,
    statusFilter: statusFilter || 'semua',
    success: req.query.success,
    error: req.query.error
  });
});

// =======================================================
// FORM TAMBAH PEMBELIAN
// =======================================================
router.get('/tambah', (req, res) => {
  const produkList = db.prepare('SELECT * FROM produk ORDER BY nama_produk ASC').all();
  res.render('pembelian/form', {
    title: 'Input Pembelian',
    produkList,
    error: req.query.error
  });
});

// =======================================================
// SIMPAN PEMBELIAN BARU -> stock produk BERTAMBAH
// =======================================================
router.post('/', (req, res) => {
  const { produk_id, supplier, jumlah, harga_satuan, catatan } = req.body;

  const jumlahNum = parseInt(jumlah, 10);
  const hargaNum = parseInt(harga_satuan, 10);

  if (!produk_id || !Number.isInteger(jumlahNum) || jumlahNum <= 0 || !Number.isInteger(hargaNum) || hargaNum <= 0) {
    return res.redirect('/pembelian/tambah?error=' + encodeURIComponent('Data yang dimasukkan tidak valid. Pastikan jumlah dan harga berupa angka positif.'));
  }

  const produk = db.prepare('SELECT * FROM produk WHERE id = ?').get(produk_id);
  if (!produk) {
    return res.redirect('/pembelian/tambah?error=' + encodeURIComponent('Produk tidak ditemukan.'));
  }

  const totalHarga = jumlahNum * hargaNum;

  const insertPembelian = db.prepare(`
    INSERT INTO pembelian (produk_id, supplier, jumlah, harga_satuan, total_harga, catatan, status)
    VALUES (?, ?, ?, ?, ?, ?, 'aktif')
  `);
  const updateStock = db.prepare(`
    UPDATE stock_produk
    SET jumlah_stock = jumlah_stock + ?, updated_at = CURRENT_TIMESTAMP
    WHERE produk_id = ?
  `);

  const simpanTransaksi = db.transaction(() => {
    insertPembelian.run(produk_id, (supplier || '').trim() || null, jumlahNum, hargaNum, totalHarga, (catatan || '').trim() || null);
    updateStock.run(jumlahNum, produk_id);
  });

  simpanTransaksi();

  res.redirect('/pembelian?success=' + encodeURIComponent(`Pembelian "${produk.nama_produk}" sebanyak ${jumlahNum} unit berhasil disimpan. Stock telah diperbarui.`));
});

// =======================================================
// DETAIL PEMBELIAN
// =======================================================
router.get('/:id', (req, res) => {
  const pembelian = db.prepare(`
    SELECT pb.*, p.nama_produk, p.kategori
    FROM pembelian pb
    JOIN produk p ON p.id = pb.produk_id
    WHERE pb.id = ?
  `).get(req.params.id);

  if (!pembelian) {
    return res.redirect('/pembelian?error=' + encodeURIComponent('Data pembelian tidak ditemukan.'));
  }

  res.render('pembelian/detail', { title: 'Detail Pembelian', pembelian });
});

// =======================================================
// CANCEL PEMBELIAN -> stock produk DIKURANGI KEMBALI
// =======================================================
router.post('/:id/cancel', (req, res) => {
  const { id } = req.params;
  const alasanBatal = (req.body.alasan_batal || '').trim();

  const pembelian = db.prepare('SELECT * FROM pembelian WHERE id = ?').get(id);

  if (!pembelian) {
    return res.redirect('/pembelian?error=' + encodeURIComponent('Data pembelian tidak ditemukan.'));
  }
  if (pembelian.status === 'dibatalkan') {
    return res.redirect('/pembelian?error=' + encodeURIComponent('Pembelian ini sudah dibatalkan sebelumnya.'));
  }

  const stock = db.prepare('SELECT * FROM stock_produk WHERE produk_id = ?').get(pembelian.produk_id);
  if (stock && stock.jumlah_stock - pembelian.jumlah < 0) {
    return res.redirect('/pembelian?error=' + encodeURIComponent('Pembatalan gagal: stock saat ini lebih kecil dari jumlah pembelian (sebagian stock kemungkinan sudah terpakai).'));
  }

  const updatePembelian = db.prepare(`
    UPDATE pembelian
    SET status = 'dibatalkan', alasan_batal = ?, tanggal_batal = CURRENT_TIMESTAMP
    WHERE id = ?
  `);
  const updateStock = db.prepare(`
    UPDATE stock_produk
    SET jumlah_stock = jumlah_stock - ?, updated_at = CURRENT_TIMESTAMP
    WHERE produk_id = ?
  `);

  const batalkanTransaksi = db.transaction(() => {
    updatePembelian.run(alasanBatal || 'Dibatalkan oleh admin toko', id);
    updateStock.run(pembelian.jumlah, pembelian.produk_id);
  });

  batalkanTransaksi();

  res.redirect('/pembelian?success=' + encodeURIComponent('Pembelian berhasil dibatalkan dan stock telah dikembalikan ke jumlah semula.'));
});

module.exports = router;
