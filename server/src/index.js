import mongoose from 'mongoose';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { startReminders } from './lib/reminders.js';

const config = loadConfig();

await mongoose.connect(config.mongoUri);
const server = createApp(config).listen(config.port, () => {
  console.log(`VitalSync is running on port ${config.port}`);
});

const reminders = startReminders(config);

process.on('SIGTERM', () => {
  clearInterval(reminders);
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
});
