// server.js
// This is your backend. It runs on your computer (or a server) and acts as a
// middleman between your website and the Anthropic API.
// Your API key stays here — the browser never sees it.

// Load environment variables from your .env file
require('dotenv').config();

// Import the packages we installed
const express = require('express');  // creates our web server
const cors = require('cors');        // allows our frontend to talk to this server
const https = require('https');      // built into Node — lets us make API calls

const app = express(); // create the server

// Middleware — these run on every request before our code does
app.use(cors());              // allow cross-origin requests from our frontend
app.use(express.json());      // parse incoming JSON request bodies
app.use(express.static('.'));  // serve our HTML/CSS/JS files from this folder

// This is our one API route.
// When the frontend sends a POST request to /generate, this runs.
app.post('/generate', async (req, res) => {

  // Pull the notes and card count out of the request body
  const { notes, count } = req.body;

  // Build the prompt we'll send to Claude
  const prompt = `You are a flashcard generator. Given the following notes, generate exactly ${count} flashcards as a JSON array.
Each flashcard must have a "question" and "answer" field.
Questions should test key concepts, definitions, or important facts.
Answers should be concise (1-3 sentences max).
Return ONLY valid JSON — no markdown, no backticks, no explanation.
Format: [{"question":"...","answer":"..."}]

Notes:
${notes}`;

  // Build the request body to send to Anthropic
  const requestBody = JSON.stringify({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2000,
    messages: [{ role: 'user', content: prompt }]
  });

  // Set up the options for the HTTPS request to Anthropic
  const options = {
    hostname: 'api.anthropic.com',
    path: '/v1/messages',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY, // your secret key from .env
      'anthropic-version': '2023-06-01'
    }
  };

  // Make the request to Anthropic
  const apiReq = https.request(options, (apiRes) => {
    let data = '';

    // Collect the response data as it streams in
    apiRes.on('data', chunk => data += chunk);

    // Once all data is received, parse and return it
    apiRes.on('end', () => {
      try {
        console.log('Raw response from Anthropic:', data);
        const parsed = JSON.parse(data);
        const text = parsed.content[0].text;

        // Clean up the response in case Claude wrapped it in markdown
        const clean = text.replace(/```json|```/g, '').trim();
        const cards = JSON.parse(clean);

        // Send the cards back to the frontend
        res.json({ cards });
      } catch (err) {
        res.status(500).json({ error: 'Failed to parse AI response' });
      }
    });
  });

  // Handle network errors
  apiReq.on('error', err => {
    res.status(500).json({ error: err.message });
  });

  // Send the request body and close the request
  apiReq.write(requestBody);
  apiReq.end();
});

// Start the server on port 3000
// After running `node server.js`, open http://localhost:3000 in your browser
app.listen(3000, () => {
  console.log('Flashcard app running at http://localhost:3000');
});
