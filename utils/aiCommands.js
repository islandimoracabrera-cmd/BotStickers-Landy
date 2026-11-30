'use strict';

async function jsonFetch(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error?.message || data.error?.status || `API respondió ${response.status}`);
  return data;
}

async function askGemini(prompt) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('Configura GEMINI_API_KEY en Termux para usar !chat.');
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const data = await jsonFetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    signal: AbortSignal.timeout(60 * 1000),
  });
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim() || 'La IA no devolvió texto.';
}

module.exports = { askGemini };
