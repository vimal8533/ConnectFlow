import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { io, type Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';

export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

interface SocketContextValue {
  socket: Socket | null;
  connectionState: ConnectionState;
}

const SocketContext = createContext<SocketContextValue | null>(null);

export function SocketProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');

  useEffect(() => {
    if (!isAuthenticated) {
      setSocket((prev) => {
        prev?.disconnect();
        return null;
      });
      setConnectionState('disconnected');
      return;
    }

    setConnectionState('connecting');
    const apiBase = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '';
    const socketUrl =
      (import.meta.env.VITE_SOCKET_URL as string | undefined) ||
      apiBase.replace(/\/api\/?$/, '') ||
      undefined;

    const instance = io(socketUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10_000,
    });

    const onConnect = () => setConnectionState('connected');
    const onDisconnect = () => setConnectionState('reconnecting');
    const onReconnectAttempt = () => setConnectionState('reconnecting');
    const onConnectError = () => setConnectionState('reconnecting');

    instance.on('connect', onConnect);
    instance.on('disconnect', onDisconnect);
    instance.io.on('reconnect_attempt', onReconnectAttempt);
    instance.on('connect_error', onConnectError);

    setSocket(instance);

    return () => {
      instance.off('connect', onConnect);
      instance.off('disconnect', onDisconnect);
      instance.io.off('reconnect_attempt', onReconnectAttempt);
      instance.off('connect_error', onConnectError);
      instance.disconnect();
      setSocket(null);
      setConnectionState('disconnected');
    };
  }, [isAuthenticated]);

  return (
    <SocketContext.Provider value={{ socket, connectionState }}>
      {children}
    </SocketContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSocket(): SocketContextValue {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
}
