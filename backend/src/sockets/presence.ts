/**
 * In-memory multi-connection presence tracker.
 * Supports multiple browser tabs per user and avoids redundant DB writes
 * by only signaling transitions between 0 and 1 active connections.
 */
export class PresenceTracker {
  private readonly connections = new Map<string, Set<string>>();

  /** Returns true only when the user transitions from offline (0) to online (1). */
  addConnection(userId: string, socketId: string): boolean {
    let sockets = this.connections.get(userId);
    if (!sockets) {
      sockets = new Set<string>();
      this.connections.set(userId, sockets);
    }
    const wasOffline = sockets.size === 0;
    sockets.add(socketId);
    return wasOffline;
  }

  /** Returns true only when the user transitions from online (1) to offline (0). */
  removeConnection(userId: string, socketId: string): boolean {
    const sockets = this.connections.get(userId);
    if (!sockets) return false;
    sockets.delete(socketId);
    if (sockets.size === 0) {
      this.connections.delete(userId);
      return true;
    }
    return false;
  }

  isOnline(userId: string): boolean {
    const sockets = this.connections.get(userId);
    return sockets !== undefined && sockets.size > 0;
  }

  getConnectionCount(userId: string): number {
    return this.connections.get(userId)?.size ?? 0;
  }
}
