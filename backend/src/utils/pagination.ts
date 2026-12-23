import mongoose from 'mongoose';

export interface MessageCursor {
  createdAt: Date;
  id: string;
}

export function isValidObjectId(value: string): boolean {
  return mongoose.Types.ObjectId.isValid(value);
}

export function parsePageLimit(raw: unknown, defaultLimit = 30, maxLimit = 100): number {
  const num = Number(raw ?? defaultLimit);
  if (!Number.isFinite(num) || num < 1) return defaultLimit;
  return Math.min(Math.floor(num), maxLimit);
}

export function encodeCursor(createdAt: Date, id: string): string {
  return Buffer.from(`${createdAt.toISOString()}|${id}`, 'utf8').toString('base64url');
}

export function decodeCursor(raw: string): MessageCursor | null {
  try {
    const decoded = Buffer.from(raw, 'base64url').toString('utf8');
    const [iso, id] = decoded.split('|');
    if (!iso || !id || !isValidObjectId(id)) return null;
    const createdAt = new Date(iso);
    if (Number.isNaN(createdAt.getTime())) return null;
    return { createdAt, id };
  } catch {
    return null;
  }
}
