require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initCronJobs } = require('./services/cronService');
const challengeRoutes = require('./routes/challengeRoutes');

const app = express();
const PORT = process.env.PORT || 8081;

app.use(cors());
app.use(express.json());

app.use('/api/challenges', challengeRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date() });
});

// Initialize Cron Jobs
initCronJobs();

app.listen(PORT, () => {
  console.log(`Challenge Generation Service is running on port ${PORT}`);
});
