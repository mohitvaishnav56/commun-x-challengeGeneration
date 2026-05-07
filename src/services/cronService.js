const cron = require('node-cron');
const { generateChallenge } = require('./llmService');

const initCronJobs = () => {
  // Generates a challenge at 9:00 AM every day
  cron.schedule('51 17 * * *', async () => {
    console.log('[cronService] Triggering morning challenge generation...');
    try {
      await generateChallenge();
    } catch (error) {
      console.error('[cronService] Morning generation failed:', error);
    }
  });

  // Generates a challenge at 6:00 PM every day
  cron.schedule('0 18 * * *', async () => {
    console.log('[cronService] Triggering evening challenge generation...');
    try {
      await generateChallenge();
    } catch (error) {
      console.error('[cronService] Evening generation failed:', error);
    }
  });

  console.log('[cronService] Cron jobs initialized for 9 AM and 6 PM.');
};

module.exports = {
  initCronJobs
};
