import { create } from 'zustand';
import { socket } from '../services/socket';

/**
 * useRealtimeStore
 * Centralized store for Socket.io state and realtime event management.
 */
const useRealtimeStore = create((set, get) => ({
  isConnected: false,
  activeWorkers: 0,
  queueLatency: '0ms',
  stuckJobs: 0,
  activeSessions: 0,
  lockedAccounts: {}, // accountId -> { locked: bool, workerId: string }
  accountHealth: {}, // accountId -> { sessionHealth: string, proxyStatus: string }
  neuralLogs: [], // Capped at 50 entries
  systemHealth: {
    memoryPressure: 'low',
    cpuUsage: '0%',
    status: 'online'
  },

  // Connection Management
  setConnected: (status) => set({ isConnected: status }),

  // Log Management (Virtualized/Capped)
  addNeuralLog: (log) => set((state) => {
    const newLogs = [log, ...state.neuralLogs].slice(0, 50);
    return { neuralLogs: newLogs };
  }),

  // System Stats Updates
  updateSystemStats: (stats) => set((state) => ({
    activeWorkers: stats.workers || state.activeWorkers,
    queueLatency: stats.latency || state.queueLatency,
    stuckJobs: stats.stuckJobs || state.stuckJobs,
    activeSessions: stats.sessions || state.activeSessions,
    systemHealth: { ...state.systemHealth, ...stats.health }
  })),

  // Socket Lifecycle
  initSocket: (userId) => {
    if (socket.connected) return;

    socket.connect();
    
    socket.on('connect', () => {
      set({ isConnected: true });
      socket.emit('subscribe:user', userId);
    });

    socket.on('disconnect', () => {
      set({ isConnected: false });
    });

    socket.on('system:stats', (stats) => {
      get().updateSystemStats(stats);
    });

    socket.on('neural:log', (log) => {
      get().addNeuralLog({
        ...log,
        timestamp: new Date()
      });
    });

    socket.on('account:lock', ({ accountId, locked, workerId }) => {
      set((state) => ({
        lockedAccounts: { ...state.lockedAccounts, [accountId]: { locked, workerId } }
      }));
    });

    socket.on('account:health', ({ accountId, health }) => {
      set((state) => ({
        accountHealth: { ...state.accountHealth, [accountId]: health }
      }));
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('system:stats');
      socket.off('neural:log');
      socket.off('account:lock');
      socket.off('account:health');
    };
  }
}));

export default useRealtimeStore;
