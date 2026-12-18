import { create } from 'zustand';

/**
 * Zustand store for Global UI State
 * Handles sidebar, modals, and interface preferences
 */
const useUIStore = create((set) => ({
  // Sidebar state
  isSidebarOpen: true,
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  setSidebar: (open) => set({ isSidebarOpen: open }),

  // Dashboard filters
  jobFilter: 'all', // all, scheduled, posted, failed
  setJobFilter: (filter) => set({ jobFilter: filter }),

  // Notification / Toast preferences (Global)
  isNotificationsEnabled: true,
  toggleNotifications: () => set((state) => ({ isNotificationsEnabled: !state.isNotificationsEnabled })),

  // Theme (Locked to dark for now, but ready for expansion)
  theme: 'dark',
  
  // App-wide loading overlay
  isAppLoading: false,
  setAppLoading: (loading) => set({ isAppLoading: loading }),
}));

export default useUIStore;
