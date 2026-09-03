const express = require('express');
const app = express();
const port = process.env.PORT || 10000;

app.use(express.json());

app.get('/', (req, res) => {
  res.send('PinBot server is running!');
});

app.post('/webhook', (req, res) => {
  const message = req.body.message;
  
  if (message && message.type === 'assistant-request') {
    return res.json({
      assistant: {
        name: "PinBot Receptionist",
        model: {
          provider: "openai",
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: "You are a professional 24/7 AI receptionist. Be helpful, concise, and polite."
            }
          ]
        },
        voice: {
          provider: "11labs",
          voiceId: "rachel"
        }
      }
    });
  }
  
  console.log('Received Vapi event:', req.body);
  res.status(200).json({ status: 'success' });
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
