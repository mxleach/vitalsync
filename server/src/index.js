import mongoose from 'mongoose';
import { createApp } from './app.js';
import { loadConfig } from './config.js';

const config = loadConfig();

await mongoose.connect(config.mongoUri);
const server = createApp(config).listen(config.port, () => {
  console.log(`VitalSync is running on port ${config.port}`);
});

process.on('SIGTERM', () => {
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
});
