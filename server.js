const express = require('express');
const app = express();
const port = process.env.PORT || 10000;

app.use(express.json());

app.get('/', (req, res) => {
  res.send('PinBot server is running!');
});

app.post('/webhook', (req, res) => {
  const message = req.body.message;
  
  // 1. Handle dynamic assistant configuration when a call starts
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
              content: "You are a professional 24/7 AI receptionist. When customers want to book an appointment, ask for their name, preferred date, and time, then use the book_appointment tool to confirm it."
            }
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "book_appointment",
                description: "Book an appointment for a customer by providing their name, date, and time.",
                parameters: {
                  type: "object",
                  properties: {
                    customer_name: { type: "string", description: "The full name of the customer" },
                    date: { type: "string", description: "The appointment date (e.g. tomorrow or YYYY-MM-DD)" },
                    time: { type: "string", description: "The appointment time (e.g. 2:00 PM)" }
                  },
                  required: ["customer_name", "date", "time"]
                }
              }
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

  // 2. Handle tool calls executed by the AI during a live call
  if (message && message.type === 'tool-calls') {
    const toolCallList = message.toolCallList;
    const results = [];

    for (const toolCall of toolCallList) {
      if (toolCall.function.name === 'book_appointment') {
        const { customer_name, date, time } = toolCall.function.arguments;
        
        console.log(`Booking confirmed for ${customer_name} on ${date} at ${time}`);
        
        results.push({
          toolCallId: toolCall.id,
          result: `Success! The appointment for ${customer_name} has been booked for ${date} at ${time}.`
        });
      }
    }

    return res.json({ results });
  }
  
  console.log('Received Vapi event:', req.body);
  res.status(200).json({ status: 'success' });
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
