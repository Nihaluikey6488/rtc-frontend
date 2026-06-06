import { createContext, useContext, useEffect, useState, useRef } from 'react';
import io from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { token } = useAuth();
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [activeUsers, setActiveUsers] = useState(new Map());
  const [notifications, setNotifications] = useState([]);

  const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000';

  useEffect(() => {
    if (!token) return;

    // Initialize socket connection
    const socket = io(SOCKET_URL, {
      auth: { token },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    socket.on('connect', () => {
      console.log('Socket connected');
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
      setIsConnected(false);
    });

    socket.on('userOnline', (data) => {
      setActiveUsers(prev => {
        const updated = new Map(prev);
        updated.set(data.userId, new Set(data.socketIds || [data.socketId]));
        return updated;
      });
    });

    socket.on('userSocketAdded', (data) => {
      setActiveUsers(prev => {
        const updated = new Map(prev);
        const existing = updated.get(data.userId) || new Set();
        existing.add(data.socketId);
        updated.set(data.userId, existing);
        return updated;
      });
    });

    socket.on('userSocketRemoved', (data) => {
      setActiveUsers(prev => {
        const updated = new Map(prev);
        const existing = updated.get(data.userId);
        if (existing) {
          existing.delete(data.socketId);
          if (existing.size === 0) updated.delete(data.userId);
          else updated.set(data.userId, existing);
        }
        return updated;
      });
    });

    socket.on('userOffline', (data) => {
      setActiveUsers(prev => {
        const updated = new Map(prev);
        updated.delete(data.userId);
        return updated;
      });
    });

    socket.on('messageNotification', (data) => {
      setNotifications(prev => [...prev, data]);
      try {
        if (typeof Notification !== 'undefined') {
          if (Notification.permission === 'default') {
            Notification.requestPermission();
          }

          if (Notification.permission === 'granted') {
            const title = data.senderName || 'New message';
            const body = data.message || 'You have a new message';
            const notif = new Notification(title, { body, tag: data.conversationId });
            notif.onclick = () => {
              try {
                window.focus();
                if (data.conversationId) {
                  // navigate to chat view; adjust URL if your routing differs
                  window.location.href = `/chat?conversation=${data.conversationId}`;
                }
              } catch (e) {
                // ignore
              }
              notif.close();
            };
          }
        }
      } catch (e) {
        console.error('Notification error:', e);
      }
    });

    socket.on('error', (error) => {
      console.error('Socket error:', error);
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
    };
  }, [token, SOCKET_URL]);

  const emit = (event, data) => {
    if (socketRef.current) {
      socketRef.current.emit(event, data);
    }
  };

  const on = (event, callback) => {
    if (socketRef.current) {
      socketRef.current.on(event, callback);
    }
  };

  const off = (event, callback) => {
    if (socketRef.current) {
      socketRef.current.off(event, callback);
    }
  };

  const removeNotification = (index) => {
    setNotifications(prev => prev.filter((_, i) => i !== index));
  };

  const value = {
    socket: socketRef.current,
    isConnected,
    activeUsers,
    notifications,
    removeNotification,
    emit,
    on,
    off,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return context;
};
