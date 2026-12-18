import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Send,
  Loader2,
  Trash2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Activity,
} from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import useAccountStore from '../store/useAccountStore';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function SchedulePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { accounts, selectedAccountId, setSelectedAccountId, fetchAccounts } = useAccountStore();

  const [manualKey, setManualKey] = useState(() => crypto.randomUUID());
  const [tweet, setTweet] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');

  useEffect(() => {
    if (accounts.length === 0) fetchAccounts();
  }, [accounts.length, fetchAccounts]);

  const selectedAccount = accounts.find((a) => a._id === selectedAccountId);

  const { data: statsData } = useQuery({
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
    queryKey: ['scheduledPosts', selectedAccountId],
    queryFn: async () => {
      const res = await api.get('/posts', {
        params: {
          limit: 10,
          ...(selectedAccountId ? { accountId: selectedAccountId } : {}),
        },
      });
      return res.data;
    },
  });

  const stats = statsData?.stats || statsData?.data || statsData || {};
  const posts = (statsData?.upcoming || postsData?.posts || []).filter(p => p.status === 'scheduled');
  async function reschedule(post, value) {
    if (!value) return;
    try {
      await api.put('/jobs/' + post._id, { scheduledTime: new Date(value).toISOString() });
      queryClient.invalidateQueries({ queryKey: ['postStats'] });
      toast.success('Rescheduled');
    } catch { toast.error('Could not reschedule'); }
  }

  const mutation = useMutation({
    mutationFn: (data) => api.post('/jobs/schedule', data),
    onSuccess: ({ data }) => {
      toast.success(data.queueState === 'registration_pending' ? 'Saved. Waiting for queue registration.' : 'Post scheduled.');
      setManualKey(crypto.randomUUID());
      setTweet('');
      setScheduledTime('');
      queryClient.invalidateQueries({ queryKey: ['postStats'] });
      queryClient.invalidateQueries({ queryKey: ['scheduledPosts'] });
      queryClient.invalidateQueries({ queryKey: ['recentPosts'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Scheduling failed');
    },
  });

  const handleSchedule = (e) => {
    e.preventDefault();
    if (!selectedAccountId) return toast.error('Please select an account');
    if (!tweet.trim()) return toast.error('Post content is required');
    if (!scheduledTime) return toast.error('Schedule date & time is required');
    const dt = new Date(scheduledTime);
    if (dt.getTime() <= Date.now()) {
      return toast.error('Schedule time must be in the future');
    }

    mutation.mutate({
      accountId: selectedAccountId,
      tweet: tweet.trim(), idempotencyKey: manualKey,
      scheduledTime: dt.toISOString(),
    });
  };

  const handleCancelPost = async (postId) => {
    try {
      await api.delete(`/posts/${postId}`);
      toast.success('Scheduled post cancelled');
      queryClient.invalidateQueries({ queryKey: ['postStats'] });
      queryClient.invalidateQueries({ queryKey: ['scheduledPosts'] });
    } catch {
      toast.error('Failed to cancel post');
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 p-6 lg:p-10">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-grey-neutral pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-block rounded bg-yellow px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ink">
            Publishing Workspace
          </span>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-ink sm:text-5xl">
            POST SCHEDULER.
          </h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-md border border-ink bg-green px-3 py-1.5 text-xs font-bold text-ink">
          <span className="h-2 w-2 rounded-full bg-ink animate-pulse" />
          Worker Online
        </span>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Select Account + Write Post + Yellow Schedule Panel */}
        <form onSubmit={handleSchedule} className="space-y-6 lg:col-span-7">
          {/* Select Account */}
          <div className="rounded-lg border border-ink bg-surface p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-grey-data">
                Select Account
              </span>
              {accounts.length === 0 && (
                <button
                  type="button"
                  onClick={() => navigate('/settings')}
                  className="text-xs font-bold text-brand underline"
                >
                  Connect Account
                </button>
              )}
            </div>

            {accounts.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {accounts.map((acc) => {
                  const active = acc._id === selectedAccountId;
                  return (
                    <button
                      key={acc._id}
                      type="button"
                      onClick={() => setSelectedAccountId(acc._id)}
                      className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-bold ${
                        active
                          ? 'border-ink bg-brand text-ink'
                          : 'border-grey-neutral bg-canvas text-ink hover:border-ink'
                      }`}
                    >
                      <span className="h-2 w-2 rounded-full bg-green" />@{acc.username}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-grey-glitch">
                No connected accounts found. Connect an account in Agent Studio.
              </p>
            )}
          </div>

          {/* Write Your Post */}
          <div className="rounded-lg border border-ink bg-surface p-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-grey-data">
                Write Your Post
              </span>
              <span
                className={`font-mono text-xs font-bold ${
                  tweet.length > 280 ? 'text-orange' : 'text-grey-glitch'
                }`}
              >
                {tweet.length}/280
              </span>
            </div>
            <textarea
              rows={5}
              value={tweet}
              onChange={(e) => setTweet(e.target.value)}
              placeholder="Write your post content..."
              className="input-field resize-none"
            />
          </div>

          {/* Yellow Schedule Panel */}
          <div className="rounded-lg border border-ink bg-yellow p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Calendar size={16} className="text-ink" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-ink">
                Schedule Date & Time
              </span>
            </div>
            <input
              type="datetime-local"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              className="input-field border-ink"
              required
            />
            <button
              type="submit"
              disabled={mutation.isPending || tweet.length > 280}
              className="primary-button w-full"
            >
              {mutation.isPending ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Send size={15} />
              )}
              Schedule Post
            </button>
          </div>
        </form>

        {/* Right Column: Live Preview + Queue Status + Upcoming Posts */}
        <div className="space-y-6 lg:col-span-5">
          {/* Live Post Preview */}
          <div className="rounded-lg border border-ink bg-surface p-5">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-grey-glitch">
              LIVE POST PREVIEW
            </span>
            <div className="mt-3 rounded-md border border-grey-neutral bg-canvas p-4">
              <div className="mb-2 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-ink bg-brand text-xs font-black text-ink">
                  {(selectedAccount?.username || 'X')[0].toUpperCase()}
                </div>
                <div>
                  <p className="text-xs font-bold text-ink">
                    {selectedAccount ? `@${selectedAccount.username}` : '@account'}
                  </p>
                  <p className="font-mono text-[10px] text-grey-glitch">
                    {scheduledTime ? new Date(scheduledTime).toLocaleString() : 'Not scheduled yet'}
                  </p>
                </div>
              </div>
              <p className="whitespace-pre-wrap text-sm text-ink">
                {tweet || 'Your post preview will appear here...'}
              </p>
            </div>
          </div>

          {/* Real Queue Status */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-ink bg-yellow p-4">
              <div className="flex items-center justify-between text-xs font-bold text-ink">
                <span>Pending</span>
                <Clock size={14} />
              </div>
              <p className="mt-2 text-2xl font-black tabular-nums">{stats.scheduled ?? 0}</p>
            </div>
            <div className="rounded-lg border border-ink bg-green p-4">
              <div className="flex items-center justify-between text-xs font-bold text-ink">
                <span>Completed</span>
                <CheckCircle2 size={14} />
              </div>
              <p className="mt-2 text-2xl font-black tabular-nums">{stats.posted ?? 0}</p>
            </div>
            <div className="rounded-lg border border-ink bg-blue p-4">
              <div className="flex items-center justify-between text-xs font-bold text-ink">
                <span>Active</span>
                <Activity size={14} />
              </div>
              <p className="mt-2 text-2xl font-black tabular-nums">{stats.processing ?? 0}</p>
            </div>
            <div className="rounded-lg border border-orange bg-orange/20 p-4">
              <div className="flex items-center justify-between text-xs font-bold text-ink">
                <span>Failed</span>
                <AlertTriangle size={14} />
              </div>
              <p className="mt-2 text-2xl font-black tabular-nums">{stats.failed ?? 0}</p>
            </div>
          </div>

          {/* Upcoming Posts */}
          <div className="rounded-lg border border-ink bg-surface p-5">
            <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-ink">
              Upcoming Posts
            </h2>
            {posts.length === 0 ? (
              <p className="text-xs text-grey-glitch">No scheduled posts yet.</p>
            ) : (
              <div className="divide-y divide-grey-neutral">
                {posts.map((post) => (
                  <div key={post._id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-ink">
                        {Array.isArray(post.content) ? post.content[0] : post.content}
                      </p>
                      <p className="font-mono text-[10px] text-grey-glitch">
                        {post.scheduledAt ? new Date(post.scheduledAt).toLocaleString(undefined, { timeZone: selectedAccount?.settings?.timezone, timeZoneName: 'short' }) : 'Immediate'}
                      </p>
                    </div>
                    <form onSubmit={e => { e.preventDefault(); reschedule(post, e.currentTarget.elements.time.value); }}>
                      <input name="time" aria-label="New time in browser timezone" type="datetime-local" required className="text-xs" />
                      <button className="secondary-button" type="submit">Reschedule</button>
                    </form>
                    <button
                      type="button"
                      onClick={() => handleCancelPost(post._id)}
                      className="rounded p-1.5 text-grey-glitch hover:bg-orange/15 hover:text-orange"
                      aria-label="Cancel scheduled post"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
