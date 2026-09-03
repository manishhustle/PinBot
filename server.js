import { createClient } from '@supabase/supabase-js';
import http from 'http';
import fs from 'fs';
import path from 'path';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

const supabase = (supabaseUrl && supabaseKey) 
  ? createClient(supabaseUrl, supabaseKey) 
  : null;

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Serve frontend chat widget on root route
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    try {
      const filePath = path.join(process.cwd(), 'index.html');
      const html = fs.readFileSync(filePath, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(html);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Error loading chat interface.');
    }
    return;
  }

  // Unified Chat & Voice API endpoint
  if (req.method === 'POST' && (req.url === '/api/chat' || req.url === '/api/voice')) {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body);
        
        // Support both direct chat format { message } and Vapi webhook format
        let message = payload.message;
        if (!message && payload.messages && payload.messages.length > 0) {
          message = payload.messages[payload.messages.length - 1].content;
        }
        if (!message && payload.artifact?.transcript) {
          message = payload.artifact.transcript;
        }

        if (!message) {
          message = "Hello, I am calling for information.";
        }
        
        if (!OPENROUTER_API_KEY) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: "OpenRouter API key is not configured." }));
          return;
        }

        const aiResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://pinbot-server.onrender.com",
            "X-Title": "PinBot AI Receptionist"
          },
          body: JSON.stringify({
            model: "openrouter/free",
            messages: [
              { role: "system", content: "You are PinBot, a professional, 24/7 AI receptionist for local businesses. Your job is to politely greet customers, answer questions, and capture their contact info (name and phone/email) so the business owner can follow up." },
              { role: "user", content: message }
            ]
          })
        });

        const data = await aiResponse.json();

        if (!aiResponse.ok) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: data.error || "OpenRouter API error", details: data }));
          return;
        }

        const reply = data.choices?.[0]?.message?.content || "I'm sorry, I couldn't generate a response.";

        // Save conversation / lead to Supabase if configured
        if (supabase) {
          const { error: dbError } = await supabase
            .from('leads')
            .insert([{ message, reply }]);
          
          if (dbError) {
            console.error("Failed to save lead to Supabase:", dbError.message);
          }
        }

        // Return format compatible with both standard JSON clients and Vapi voice webhooks
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          reply, 
          results: [{ toolCallId: "", result: reply }] // Vapi format compatibility
        }));

      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found\n');
});

const PORT = process.env.PORT || 10000;
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
