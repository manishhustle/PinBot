import { createClient } from '@supabase/supabase-js';
import Groq from 'groq-sdk';
import http from 'http';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
const groq = new Groq({ apiKey: process.env.LLM_API_KEY });

const server = http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/webhook') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        const transcript = data.message?.transcript || "No transcript provided";
        const callerPhone = data.message?.call?.customer?.number || "Unknown";

        // Optional: Analyze transcript with Groq for a quick summary or lead name
        const completion = await groq.chat.completions.create({
          model: "llama-3.3-70b-versatile",
          messages: [{ role: "user", content: `Extract the caller's name if mentioned, otherwise output "Unknown". Transcript: ${transcript}` }],
        });
        const clientName = completion.choices[0]?.message?.content || "Unknown";

        // Save to Supabase
        await supabase.from('reception_logs').insert([{
          caller_phone: callerPhone,
          client_name: clientName,
          transcript: transcript,
          status: 'completed'
        }]);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'success' }));
      } catch (err) {
        console.error(err);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  }
});

server.listen(3000, () => {
  console.log('PinBot server running on port 3000');
});
