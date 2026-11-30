'use strict';

async function jsonFetch(url, options) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error?.message || data.error?.status || `API respondió ${response.status}`);
  return data;
}

async function askOpenAI(prompt) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('Configura OPENAI_API_KEY para usar este comando.');
  const base = (process.env.OPENAI_API_BASE || 'https://api.openai.com/v1').replace(/\/$/, '');
  const data = await jsonFetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini', messages: [{ role: 'user', content: prompt }], max_tokens: 700 }),
    signal: AbortSignal.timeout(60 * 1000),
  });
  return data.choices?.[0]?.message?.content?.trim() || 'La IA no devolvió texto.';
}

async function askGemini(prompt) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('Configura GEMINI_API_KEY para usar este comando.');
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const data = await jsonFetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    signal: AbortSignal.timeout(60 * 1000),
  });
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim() || 'La IA no devolvió texto.';
}

async function createOpenAIImage(prompt) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error('Configura OPENAI_API_KEY para usar este comando.');
  const base = (process.env.OPENAI_API_BASE || 'https://api.openai.com/v1').replace(/\/$/, '');
  const data = await jsonFetch(`${base}/images/generations`, {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1', prompt, size: '1024x1024', quality: 'auto', response_format: 'b64_json' }),
    signal: AbortSignal.timeout(120 * 1000),
  });
  const item = data.data?.[0];
  if (item?.b64_json) return Buffer.from(item.b64_json, 'base64');
  if (item?.url) return Buffer.from(await (await fetch(item.url, { signal: AbortSignal.timeout(60 * 1000) })).arrayBuffer());
  throw new Error('La IA no devolvió una imagen.');
}

module.exports = { askOpenAI, askGemini, createOpenAIImage };
