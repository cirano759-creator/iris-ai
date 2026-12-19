// Серверный прокси: API-ключ хранится только в .env или переменных окружения Render.
require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: '1mb' }));
app.use(express.static(__dirname));

app.post('/api/chat', async (req, res) => {
  try {
    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({ error: 'Не задан GROQ_API_KEY' });
    }
    const contents = req.body.contents;
    if (!Array.isArray(contents)) {
      return res.status(400).json({ error: 'Неверный формат сообщения' });
    }

    // Переводим формат Gemini (contents) в формат Groq (messages)
    const messages = [
      {
        role: 'system',
        content: 'Ты дружелюбный ИИ-помощник. Отвечай на языке пользователя, понятно и полезно.'
      },
      ...contents.map(c => ({
        role: c.role === 'model' ? 'assistant' : 'user',
        content: (c.parts || []).map(p => p.text || '').join('')
      }))
    ];

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'Ошибка Groq API' });
    }

    const text = data.choices?.[0]?.message?.content || '';
    res.json({ text });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Внутренняя ошибка сервера' });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Iris AI запущен: http://localhost:${port}`));
