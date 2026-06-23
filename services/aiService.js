// =============================================================
// AI SERVICE
// Mendukung beberapa provider AI untuk chatbot, dipilih lewat
// variabel AI_PROVIDER di file .env: openai | deepseek | gemini | ollama
// Semua provider dipanggil lewat fetch native (Node.js >= 18).
// =============================================================

const SYSTEM_PROMPT_BASE = `Anda adalah asisten virtual untuk admin toko.
Tugas Anda membantu admin memahami kondisi stock produk, memberi saran terkait
pembelian/restock barang, dan menjawab pertanyaan umum seputar operasional toko.
Jawab singkat, jelas, dan dalam Bahasa Indonesia.`;

function buildSystemPrompt(stockSummary) {
  if (!stockSummary || stockSummary.length === 0) return SYSTEM_PROMPT_BASE;
  const ringkasan = stockSummary
    .map((s) => `- ${s.nama_produk}: stock ${s.jumlah_stock} unit (batas minimum ${s.stock_minimum})`)
    .join('\n');
  return `${SYSTEM_PROMPT_BASE}\n\nData stock produk saat ini di toko:\n${ringkasan}`;
}

async function chatWithAI(message, history = [], stockSummary = []) {
  const provider = (process.env.AI_PROVIDER || 'ollama').toLowerCase();

  switch (provider) {
    case 'openai':
      return chatOpenAICompatible({
        baseUrl: 'https://api.openai.com/v1',
        apiKey: process.env.OPENAI_API_KEY,
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        envHint: 'OPENAI_API_KEY',
        message, history, stockSummary
      });

    case 'deepseek':
      return chatOpenAICompatible({
        baseUrl: 'https://api.deepseek.com/v1',
        apiKey: process.env.DEEPSEEK_API_KEY,
        model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
        envHint: 'DEEPSEEK_API_KEY',
        message, history, stockSummary
      });

    case 'gemini':
      return chatGemini(message, history, stockSummary);

    case 'ollama':
      return chatOllama(message, history, stockSummary);

    default:
      throw new Error(`AI_PROVIDER "${provider}" tidak dikenali. Gunakan salah satu: openai, deepseek, gemini, ollama.`);
  }
}

// ---------------------------------------------------------------
// OpenAI & DeepSeek menggunakan format chat completions yang sama
// ---------------------------------------------------------------
async function chatOpenAICompatible({ baseUrl, apiKey, model, envHint, message, history, stockSummary }) {
  if (!apiKey) {
    throw new Error(`API key belum diatur. Isi ${envHint} pada file .env.`);
  }

  const messages = [
    { role: 'system', content: buildSystemPrompt(stockSummary) },
    ...history.map((h) => ({ role: h.role, content: h.content })),
    { role: 'user', content: message }
  ];

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({ model, messages, temperature: 0.5 })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

// ---------------------------------------------------------------
// Google Gemini
// ---------------------------------------------------------------
async function chatGemini(message, history, stockSummary) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('API key belum diatur. Isi GEMINI_API_KEY pada file .env.');
  }
  const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const contents = [
    ...history.map((h) => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }]
    })),
    { role: 'user', parts: [{ text: message }] }
  ];

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents,
      systemInstruction: { parts: [{ text: buildSystemPrompt(stockSummary) }] }
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return data.candidates[0].content.parts[0].text;
}

// ---------------------------------------------------------------
// Ollama (lokal, gratis, tanpa API key)
// ---------------------------------------------------------------
async function chatOllama(message, history, stockSummary) {
  const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
  const model = process.env.OLLAMA_MODEL || 'llama3';

  const messages = [
    { role: 'system', content: buildSystemPrompt(stockSummary) },
    ...history.map((h) => ({ role: h.role, content: h.content })),
    { role: 'user', content: message }
  ];

  let response;
  try {
    response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, stream: false })
    });
  } catch (err) {
    throw new Error(`Tidak dapat terhubung ke Ollama di ${baseUrl}. Pastikan Ollama sudah berjalan ("ollama serve").`);
  }

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Ollama error (${response.status}): ${errText}. Pastikan model "${model}" sudah di-pull (ollama pull ${model}).`);
  }

  const data = await response.json();
  return data.message.content;
}

module.exports = { chatWithAI };
