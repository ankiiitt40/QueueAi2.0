import { useState, useEffect } from 'react';
import {
  Save,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Sliders,
  Trash2,
} from 'lucide-react';
import api from '../services/api';
import useAccountStore from '../store/useAccountStore';
import toast from 'react-hot-toast';
import SchedulerConfig from '../components/SchedulerConfig';
import { worldTimezones } from '../utils/timezones';

export default function Settings() {
  const { accounts, selectedAccountId, setSelectedAccountId, fetchAccounts } = useAccountStore();
  const selectedAccount = accounts.find((a) => a._id === selectedAccountId);



  const [connecting, setConnecting] = useState(false);
  const [connectionState, setConnectionState] = useState(null);

  const [edits, setEdits] = useState({});
  const formData = edits[selectedAccountId] || {
    niche: selectedAccount?.context?.niche || '',
    tone: selectedAccount?.context?.tone || 'Professional',
    style: selectedAccount?.context?.style || 'Informative',
    interests: selectedAccount?.context?.interests?.join(', ') || '',
    keywords: selectedAccount?.context?.keywords?.join(', ') || '',
    geography: selectedAccount?.context?.geography || 'Global',
    timezone: selectedAccount?.settings?.timezone || 'UTC',
  };
  const setFormData = data => setEdits(current => ({ ...current, [selectedAccountId]: data }));
  const [loading, setLoading] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);

  useEffect(() => { fetchAccounts(); }, [fetchAccounts]);

  const [health, setHealth] = useState(null);
  useEffect(() => {
    api.get('/health', { validateStatus: code => [200,503].includes(code) })
      .then(({ data }) => setHealth(data)).catch(() => {});
  }, []);
  const handleAddAccount = async (event) => {
    event.preventDefault();
    setConnecting(true);
    setConnectionState({ status: 'BROWSER_LAUNCHING', error: null, connectionId: null });
    try {
      const { data } = await api.post('/accounts/connection/start', { username: '', niche: 'Technology' });
      const cid = data.connectionId;
      setConnectionState({ status: data.status || 'BROWSER_LAUNCHING', error: null, connectionId: cid });
      const poll = async () => {
        try {
          const res = await api.get(`/accounts/connection/${cid}`);
          if (res.data.status === 'CONNECTED') {
            await fetchAccounts();
            if (res.data.account?._id) setSelectedAccountId(res.data.account._id);
            setConnecting(false);
            setConnectionState({});
            return;
          }
          if (['FAILED', 'CANCELLED', 'EXPIRED'].includes(res.data.status)) {
            setConnectionState({ error: res.data.error || `Connection ${res.data.status.toLowerCase()}` });
            setConnecting(false);
            return;
          }
          setConnectionState({ status: res.data.status, connectionId: cid });
          setTimeout(poll, 1500);
        } catch {
          setConnectionState({ error: 'Connection status check failed.' });
          setConnecting(false);
        }
      };
      setTimeout(poll, 1500);
    } catch {
      setConnectionState({ error: 'Could not start Playwright browser login.' });
      setConnecting(false);
    }
  };

  const handleSave = async () => {
    if (!selectedAccountId) return toast.error('No agent selected');
    setLoading(true);
    try {
      const payload = {
        niche: formData.niche,
        tone: formData.tone,
        style: formData.style,
        geography: formData.geography,
        interests: formData.interests.split(',').map((i) => i.trim()).filter(Boolean),
        keywords: formData.keywords.split(',').map((k) => k.trim()).filter(Boolean),
      };
      await api.patch(`/accounts/${selectedAccountId}/context`, payload);
      await api.patch(`/accounts/${selectedAccountId}/scheduling`, {
        timezone: formData.timezone || 'UTC',
        schedulingMode: selectedAccount?.settings?.schedulingMode || 'auto',
        preferredSlots: selectedAccount?.settings?.preferredSlots || ['09:00', '18:00'],
      });
      setLastSaved(new Date().toLocaleTimeString());
      toast.success('Agent Studio settings saved');
      fetchAccounts();
    } catch {
      toast.error('Failed to update agent settings');
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    if (!selectedAccountId) return;
    if (!window.confirm('Disconnect this account? Pending posts will be cancelled.')) return;
    try {
      setLoading(true);
      await api.delete(`/accounts/${selectedAccountId}`);
      toast.success('Account disconnected');
      setSelectedAccountId(null);
      await fetchAccounts();
    } catch {
      toast.error('Failed to disconnect account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-8 p-6 lg:p-10">
      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-grey-neutral pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-block rounded bg-brand px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ink">
            Agent Studio
          </span>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-ink sm:text-5xl">
            AGENT STUDIO.
          </h1>
          <p className="mt-1 text-sm font-medium text-grey-data">
            Configure your account, personality and content strategy.
          </p>
        </div>

        {selectedAccountId && (
          <div className="flex items-center gap-3">
            {lastSaved && (
              <span className="font-mono text-xs text-grey-glitch">
                Saved {lastSaved}
              </span>
            )}
            <button
              onClick={handleSave}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-md border border-ink bg-brand px-5 py-2.5 text-sm font-bold text-ink hover:bg-ink hover:text-white"
            >
              {loading ? <RefreshCw size={15} className="animate-spin" /> : <Save size={15} />}
              Save Changes
            </button>
          </div>
        )}
      </header>

      {!selectedAccountId ? (
        <div className="max-w-xl rounded-lg border border-ink bg-surface p-8">
          <span className="inline-block rounded bg-brand px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ink">
            Connect Account
          </span>
          <h2 className="mt-3 text-2xl font-black text-ink">Link an X / Twitter Account</h2>
          <p className="mt-1 text-sm text-grey-data">
            Connect your account to enable scheduling, AI generation, and official X publishing.
          </p>
          <form onSubmit={handleAddAccount} className="mt-6 space-y-4">
            <div className="flex items-center gap-3">
              <button type="submit" disabled={connecting} className="primary-button">
                {connecting
                  ? `Status: ${connectionState?.status || 'INITIALIZING'}...`
                  : 'Authorize with X'}
              </button>

            </div>
            {connectionState?.error && (
              <p className="text-xs font-bold text-orange">{connectionState.error}</p>
            )}
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Connected Account + Infrastructure + Danger Zone */}
          <div className="space-y-6 lg:col-span-4">
            {/* Green Connected Account Card */}
            <div className="rounded-lg border border-ink bg-green p-6 text-ink">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-md border border-ink bg-surface font-black text-lg">
                    {(selectedAccount?.username || 'X')[0].toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-lg font-black">@{selectedAccount?.username}</h2>
                    <p className="text-xs font-semibold text-ink/80">
                      {selectedAccount?.context?.niche || 'General'}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded border border-ink bg-surface px-2.5 py-0.5 text-[11px] font-bold">
                  <span className="h-2 w-2 rounded-full bg-green" />
                  {selectedAccount?.needsReconnect ? 'Reconnect' : selectedAccount?.isActive !== false ? 'Connected' : 'Paused'}
                </span>
              </div>

              <div className="mt-5 space-y-1.5 border-t border-ink/20 pt-4 text-xs font-semibold">
                <p className="flex items-center gap-2">
                  <CheckCircle2 size={14} /> Account verified
                </p>
                <p className="flex items-center gap-2">
                  <CheckCircle2 size={14} /> Session securely persisted
                </p>
              </div>
            </div>

            {/* Danger Zone */}
            <div className="rounded-lg border border-orange bg-orange/15 p-6">
              <div className="flex items-center gap-2 text-ink">
                <AlertTriangle size={16} className="text-orange" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider">Danger Zone</h3>
              </div>
              <p className="mt-2 text-xs text-grey-data">
                {health ? 'MongoDB: ' + (health.mongodb ? 'connected' : 'offline') + ' / Redis: ' + (health.redis ? 'connected' : 'offline') + ' / ' + health.mode : 'Health unavailable'}
                <br />Disconnecting cancels pending posts.
              </p>
              <button
                type="button"
                onClick={handleDisconnect}
                disabled={loading}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md border border-ink bg-surface px-4 py-2 text-xs font-bold text-ink hover:bg-orange"
              >
                <Trash2 size={14} /> Disconnect Account
              </button>
            </div>
          </div>

          {/* Right Column: Personality + Geography & Scheduling */}
          <div className="space-y-6 lg:col-span-8">
            <div className="rounded-lg border border-ink bg-surface p-6">
              <div className="mb-5 flex items-center gap-2 border-b border-grey-neutral pb-3">
                <Sliders size={16} />
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-ink">
                  Agent Personality
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-grey-data">
                    Agent Mission / Niche
                  </label>
                  <input
                    type="text"
                    value={formData.niche}
                    onChange={(e) => setFormData({ ...formData, niche: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-grey-data">
                    Behavioural Tone
                  </label>
                  <select
                    value={formData.tone}
                    onChange={(e) => setFormData({ ...formData, tone: e.target.value })}
                    className="input-field"
                  >
                    <option value="Professional">Professional</option>
                    <option value="Casual">Casual</option>
                    <option value="Bold">Bold</option>
                    <option value="Educational">Educational</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-grey-data">
                    Content Style
                  </label>
                  <input
                    type="text"
                    value={formData.style}
                    onChange={(e) => setFormData({ ...formData, style: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-grey-data">
                    Interests (comma separated)
                  </label>
                  <input
                    type="text"
                    value={formData.interests}
                    onChange={(e) => setFormData({ ...formData, interests: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-grey-data">
                    Strategic Keywords
                  </label>
                  <textarea
                    rows={2}
                    value={formData.keywords}
                    onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                    placeholder="AI, automation, cloud..."
                    className="input-field"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-ink bg-surface p-6">
              <div className="mb-5 flex items-center gap-2 border-b border-grey-neutral pb-3">
                <Globe size={16} />
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-ink">
                  Geography & Scheduling
                </h3>
              </div>

              <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-grey-data">
                    Target Geography
                  </label>
                  <input
                    type="text"
                    value={formData.geography}
                    onChange={(e) => setFormData({ ...formData, geography: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-grey-data">
                    Timezone
                  </label>
                  <select
                    value={formData.timezone}
                    onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                    className="input-field"
                  >
                    {worldTimezones.map((tz) => (
                      <option key={tz.value || tz} value={tz.value || tz}>
                        {tz.label || tz}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <SchedulerConfig account={selectedAccount} onUpdate={fetchAccounts} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
