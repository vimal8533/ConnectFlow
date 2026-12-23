import 'dotenv/config';

type NodeEnv = 'development' | 'production' | 'test';

export interface EnvConfig {
  nodeEnv: NodeEnv;
  port: number;
  mongodbUri: string;
  corsOrigin: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  cookieName: string;
}

function parseNodeEnv(value: string | undefined): NodeEnv {
  if (value === 'production' || value === 'test') return value;
  return 'development';
}

function parsePort(value: string | undefined): number {
  const parsed = Number(value ?? 5000);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid PORT environment variable: "${value}"`);
  }
  return parsed;
}

function requireString(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

const nodeEnv = parseNodeEnv(process.env.NODE_ENV);
const defaultDevSecret =
  nodeEnv === 'production' ? undefined : 'dev-only-insecure-secret-change-in-production-32chars';

export const env: EnvConfig = {
  nodeEnv,
  port: parsePort(process.env.PORT),
  mongodbUri: requireString('MONGODB_URI', 'mongodb://127.0.0.1:27017/connectflow'),
  corsOrigin: requireString('CORS_ORIGIN', 'http://localhost:5173'),
  jwtSecret: requireString('JWT_SECRET', defaultDevSecret),
  jwtExpiresIn: requireString('JWT_EXPIRES_IN', '7d'),
  cookieName: requireString('COOKIE_NAME', 'connectflow_session'),
};
