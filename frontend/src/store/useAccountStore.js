import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../services/api';

const useAccountStore = create(
  persist(
    (set, get) => ({
      accounts: [],
      selectedAccountId: null,
      loading: false,
      error: null,

      // Fetch all accounts and set default if none selected
      fetchAccounts: async () => {
        set({ loading: true });
        try {
          const { data } = await api.get('/accounts');
          const accounts = data.accounts || [];
          
          set({ 
            accounts, 
            loading: false,
            // Auto-select first account if nothing is selected or if selected account is gone
            selectedAccountId: get().selectedAccountId && accounts.some(a => a._id === get().selectedAccountId)
              ? get().selectedAccountId 
              : (accounts.length > 0 ? accounts[0]._id : null)
          });
          return accounts; // 🛰️ RETURN DATA FOR POLLING
        } catch (err) {
          set({ error: err.message, loading: false });
          return null;
        }
      },

      setSelectedAccountId: (id) => {
        set({ selectedAccountId: id });
      },

      // Helper to get currently selected account object
      getSelectedAccount: () => {
        const { accounts, selectedAccountId } = get();
        return accounts.find(a => a._id === selectedAccountId) || null;
      },

      // Update account context (Mission) globally
      updateMission: async (accountId, niche, extraData = {}) => {
        set({ loading: true });
        try {
          const { data } = await api.patch(`/accounts/${accountId}/context`, { niche, ...extraData });
          const updatedAccount = data.account;
          
          set((state) => ({
            loading: false,
            accounts: state.accounts.map(a => a._id === accountId ? updatedAccount : a)
          }));
          return true;
        } catch (err) {
          set({ error: err.message, loading: false });
          return false;
        }
      },

      // 🌍 Update Global Scheduling Config
      updateScheduling: async (accountId, config) => {
        set({ loading: true });
        try {
          const { data } = await api.patch(`/accounts/${accountId}/scheduling`, config);
          const updatedAccount = data.account;
          
          set((state) => ({
            loading: false,
            accounts: state.accounts.map(a => a._id === accountId ? updatedAccount : a)
          }));
          return true;
        } catch (err) {
          set({ error: err.message, loading: false });
          return false;
        }
      }
    }),
    {
      name: 'queueai-account-storage',
      partialize: (state) => ({ selectedAccountId: state.selectedAccountId }), // Only persist the selection
    }
  )
);

export default useAccountStore;
