require('dotenv').config();

const express = require('express');
const cors = require('cors');
const OpenAI = require('openai');

const app = express();

app.use(cors());
app.use(express.json());

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1',
});

app.get('/', (req, res) => {
  res.json({ ok: true, message: 'Encore AI server is running' });
});

app.post('/recommend', async (req, res) => {
  try {
    const { prompt, category } = req.body;

    if (!prompt || !category) {
      return res.status(400).json({
        error: 'prompt and category are required',
      });
    }

    const systemPrompt = `
You are an AI recommendation assistant for a media app called Encore.

Recommend exactly 5 items based on the user's request.

Return ONLY valid JSON in this format:
{
  "items": [
    {
      "title": "string",
      "type": "string",
      "reason": "string",
      "matchScore": 85
    }
  ]
}

Rules:
- type should match the requested category
- matchScore must be an integer between 70 and 99
- keep reasons short
- no markdown
- no extra text outside JSON
`;

    const completion = await client.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      temperature: 0.9,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Category: ${category}\nPrompt: ${prompt}` },
      ],
      response_format: { type: 'json_object' },
    });

    const content = completion.choices?.[0]?.message?.content;

    if (!content) {
      return res.status(500).json({ error: 'No response from model' });
    }

    const parsed = JSON.parse(content);
    return res.json(parsed);
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: 'Failed to generate recommendations',
      details: error.message,
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});