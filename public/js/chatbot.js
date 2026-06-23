(function () {
  const form = document.getElementById('chatForm');
  const input = document.getElementById('chatInput');
  const messagesEl = document.getElementById('chatMessages');

  let history = []; // { role: 'user' | 'assistant', content: string }

  function addBubble(text, type) {
    const div = document.createElement('div');
    div.className = 'bubble ' + type;
    div.textContent = text;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const message = input.value.trim();
    if (!message) return;

    addBubble(message, 'user');
    history.push({ role: 'user', content: message });
    input.value = '';

    const thinkingBubble = addBubble('Sedang mengetik...', 'thinking');

    try {
      const res = await fetch('/chatbot/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history: history.slice(0, -1) })
      });

      const data = await res.json();
      thinkingBubble.remove();

      if (!res.ok) {
        addBubble('Gagal mendapat balasan: ' + (data.error || 'Terjadi kesalahan tidak diketahui.'), 'error');
        return;
      }

      addBubble(data.reply, 'assistant');
      history.push({ role: 'assistant', content: data.reply });
    } catch (err) {
      thinkingBubble.remove();
      addBubble('Tidak dapat terhubung ke server. Coba lagi.', 'error');
    }
  });

  // Kirim pesan dengan Enter, baris baru dengan Shift+Enter
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      form.requestSubmit();
    }
  });
})();
