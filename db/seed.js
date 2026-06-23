const { db, initSchema } = require('./database');

initSchema();

const produkList = [
  { nama_produk: 'Beras Premium 5kg', kategori: 'Sembako', harga: 65000, deskripsi: 'Beras putih premium kemasan 5kg', stock: 50, minimum: 10 },
  { nama_produk: 'Minyak Goreng 2L', kategori: 'Sembako', harga: 38000, deskripsi: 'Minyak goreng kemasan botol 2 liter', stock: 40, minimum: 10 },
  { nama_produk: 'Gula Pasir 1kg', kategori: 'Sembako', harga: 16000, deskripsi: 'Gula pasir putih kemasan 1kg', stock: 60, minimum: 15 },
  { nama_produk: 'Telur Ayam 1kg', kategori: 'Bahan Segar', harga: 28000, deskripsi: 'Telur ayam ras segar', stock: 30, minimum: 10 },
  { nama_produk: 'Indomie Goreng', kategori: 'Makanan Instan', harga: 3500, deskripsi: 'Mie instan rasa goreng per bungkus', stock: 200, minimum: 50 },
  { nama_produk: 'Sabun Mandi Lifebuoy', kategori: 'Kebutuhan Rumah Tangga', harga: 5500, deskripsi: 'Sabun batang 85gr', stock: 80, minimum: 20 },
  { nama_produk: 'Pasta Gigi Pepsodent', kategori: 'Kebutuhan Rumah Tangga', harga: 12000, deskripsi: 'Pasta gigi 190gr', stock: 70, minimum: 15 },
  { nama_produk: 'Air Mineral 600ml', kategori: 'Minuman', harga: 4000, deskripsi: 'Air mineral kemasan botol 600ml', stock: 150, minimum: 30 },
  { nama_produk: 'Kopi Sachet Kapal Api', kategori: 'Minuman', harga: 1500, deskripsi: 'Kopi instan sachet', stock: 250, minimum: 50 },
  { nama_produk: 'Deterjen Bubuk 1kg', kategori: 'Kebutuhan Rumah Tangga', harga: 22000, deskripsi: 'Deterjen bubuk untuk cuci pakaian', stock: 45, minimum: 10 }
];

const insertProduk = db.prepare(
  `INSERT INTO produk (nama_produk, kategori, harga, deskripsi) VALUES (?, ?, ?, ?)`
);
const insertStock = db.prepare(
  `INSERT INTO stock_produk (produk_id, jumlah_stock, stock_minimum) VALUES (?, ?, ?)`
);

const existing = db.prepare('SELECT COUNT(*) as count FROM produk').get();

if (existing.count === 0) {
  const insertAll = db.transaction((items) => {
    for (const item of items) {
      const result = insertProduk.run(item.nama_produk, item.kategori, item.harga, item.deskripsi);
      insertStock.run(result.lastInsertRowid, item.stock, item.minimum);
    }
  });
  insertAll(produkList);
  console.log(`Berhasil seed ${produkList.length} produk beserta stock awal ke database.`);
} else {
  console.log('Data produk sudah ada (' + existing.count + ' produk). Seed dilewati.');
  console.log('Jika ingin reset data, hapus file db/toko.sqlite lalu jalankan ulang "npm run seed".');
}
