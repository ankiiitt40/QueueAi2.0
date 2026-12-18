import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import useAccountStore from '../store/useAccountStore';

export const useSocketSync = (user) => {
  const queryClient = useQueryClient();
  const { fetchAccounts } = useAccountStore();

  useEffect(() => {
    if (!(user?._id || user?.id)) return;

    const socket = io(new URL(import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000', location.origin).origin, {
      withCredentials: true, auth: cb => cb({ token: localStorage.getItem('token') })
    });
    let timer;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        for (const key of ['postStats', 'recentPosts', 'scheduledPosts', 'postHistory', 'jobs']) {
          queryClient.invalidateQueries({ queryKey: [key] });
        }
      }, 150);
    };
    // Event Handlers
    const handlers = {
      connect: refresh,
      'post.generated': refresh,
      'post.updated': data => {
        refresh();
        window.dispatchEvent(new CustomEvent('neural-console-log', { detail: data }));
      },
      'job:started': (data) => {
        window.dispatchEvent(new CustomEvent('neural-console-log', { detail: data }));
        queryClient.invalidateQueries({ queryKey: ['postStats'] });
      },
      'job:completed': (data) => {
        toast.success(`Job synchronized to Twitter!`, { icon: '🚀' });
        window.dispatchEvent(new CustomEvent('neural-console-log', { detail: data }));
        queryClient.invalidateQueries({ queryKey: ['postStats'] });
        queryClient.invalidateQueries({ queryKey: ['postHistory'] });
      },
      'job:failed': (data) => {
        toast.error(`Job failure: ${data.message || data.error}`, { icon: '❌' });
        window.dispatchEvent(new CustomEvent('neural-console-log', { detail: data }));
        queryClient.invalidateQueries({ queryKey: ['postStats'] });
        queryClient.invalidateQueries({ queryKey: ['postHistory'] });
      },
      'agent:status': (data) => {
        window.dispatchEvent(new CustomEvent('neural-console-log', { detail: data }));
        queryClient.invalidateQueries({ queryKey: ['postStats'] });
      },
      'account:updated': () => {
        toast.success(`Agent mission updated!`, { icon: '🤖' });
        fetchAccounts();
      },
      'account:disconnected': (data) => {
        toast.error(`Agent @${data.username} lost uplink.`, { duration: 6000, icon: '⚠️' });
        fetchAccounts();
      },
      'sync:success': (data) => {
        toast.success(`Neural Sync Success! Agent @${data.username} is now online.`, { icon: '🚀', duration: 5000 });
        fetchAccounts();
        window.dispatchEvent(new CustomEvent('sync:complete'));
      }
    };

    // Attach all handlers
    Object.entries(handlers).forEach(([event, handler]) => {
      socket.on(event, handler);
    });

    return () => {
      // 🛡️ Strict Cleanup
      Object.entries(handlers).forEach(([event, handler]) => {
        socket.off(event, handler);
      });
      clearTimeout(timer);
      socket.disconnect();
    };
  }, [user?._id, user?.id, queryClient, fetchAccounts]);
};
