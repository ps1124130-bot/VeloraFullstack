import http from 'http';
import dns from 'node:dns';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { initSocketIO } from './config/socket.js';
import { seedDatabase } from './utils/seedData.js';
import { dispatchDueReminders } from './services/reminderService.js';

const startServer = async () => {
  try {
    if (env.mongoDnsServers.length > 0) {
      dns.setServers(env.mongoDnsServers);
    }
    await connectDB();
    await seedDatabase();

    const app = createApp();
    const httpServer = http.createServer(app);
    initSocketIO(httpServer);

    httpServer.listen(env.port, () => {
      console.log(`VELORA server running on http://localhost:${env.port} (${env.nodeEnv})`);
    });

    // Periodic reminder check every 60 minutes
    const reminderInterval = setInterval(() => {
      dispatchDueReminders().catch((err) => console.error('Reminder dispatch error:', err.message));
    }, 60 * 60 * 1000);

    const shutdown = () => {
      clearInterval(reminderInterval);
      httpServer.close(() => {
        process.exit(0);
      });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error('Failed to start VELORA server:', error);
    process.exit(1);
  }
};

startServer();
