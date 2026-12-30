import http from 'node:http';
import { createApp } from './app.js';
import {
  connectDatabase,
  disconnectDatabase,
  startDatabaseReconnectLoop,
} from './config/db.js';
import { env } from './config/env.js';
import { User } from './models/index.js';
import { attachSocketServer } from './sockets/socket.js';

async function bootstrap(): Promise<void> {
  const app = createApp();
  const server = http.createServer(app);
  const io = attachSocketServer(server);

  try {
    await connectDatabase();
    await User.updateMany({ status: 'online' }, { status: 'offline' });
    console.info('Connected to MongoDB (reset stale online statuses).');
  } catch (error) {
    console.warn(
      'MongoDB connection unavailable at startup:',
      error instanceof Error ? error.message : error,
    );
    startDatabaseReconnectLoop();
  }

  server.listen(env.port, () => {
    console.info(`Server running on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = (signal: string) => {
    console.info(`Received ${signal}. Shutting down gracefully...`);
    io.close(() => {
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((error: unknown) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
