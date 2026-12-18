import PublicationReview from '../components/PublicationReview';
import { useState, useEffect, Suspense, lazy } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Activity,
  AlertTriangle,
  Plus,
  Terminal,
  Cpu,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuthStore from '../store/useAuthStore';
import useAccountStore from '../store/useAccountStore';
import api from '../services/api';
import MetricCard from '../components/dashboard/MetricCard';

const Studio3DStage = lazy(() => import('../components/three/Studio3DStage'));

export default function Dashboard() {
  const { user } = useAuthStore();
  const { accounts, fetchAccounts, selectedAccountId, setSelectedAccountId } = useAccountStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [deploying, setDeploying] = useState(null);
  const [neuralLogs, setNeuralLogs] = useState([]);
  const [isNeuralActive, setIsNeuralActive] = useState(false);

  useEffect(() => {
    fetchAccounts();

    let resetTimer;
    const handleNeuralLog = (e) => {
      const data = e.detail;
      if (data.accountId && data.accountId !== selectedAccountId) return;
      setNeuralLogs((prev) => [...prev.slice(-14), { ...data, timestamp: new Date() }]);
      clearTimeout(resetTimer);
      setIsNeuralActive(true);
      resetTimer = setTimeout(() => setIsNeuralActive(false), 3000);
    };

    window.addEventListener('neural:log', handleNeuralLog);
    window.addEventListener('neural-console-log', handleNeuralLog);
    return () => {
      clearTimeout(resetTimer);
      window.removeEventListener('neural:log', handleNeuralLog);
      window.removeEventListener('neural-console-log', handleNeuralLog);
    };
  }, [fetchAccounts, selectedAccountId]);

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['postStats', selectedAccountId],
    queryFn: async () => {
      const res = await api.get('/posts/stats', {
        params: selectedAccountId ? { accountId: selectedAccountId } : {},
      });
      return res.data;
    },
    refetchInterval: 15000,
  });

  const { data: postsData } = useQuery({
    queryKey: ['recentPosts', selectedAccountId], refetchInterval: 20000,
    queryFn: async () => {
      const res = await api.get('/posts', {
        params: {
          limit: 6,
          ...(selectedAccountId ? { accountId: selectedAccountId } : {}),
        },
      });
      return res.data;
    },
  });

  const stats = statsData?.stats || statsData?.data || statsData || {};
  const posts = postsData?.posts || postsData?.data || (Array.isArray(postsData) ? postsData : []);
  const selectedAccount = accounts.find((a) => a._id === selectedAccountId);

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 p-6 lg:p-10">
      {/* Editorial Hero Header */}
      <div className="flex flex-col gap-6 border-b border-grey-neutral pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="rounded bg-brand px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ink">
              Creative Automation Studio
            </span>
            <span className="inline-flex items-center gap-1.5 rounded border border-ink bg-surface px-2.5 py-0.5 text-[11px] font-bold text-ink">
              <span
                className={`h-2 w-2 rounded-full ${
                  isNeuralActive ? 'bg-blue animate-ping' : 'bg-green'
                }`}
              />
              {isNeuralActive ? 'Activity received' : 'Recent activity'}
            </span>
          </div>

          <h1 className="text-4xl font-black tracking-tight text-ink sm:text-5xl lg:text-6xl">
            CREATE. SCHEDULE.{' '}
            <span className="inline-block bg-yellow px-2">SWITCH OFF.</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm font-medium text-grey-data">
            Welcome back, {user?.username || 'Commander'}. Manage your Playwright browser
            automation, BullMQ queues, and scheduled content from one editorial workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {accounts.length > 0 && (
            <select
              value={selectedAccountId || ''}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="rounded-md border border-ink bg-surface px-3.5 py-2.5 text-sm font-semibold text-ink focus:outline-none"
            >
              <option value="">All Accounts ({accounts.length})</option>
              {accounts.map((acc) => (
                <option key={acc._id} value={acc._id}>
                  @{acc.username}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => navigate('/settings')}
            className="secondary-button"
          >
            Connect Account
          </button>
          <button
            onClick={() => navigate('/generate')}
            className="primary-button"
          >
            <Plus size={16} />
            New Post
          </button>
        </div>
      </div>

      {/* Asymmetrical Colour-Blocked Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Scheduled"
          value={stats.scheduled ?? 0}
          description="Queued in BullMQ"
          icon={Calendar}
          tone="yellow"
          loading={statsLoading}
          onClick={() => navigate('/schedule')}
        />
        <MetricCard
          title="Completed"
          value={stats.posted ?? 0}
          description="Published successfully"
          icon={CheckCircle2}
          tone="green"
          loading={statsLoading}
        />
        <MetricCard
          title="Active Engine"
          value={isNeuralActive ? 'Running' : 'Ready'}
          description="Playwright Chromium"
          icon={Activity}
          tone="blue"
          onClick={() => navigate('/automation')}
        />
        <MetricCard
          title="Failed"
          value={stats.failed ?? 0}
          description="Needs attention"
          icon={AlertTriangle}
          tone="orange"
          loading={statsLoading}
        />
      </div>

      {/* Asymmetric Split: 3D Tactile Browser + Live Execution Console */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col justify-between rounded-lg border border-ink bg-surface p-6 lg:col-span-5"
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-ink">
                Playwright Browser Stage
              </h2>
              <p className="text-xs text-grey-glitch">
                {selectedAccount ? `Active session: @${selectedAccount.username}` : 'Select an account to inspect'}
              </p>
            </div>
            <button
              onClick={() => navigate('/automation')}
              className="inline-flex items-center gap-1 rounded-md border border-ink bg-canvas px-2.5 py-1 text-xs font-bold text-ink hover:bg-yellow"
            >
              Pipeline <ArrowUpRight size={13} />
            </button>
          </div>

          <Suspense
            fallback={
              <div className="h-[240px] w-full animate-pulse rounded-lg border border-grey-neutral bg-grey-sync" />
            }
          >
            <Studio3DStage
              status={isNeuralActive ? 'active' : 'idle'}
              className="h-[240px] w-full"
            />
          </Suspense>
        </motion.div>

        {/* Solid Black Monospace Execution Console */}
        <div className="flex flex-col rounded-lg border border-ink bg-ink p-6 text-white lg:col-span-7">
          <div className="mb-4 flex items-center justify-between border-b border-white/15 pb-3">
            <div className="flex items-center gap-2">
              <Terminal size={16} className="text-brand" />
              <h2 className="font-mono text-sm font-semibold tracking-tight">
                LIVE EXECUTION CONSOLE
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded bg-white/10 px-2 py-0.5 font-mono text-[11px] text-green">
              <Cpu size={12} /> BullMQ + Playwright
            </span>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto font-mono text-xs max-h-[220px]">
            {neuralLogs.length === 0 ? (
              <p className="text-white/50">
                Waiting for worker events... Schedule a post or open Automation Center to see live execution logs.
              </p>
            ) : (
              neuralLogs.map((log, i) => (
                <div key={i} className="flex items-start gap-3 border-b border-white/5 pb-1.5">
                  <span className="shrink-0 text-white/40">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                  <span className="text-brand">[{log.status || 'INFO'}]</span>
                  <span className="text-white/90">{log.message || JSON.stringify(log)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Upcoming & Recent Posts Editorial Table */}
      <div className="rounded-lg border border-ink bg-surface p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-extrabold tracking-tight text-ink">
            Recent & Upcoming Queue
          </h2>
          <button
            onClick={() => navigate('/schedule')}
            className="secondary-button py-1.5 text-xs"
          >
            View Calendar <ArrowUpRight size={14} />
          </button>
        </div>

        {posts.length === 0 ? (
          <div className="rounded-md border border-dashed border-grey-neutral bg-canvas p-8 text-center">
            <p className="text-sm font-semibold text-grey-data">No posts in queue yet.</p>
            <button
              onClick={() => navigate('/generate')}
              className="primary-button mt-3 text-xs"
            >
              Create First Post
            </button>
          </div>
        ) : (
          <div className="divide-y divide-grey-neutral">
            {posts.map((post) => (
              <div
                key={post._id}
                className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="line-clamp-1 max-w-2xl text-sm font-medium text-ink">
                  {Array.isArray(post.content) ? post.content[0] : post.content}
                </p>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-grey-glitch">
                    {post.scheduledAt
                      ? new Date(post.scheduledAt).toLocaleString()
                      : 'Immediate'}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-bold uppercase ${
                      post.status === 'posted'
                        ? 'bg-green text-ink'
                        : post.status === 'failed'
                        ? 'bg-orange text-ink'
                        : 'bg-yellow text-ink'
                    }`}
                  >
                    {post.status || 'scheduled'}
                  </span>
                  {post.lastError && <span className="text-xs">{post.lastError}</span>}
                  {['manual','unknown_outcome'].includes(post.status) && <PublicationReview post={post} refresh={() => queryClient.invalidateQueries()} />}
                  {['scheduled','failed','requires_reauth'].includes(post.status) && (
                    <button
                      type="button"
                      onClick={async () => {
                        setDeploying(post._id);
                        try {
                          toast.loading('Submitting Post Now...', { id: `deploy-${post._id}` });
                          const { data } = await api.post(`/posts/${post._id}/${post.status !== 'scheduled' ? 'retry' : 'deploy'}`);
                          toast.success('Queue: ' + data.queueState, { id: `deploy-${post._id}` });
                          queryClient.invalidateQueries({ queryKey: ['postStats'] });
                          queryClient.invalidateQueries({ queryKey: ['recentPosts'] });
                        } catch (err) {
                          toast.error(err.response?.data?.message || 'Post Now failed', { id: `deploy-${post._id}` });
                        } finally { setDeploying(null); }
                      }}
                      disabled={Boolean(deploying)}
                      className="rounded border border-ink bg-brand px-2.5 py-1 text-[11px] font-bold text-ink hover:bg-ink hover:text-white"
                    >
                      {post.status !== 'scheduled' ? 'Retry' : 'Post Now'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
