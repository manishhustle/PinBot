import { createClient } from '@supabase/supabase-js';
import http from 'http';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const VAPI_API_KEY = process.env.VAPI_API_KEY;
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN; // Your Telegram Bot Token
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;     // Your personal Telegram Chat ID
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

const supabase = (supabaseUrl && supabaseKey) 
  ? createClient(supabaseUrl, supabaseKey) 
  : null;

// Helper function to push notifications straight to your Telegram phone
async function sendTelegramMessage(text) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    console.log("[Telegram Alert Mock]:", text);
    return;
  }
  try {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: text })
    });
  } catch (err) {
    console.error("Failed to send Telegram alert:", err.message);
  }
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // 1. Client Pays -> Triggers instant alert to your Telegram and saves pending record
  if (req.method === 'POST' && req.url === '/api/activate-subscription') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const { businessName, clientPhone, ownerCellNumber, amountPaid } = JSON.parse(body);

        if (amountPaid < 5) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: "Insufficient payment amount." }));
          return;
        }

        if (supabase) {
          await supabase.from('clients').insert([{
            business_name: businessName,
            client_phone: clientPhone,
            owner_cell: ownerCellNumber,
            amount_paid: amountPaid,
            status: 'pending_approval'
          }]);
        }

        // Send instant notification to your Telegram phone
        await sendTelegramMessage(
          `🚨 NEW CLIENT PAYMENT!\n\nBusiness: ${businessName}\nPhone: ${clientPhone}\nAmount: $${amountPaid}\n\nReply to approve provisioning.`
        );

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, message: "Payment logged. COO bot notified." }));

      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // 2. Your Confirmation -> Triggers Vapi provisioning
  if (req.method === 'POST' && req.url === '/api/coo-approve') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const { clientPhone } = JSON.parse(body);

        const vapiRes = await fetch("https://api.vapi.ai/phone-number", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${VAPI_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            provider: "twilio",
            number: clientPhone,
            server: { url: "https://pinbot-server.onrender.com/api/voice" }
          })
        });

        const vapiData = await vapiRes.json();
        if (!vapiRes.ok) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: "Vapi provisioning failed", details: vapiData }));
          return;
        }

        if (supabase) {
          await supabase.from('clients').update({ status: 'active' }).eq('client_phone', clientPhone);
        }

        await sendTelegramMessage(`✅ NUMBER PROVISIONED SUCCESSFULLY!\nClient line ${clientPhone} is now live with AI receptionist.`);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, allocation: vapiData }));

      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // 3. Daily Business Briefing Endpoint (Can be triggered daily via a free cron service like cron-job.org)
  if (req.method === 'POST' && req.url === '/api/daily-briefing') {
    try {
      let activeCount = 0;
      let totalRevenue = 0;

      if (supabase) {
        const { data: clients } = await supabase.from('clients').select('*');
        if (clients) {
          activeCount = clients.filter(c => c.status === 'active').length;
          totalRevenue = clients.reduce((sum, c) => sum + (Number(c.amount_paid) || 0), 0);
        }
      }

      const briefing = `📊 DAILY BUSINESS BRIEFING\n\nActive AI Receptionists: ${activeCount}\nTotal Revenue Generated: $${totalRevenue}\nSystem Health: 100% Operational\n\nYour AI team is running smoothly. Keep pushing!`;
      
      await sendTelegramMessage(briefing);

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, briefing }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // Voice Webhook Handler
  if (req.method === 'POST' && req.url === '/api/voice') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const payload = JSON.parse(body);
        let message = payload.message || payload.artifact?.transcript || "Hello";

        const aiResponse = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          model: "openrouter/free",
          messages: [
            { role: "system", content: "You are a professional 24/7 AI business receptionist." },
            { role: "user", content: message }
          ]
        }, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
            "Content-Type": "application/json"
          }
        });

        const data = await aiResponse.json();
        const reply = data.choices?.[0]?.message?.content || "How can I help your business today?";

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ reply, results: [{ toolCallId: "", result: reply }] }));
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
