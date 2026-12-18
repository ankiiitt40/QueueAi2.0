import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

/**
 * Socket.io Manager
 * Handles multiple namespaces and reconnection logic.
 */
class SocketManager {
  constructor() {
    this.sockets = {};
    this.userId = null;
  }

  getSocket(namespace = '/') {
    if (this.sockets[namespace]) return this.sockets[namespace];

    const s = io(`${SOCKET_URL}${namespace}`, {
      autoConnect: false,
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    this.sockets[namespace] = s;
    return s;
  }

  connectAll(userId) {
    this.userId = userId;
    Object.values(this.sockets).forEach(s => {
      if (!s.connected) s.connect();
    });
    
    // Default namespace connection
    const mainSocket = this.getSocket('/');
    if (!mainSocket.connected) {
      mainSocket.connect();
      mainSocket.emit('subscribe:user', userId);
    }
  }

  disconnectAll() {
    Object.values(this.sockets).forEach(s => s.disconnect());
  }
}

export const socketManager = new SocketManager();
export const socket = socketManager.getSocket('/');
