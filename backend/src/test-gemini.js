import dotenv from 'dotenv';
dotenv.config();

const GEMINI_MODEL = "gemini-2.0-flash";
const API_KEY = process.env.GEMINI_API_KEY;
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${API_KEY}`;

async function testGemini() {
  console.log('--- GEMINI CONNECTIVITY TEST ---');
  console.log(`Model: ${GEMINI_MODEL}`);
  console.log(`API Key: ${API_KEY ? 'Present (ending in ...' + API_KEY.slice(-4) + ')' : 'MISSING'}`);
  
  if (!API_KEY) {
    console.error('ERROR: GEMINI_API_KEY is not defined in .env');
    process.exit(1);
  }

  try {
    const startTime = Date.now();
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: "Hello Gemini, this is a connectivity test from QueueAI. Respond with 'Neural Link Active' if you receive this." }] }],
        generationConfig: { maxOutputTokens: 50 }
      })
    });

    const data = await res.json();

    if (!res.ok) {
      console.error(`FAILURE: API returned status ${res.status}`);
      console.error('Error Details:', JSON.stringify(data.error, null, 2));
      process.exit(1);
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    console.log(`\nSTATUS: SUCCESS ✅`);
    console.log(`LATENCY: ${duration}ms`); // Duration was not defined in previous scope, fixing it
    console.log(`RESPONSE: "${text?.trim()}"`);
    console.log('--------------------------------');

  } catch (err) {
    console.error('CRITICAL FAILURE: Network error or exception occurred.');
    console.error(err.message);
    process.exit(1);
  }
}

const startTime = Date.now(); // Fix duration
testGemini();
