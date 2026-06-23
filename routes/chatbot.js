const express = require('express');
const router = express.Router();
const { db } = require('../db/database');
const { chatWithAI } = require('../services/aiService');

router.get('/', (req, res) => {
  res.render('chatbot/index', {
    title: 'Chatbot Asisten Toko',
    aiProvider: (process.env.AI_PROVIDER || 'ollama')
  });
});

router.post('/send', async (req, res) => {
  const { message, history } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
  }

  try {
    const stockSummary = db.prepare(`
      SELECT p.nama_produk, s.jumlah_stock, s.stock_minimum
      FROM stock_produk s
      JOIN produk p ON p.id = s.produk_id
      ORDER BY s.jumlah_stock ASC
    `).all();

    const reply = await chatWithAI(message, Array.isArray(history) ? history : [], stockSummary);
    res.json({ reply });
  } catch (err) {
    console.error('Chatbot error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
