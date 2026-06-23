# Sistem Admin Pembelian Toko

Sistem admin sederhana berbasis **Node.js + Express.js + EJS** untuk mencatat
pembelian (restock) barang dari supplier, membatalkan pembelian, serta chatbot
asisten yang terhubung ke AI (OpenAI/ChatGPT, DeepSeek, Gemini, atau Ollama).

## Struktur Database (SQLite)

Sistem menggunakan **SQLite** (file `db/toko.sqlite`, dibuat otomatis) sebagai
database SQL — dipilih agar bisa langsung jalan tanpa instal/setup server
database terpisah seperti MySQL/PostgreSQL. Jika tim Anda perlu pindah ke
MySQL/PostgreSQL, struktur tabel di `db/database.js` bisa diadaptasi langsung
(query yang dipakai adalah SQL standar).

Tiga tabel sesuai permintaan:

1. **`produk`** — katalog 10 produk (nama, kategori, harga, deskripsi)
2. **`stock_produk`** — stock per produk (relasi 1-1 ke `produk`), bertambah
   otomatis saat ada pembelian baru, berkurang otomatis saat pembelian dibatalkan
3. **`pembelian`** — riwayat transaksi pembelian (produk, supplier, jumlah,
   harga, total, status `aktif`/`dibatalkan`, alasan batal)

## Logika Bisnis Inti

- **Input Pembelian** → admin mencatat pembelian barang dari supplier →
  `stock_produk.jumlah_stock` bertambah sejumlah barang yang dibeli.
- **Cancel Pembelian** → admin membatalkan transaksi yang masih `aktif` →
  status berubah jadi `dibatalkan` dan stock dikurangi kembali sebesar jumlah
  pada transaksi tersebut. Sistem menolak pembatalan jika stock saat ini sudah
  lebih kecil dari jumlah pembelian (mencegah stock minus).

## Cara Menjalankan

```bash
# 1. Masuk ke folder project
cd admin-pembelian-toko

# 2. Install dependency (butuh koneksi internet, Node.js >= 18)
npm install

# 3. Salin file environment lalu sesuaikan
cp .env.example .env

# 4. Isi data awal (10 produk + stock) ke database
npm run seed

# 5. Jalankan server
npm start
```

Buka **http://localhost:3000** di browser.

## Konfigurasi Chatbot AI

Atur provider AI lewat file `.env`, pilih salah satu di `AI_PROVIDER`:

| Provider   | AI_PROVIDER | Yang perlu diisi                          |
|------------|-------------|--------------------------------------------|
| OpenAI     | `openai`    | `OPENAI_API_KEY`                           |
| DeepSeek   | `deepseek`  | `DEEPSEEK_API_KEY`                         |
| Gemini     | `gemini`    | `GEMINI_API_KEY`                           |
| Ollama     | `ollama`    | Tidak perlu API key, jalankan Ollama lokal: `ollama serve` lalu `ollama pull llama3` |

Chatbot otomatis diberi konteks ringkasan stock produk terkini, jadi bisa
ditanya hal seperti *"produk apa yang stocknya menipis?"*.

Ingin menambah provider lain ("atau lainnya")? Tinggal tambah satu fungsi baru
di `services/aiService.js` mengikuti pola yang sudah ada — sebagian besar
provider AI memakai format chat-completion yang serupa.

## Struktur Folder

```
admin-pembelian-toko/
├── server.js                 # entry point Express
├── db/
│   ├── database.js           # koneksi + schema 3 tabel
│   └── seed.js                # seed 10 produk awal
├── routes/
│   ├── dashboard.js
│   ├── produk.js
│   ├── stock.js
│   ├── pembelian.js           # input & cancel pembelian
│   └── chatbot.js
├── services/
│   └── aiService.js           # integrasi multi-provider AI
├── views/                     # template EJS
└── public/                    # CSS & JS frontend
```

## Catatan

- Tidak ada sistem login/otentikasi (sesuai permintaan "sederhana"). Untuk
  penggunaan produksi, tambahkan middleware autentikasi admin sebelum
  mengakses semua route ini.
- Database SQLite cocok untuk skala kecil/menengah. Untuk trafik tinggi atau
  multi-server, pertimbangkan migrasi ke MySQL/PostgreSQL.
