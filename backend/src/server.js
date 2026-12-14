import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { createApp } from './app.js';

const startServer = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB');

    const app = createApp();
    app.listen(env.port, () => {
      console.log(`PONPICKLE API running on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('Failed to start PONPICKLE backend:', err.message);
    process.exit(1);
  }
};

startServer();
