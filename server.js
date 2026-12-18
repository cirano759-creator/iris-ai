// Серверный прокси: API-ключ хранится только в .env, не в браузере.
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
app.use(express.json({limit:'1mb'}));
app.use(express.static(__dirname));

app.post('/api/chat', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({error:'Не задан GEMINI_API_KEY в файле .env'});
    }
    const contents = req.body.contents;
    if (!Array.isArray(contents)) return res.status(400).json({error:'Неверный формат сообщения'});

    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      {
        method:'POST',
        headers:{
          'Content-Type':'application/json',
          'x-goog-api-key':process.env.GEMINI_API_KEY
        },
        body:JSON.stringify({
          system_instruction:{parts:[{text:'Ты дружелюбный ИИ-помощник. Отвечай на языке пользователя, понятно и полезно.'}]},
          contents
        })
      }
    );
    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({error:data.error?.message || 'Ошибка Gemini API'});
    }
    const text = data.candidates?.[0]?.content?.parts?.map(p=>p.text || '').join('') || '';
    res.json({text});
  } catch (err) {
    res.status(500).json({error:err.message || 'Внутренняя ошибка сервера'});
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Iris AI запущен: http://localhost:${port}`));
