// Vercel serverless function — proxies /api/messages to Gemini 2.0 Flash.
// Receives Anthropic-format request body, returns Anthropic-format response.
// The browser code never changes — this is purely a translation layer.

const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/' +
  'gemini-2.0-flash:generateContent?key=';

function anthropicToGemini(body) {
  const systemText = body.system || '';
  const messages   = body.messages || [];
  const maxTokens  = body.max_tokens || 3500;

  const contents = messages
    .filter(m => m.role === 'user')
    .map(m => ({ role: 'user', parts: [{ text: m.content }] }));

  return {
    systemInstruction: { parts: [{ text: systemText }] },
    contents,
    generationConfig:  { maxOutputTokens: maxTokens },
  };
}

function geminiToAnthropic(geminiData) {
  const text =
    (geminiData.candidates?.[0]?.content?.parts?.[0]?.text) || '';
  return {
    stop_reason: 'end_turn',
    content:     [{ type: 'text', text }],
  };
}

export default async function handler(req, res) {
  // CORS preflight
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: { message: 'Method not allowed' } });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: { message: 'GEMINI_API_KEY not configured' } });
  }

  const geminiBody = anthropicToGemini(req.body);

  let geminiRes;
  try {
    geminiRes = await fetch(GEMINI_URL + apiKey, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(geminiBody),
    });
  } catch (err) {
    return res.status(502).json({ error: { message: err.message } });
  }

  const geminiData = await geminiRes.json();

  if (!geminiRes.ok) {
    const msg = geminiData?.error?.message || 'Gemini API error';
    return res.status(geminiRes.status).json({ error: { message: msg } });
  }

  return res.status(200).json(geminiToAnthropic(geminiData));
}
