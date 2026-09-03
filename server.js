const express = require('express');
const app = express();
const port = process.env.PORT || 10000;

app.use(express.json());

app.get('/', (req, res) => {
  res.send('PinBot server is running!');
});

app.post('/webhook', (req, res) => {
  console.log('Received Vapi webhook event:', req.body);
  res.status(200).json({ status: 'success' });
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
