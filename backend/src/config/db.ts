import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATE_LABELS: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export function getDatabaseStatus(): string {
  return READY_STATE_LABELS[mongoose.connection.readyState] ?? 'unknown';
}

export async function connectDatabase(): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 10_000,
  });
}

let retryTimer: NodeJS.Timeout | null = null;

export function startDatabaseReconnectLoop(intervalMs = 5_000): void {
  if (retryTimer) return;
  retryTimer = setInterval(() => {
    if (mongoose.connection.readyState === 1 || mongoose.connection.readyState === 2) {
      return;
    }
    console.info('Retrying MongoDB connection...');
    void connectDatabase()
      .then(() => {
        console.info('Connected to MongoDB.');
        if (retryTimer) {
          clearInterval(retryTimer);
          retryTimer = null;
        }
      })
      .catch((error: unknown) => {
        console.warn(
          'MongoDB reconnect failed:',
          error instanceof Error ? error.message : String(error),
        );
      });
  }, intervalMs);
  retryTimer.unref();
}

export async function disconnectDatabase(): Promise<void> {
  if (retryTimer) {
    clearInterval(retryTimer);
    retryTimer = null;
  }
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
