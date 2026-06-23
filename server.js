require('dotenv').config();
const express = require('express');
const path = require('path');

const { initSchema } = require('./db/database');

const dashboardRoutes = require('./routes/dashboard');
const produkRoutes = require('./routes/produk');
const stockRoutes = require('./routes/stock');
const pembelianRoutes = require('./routes/pembelian');
const chatbotRoutes = require('./routes/chatbot');

const app = express();
const PORT = process.env.PORT || 3000;

// Pastikan schema database sudah dibuat
initSchema();

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Membuat path aktif tersedia di semua view (untuk highlight menu sidebar)
app.use((req, res, next) => {
  res.locals.currentPath = req.path;
  next();
});

// Routing
app.get('/', (req, res) => res.redirect('/dashboard'));
app.use('/dashboard', dashboardRoutes);
app.use('/produk', produkRoutes);
app.use('/stock', stockRoutes);
app.use('/pembelian', pembelianRoutes);
app.use('/chatbot', chatbotRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).render('404', { title: 'Halaman Tidak Ditemukan' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('Terjadi kesalahan pada server: ' + err.message);
});

app.listen(PORT, () => {
  console.log(`\nSistem Admin Toko berjalan di http://localhost:${PORT}\n`);
});
