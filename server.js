import http from 'http';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

const server = http.createServer(async (req, res) => {
  // Enable CORS so your future frontend widget can talk to it
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Chat API endpoint
  if (req.method === 'POST' && req.url === '/api/chat') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const { message } = JSON.parse(body);
        
        if (!OPENROUTER_API_KEY) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: "OpenRouter API key is not configured on the server." }));
          return;
        }

        // Call OpenRouter API
        const aiResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "meta-llama/llama-3.8b-instruct:free", // Fast, free, or change to any model you like
            messages: [
              { role: "system", content: "You are PinBot, a professional, 24/7 AI receptionist for local businesses. Your job is to politely greet customers, answer questions, and capture their contact info (name and phone/email) so the business owner can follow up." },
              { role: "user", content: message }
            ]
          })
        });

        const data = await aiResponse.json();
        const reply = data.choices?.[0]?.message?.content || "I'm sorry, I couldn't process that right now.";

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ reply }));

      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // Default health check route
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('PinBot AI Receptionist is running with OpenRouter!\n');
});

const PORT = process.env.PORT || 10000;
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
