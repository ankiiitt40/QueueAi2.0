import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Send,
  Loader2,
  Plus,
  Trash2,
  GripVertical,
  Calendar,
  Lightbulb,
} from 'lucide-react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import useAccountStore from '../store/useAccountStore';
import api from '../services/api';
import toast from 'react-hot-toast';

function SortableThreadCard({ id, index, value, onChange, onRemove, canRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  const count = value.length;
  const over = count > 280;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-lg border border-ink bg-surface p-4"
    >
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="cursor-grab rounded p-1 text-grey-glitch hover:bg-grey-sync hover:text-ink"
            aria-label="Reorder post"
          >
            <GripVertical size={15} />
          </button>
          <span className="font-mono text-xs font-bold text-ink">
            POST {String(index + 1).padStart(2, '0')}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`font-mono text-xs font-semibold ${
              over ? 'text-orange' : count > 240 ? 'text-brand' : 'text-grey-glitch'
            }`}
          >
            {count}/280
          </span>
          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="rounded p-1 text-grey-glitch hover:bg-orange/15 hover:text-orange"
              aria-label="Remove post"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>
      <textarea
        rows={3}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={index === 0 ? 'Write your hook or main post...' : 'Continue your thread...'}
        className="w-full resize-none border-0 bg-transparent text-sm text-ink placeholder:text-grey-signal focus:outline-none"
      />
    </div>
  );
}

export default function GenerateContent() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { accounts, selectedAccountId, setSelectedAccountId, fetchAccounts } = useAccountStore();

  const [mode, setMode] = useState('campaign'); // 'campaign' | 'manual'
  const [campPostsPerDay, setCampPostsPerDay] = useState(4);
  const [windowStart, setWindowStart] = useState(0);
  const [windowEnd, setWindowEnd] = useState(24);
  const [gap, setGap] = useState(15);
  const [campNiche, setCampNiche] = useState('');
  const [campStartDate, setCampStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [campEndDate, setCampEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [weekdaysOnly, setWeekdaysOnly] = useState(false);
  const plannedCount = React.useMemo(() => {
    const end = Date.parse(campEndDate);
    let count = 0;
    const start = Date.parse(campStartDate);
    if (end - start > 365 * 86400000) return 0;
    for (let day = start; day <= end; day += 86400000) {
      if (!weekdaysOnly || ![0,6].includes(new Date(day).getUTCDay())) count += (Number(campPostsPerDay) || 0);
    }
    return Math.min(28, count);
  }, [campStartDate, campEndDate, campPostsPerDay, weekdaysOnly]);
  const [results, setResults] = useState({});
  const campResult = results[selectedAccountId];
  const setCampResult = value => setResults(prev => ({ ...prev, [selectedAccountId]: value }));
  const [campLoading, setCampLoading] = useState(false);
  const [campKey, setCampKey] = useState(() => `camp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);

  const storageKey = 'campaign:' + selectedAccountId;
  const [tracking, setTracking] = useState({});
  const active = tracking[storageKey] ?? sessionStorage.getItem(storageKey);
  const setActive = value => setTracking(prev => ({ ...prev, [storageKey]: value || '' }));
  useEffect(() => {
    if (!active || sessionStorage.getItem(storageKey) !== active) return;
    let stopped = false, timer, failures = 0, polls = 0;
    const poll = async () => {
      try {
        const { data } = await api.get('/campaigns/' + active, { timeout: 10000 });
        if (stopped) return;
        const c = data.campaign;
        setResults(prev => ({ ...prev, [selectedAccountId]: { ...c, campaignId: active, posts: data.posts, scheduledCount: c.queuedCount } }));
        failures = 0;
        if (!['GENERATING','RESERVING'].includes(c.status)) {
          sessionStorage.removeItem(storageKey);
          setTracking(prev => ({ ...prev, [storageKey]: '' }));
          setCampLoading(false);
          setCampKey(crypto.randomUUID());
          queryClient.invalidateQueries();
          if (c.status === 'FAILED') toast.error(c.lastError || 'Generation failed');
          else toast.success('Campaign scheduled');
          return;
        }
      } catch {
        if (stopped) return;
        failures++;
      }
      if (failures >= 4 || ++polls > 300) {
        sessionStorage.removeItem(storageKey);
        setTracking(prev => ({ ...prev, [storageKey]: '' }));
        setCampLoading(false);
        toast.error('Progress unavailable. Refresh to resume tracking.');
        return;
      }
      timer = setTimeout(poll, Math.min(12000, 1500 * 2 ** failures));
    };
    poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, [active, storageKey, queryClient, selectedAccountId]);

  const [topic, setTopic] = useState('');
  const [tone, setTone] = useState('Professional');
  const [contentType, setContentType] = useState('single');
  const [posts, setPosts] = useState([{ id: 'p-1', text: '' }]);
  const [draftId, setDraftId] = useState(() => crypto.randomUUID());
  const [mediaName, setMediaName] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');

  const [isSuggesting, setIsSuggesting] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor));
  const selectedAccount = accounts.find((a) => a._id === selectedAccountId);

  useEffect(() => {
    if (accounts.length === 0) fetchAccounts();
  }, [accounts.length, fetchAccounts]);

  const handleGetSuggestions = async () => {
    if (!topic.trim() || !selectedAccountId) {
      toast.error('Topic and Account are required');
      return;
    }
    setIsSuggesting(true);
    try {
      const res = await api.post('/jobs/generate-draft', {
        topic,
        accountId: selectedAccountId,
        tone,
        type: contentType,
      });
      const generatedPosts = res.data?.posts || [];
      if (generatedPosts.length > 0) {
        setPosts(generatedPosts.map((text, idx) => ({ id: `p-${Date.now()}-${idx}`, text })));
        toast.success(`Generated ${generatedPosts.length} post(s) with ${res.data?.model || 'AI'}`);
      } else {
        toast.error('AI returned empty draft');
      }
    } catch {
      toast.error('AI generation failed');
    } finally {
      setIsSuggesting(false);
    }
  };

  const mutation = useMutation({
    mutationFn: (payload) => {
      const endpoint = contentType === 'thread' ? '/jobs/generate-thread' : '/jobs/generate-tweet';
      return api.post(endpoint, payload);
    },
    onSuccess: ({ data }) => {
      toast.success('Queue: ' + data.queueState);
      queryClient.invalidateQueries({ queryKey: ['postStats'] });
      queryClient.invalidateQueries({ queryKey: ['recentPosts'] });
      navigate('/');
    },
    onError: () => toast.error('Scheduling failed'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedAccountId) {
      toast.error('Please select an account');
      return;
    }
    const contentPayload =
      contentType === 'thread'
        ? posts.map((p) => p.text).filter(Boolean)
        : posts[0]?.text || topic;

    if (![contentPayload].flat().length || [contentPayload].flat().some(t => !t.trim() || [...t].length > 280)) {
      return toast.error('Each post needs 1-280 characters.');
    }
    mutation.mutate({
      accountId: selectedAccountId,
      topic: topic || (Array.isArray(contentPayload) ? contentPayload[0] : contentPayload),
      tone,
      content: contentPayload,
      idempotencyKey: draftId, mediaName: mediaName || undefined,
      scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
    });
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setPosts((items) => {
        const oldIdx = items.findIndex((i) => i.id === active.id);
        const newIdx = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIdx, newIdx);
      });
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-10">
      <div className="flex flex-col gap-3 border-b border-grey-neutral pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          {mode === 'manual' && selectedAccountId && <div className="mb-3 flex gap-2">
            <button type="button" className="secondary-button" onClick={() => {
              sessionStorage.setItem('draft:' + selectedAccountId, JSON.stringify({ posts, contentType, topic, draftId, mediaName, scheduledAt }));
              toast.success('Draft saved in this tab');
            }}>Save draft</button>
            <button type="button" className="secondary-button" onClick={() => {
              const draft = JSON.parse(sessionStorage.getItem('draft:' + selectedAccountId) || 'null');
              if (!draft) return toast.error('No saved draft');
              setDraftId(draft.draftId || crypto.randomUUID());
              setMediaName(draft.mediaName || ''); setScheduledAt(draft.scheduledAt || '');
              setContentType(draft.contentType); setPosts(draft.posts); setTopic(draft.topic);
            }}>Restore draft</button>
          </div>}
          <span className="inline-block rounded bg-brand px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ink">
            AI Composer
          </span>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-ink">
            Write. Refine. Schedule.
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('campaign')}
            className={`rounded-md border px-3.5 py-2 text-xs font-bold ${
              mode === 'campaign'
                ? 'border-ink bg-brand text-ink'
                : 'border-grey-neutral bg-surface text-ink'
            }`}
          >
            AI Campaign
          </button>
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`rounded-md border px-3.5 py-2 text-xs font-bold ${
              mode === 'manual'
                ? 'border-ink bg-ink text-white'
                : 'border-grey-neutral bg-surface text-ink'
            }`}
          >
            Manual Composer
          </button>
        </div>
      </div>

      {mode === 'campaign' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-lg border border-ink bg-surface p-6 space-y-5 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-grey-neutral pb-3">
              <h2 className="text-lg font-black text-ink">AI Campaign Builder</h2>
              <span className="rounded bg-yellow px-2.5 py-1 font-mono text-xs font-bold text-ink">
                {plannedCount} Planned Posts
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-grey-data">Account</label>
                <select
                  value={selectedAccountId || ''}
                  onChange={(e) => setSelectedAccountId(e.target.value)}
                  className="input-field"
                >
                  <option value="">Select account</option>
                  {accounts.map((acc) => (
                    <option key={acc._id} value={acc._id}>@{acc.username}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-grey-data">Tone</label>
                <select value={tone} onChange={(e) => setTone(e.target.value)} className="input-field">
                  <option value="Professional">Professional</option>
                  <option value="Analytical">Analytical</option>
                  <option value="Casual">Casual</option>
                  <option value="Bold">Bold</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-grey-data">Posts Per Day</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={campPostsPerDay}
                  onChange={(e) => setCampPostsPerDay(e.target.value === '' ? '' : Math.max(1, Number(e.target.value)))}
                  onBlur={() => { if (!campPostsPerDay) setCampPostsPerDay(1); }}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-grey-data">Topic / Focus</label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder={selectedAccount?.context?.niche || 'e.g. Cricket, AI...'}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-grey-data">Start Date</label>
                <input type="date" value={campStartDate} onChange={(e) => setCampStartDate(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-grey-data">End Date</label>
                <input type="date" value={campEndDate} onChange={(e) => setCampEndDate(e.target.value)} className="input-field" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-bold">
              <label>Niche<input className="input-field" value={campNiche} placeholder={selectedAccount?.context?.niche || 'Technology'} onChange={e => setCampNiche(e.target.value)} /></label>
              <label>Minimum gap (minutes)<input type="number" min="1" max="1440" className="input-field" value={gap} onChange={e => setGap(Number(e.target.value))} /></label>
              <label>From hour ({selectedAccount?.settings?.timezone || 'UTC'})<input type="number" min="0" max="23" className="input-field" value={windowStart} onChange={e => setWindowStart(Number(e.target.value))} /></label>
              <label>Until hour (exclusive)<input type="number" min="1" max="24" className="input-field" value={windowEnd} onChange={e => setWindowEnd(Number(e.target.value))} /></label>
              <label><input type="checkbox" checked={weekdaysOnly} onChange={e => setWeekdaysOnly(e.target.checked)} /> Weekdays only</label>
              <span>Evergreen content</span>
            </div>
            <button
              type="button"
              disabled={Boolean(active) || campLoading || !plannedCount || windowEnd <= windowStart}
              onClick={async () => {
                if (!selectedAccountId) return toast.error('Select an account first');
                setCampLoading(true);
                setCampResult(null);
                try {
                  const res = await api.post('/campaigns/generate-and-schedule', {
                    accountId: selectedAccountId,
                    niche: campNiche.trim() || selectedAccount?.context?.niche || 'Technology',
                    startHour: windowStart, endHour: windowEnd, interval: gap,
                    exclude: weekdaysOnly ? [6,7] : [],
                    tone,
                    postsPerDay: Number(campPostsPerDay) || 1,
                    startDate: campStartDate,
                    endDate: campEndDate,
                    topic,
                    idempotencyKey: campKey,
                  });
                  setCampResult(res.data);
                  const cid = res.data?.campaignId;
                  if (!cid) throw Error('Missing campaign ID');
                  sessionStorage.setItem(storageKey, cid);
                  setActive(cid);
                  setCampLoading(false);
                } catch (err) {
                  setCampLoading(false);
                  if (err.response?.status === 409) setCampKey(crypto.randomUUID());
                  toast.error(err.response?.data?.message || 'Campaign failed');
                }
              }}
              className="primary-button w-full py-3"
            >
              {campLoading || active ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              Generate & Schedule {plannedCount} Posts
            </button>
          </div>

          <div className="rounded-lg border border-ink bg-surface p-6 lg:col-span-5">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-ink">Campaign Progress</h3>
            {!campResult ? (
              <p className="mt-4 text-xs text-grey-glitch">
                Configure your campaign and click Generate & Schedule to create, validate, and queue all posts automatically.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="flex justify-between rounded bg-yellow p-3 text-xs font-bold">
                  <span>Generated / Requested</span>
                  <span>{campResult.generatedCount} / {campResult.requestedCount}</span>
                </div>
                <div className="flex justify-between rounded bg-green p-3 text-xs font-bold">
                  <span>Scheduled in BullMQ</span>
                  <span>{campResult.scheduledCount} / {campResult.requestedCount}</span>
                </div>
                {campResult.status === 'FAILED' && !active && <button className="secondary-button" type="button" onClick={async () => {
                  try {
                    const { data } = await api.post('/campaigns/' + campResult.campaignId + '/resume');
                    sessionStorage.setItem(storageKey, data.campaignId);
                    setActive(data.campaignId);
                  } catch { toast.error('Could not resume campaign'); }
                }}>Resume missing posts</button>}
                <p className="text-xs">Saved: {campResult.savedCount ?? 0} / Failed: {campResult.failedCount ?? 0}</p>
                <div className="max-h-60 space-y-2 overflow-y-auto pt-2">
                  {(campResult.posts || []).map((p, idx) => (
                    <div key={p._id || idx} className="rounded border border-grey-neutral bg-canvas p-2.5 text-xs">
                      <p className="font-semibold text-ink">{p.content}</p>
                      <p>{p.strategy === 'grounded' ? 'Source review required' : 'Evergreen'}</p>
                      {p.evidence?.sources?.map(source => <a key={source.url} className="block underline" target="_blank" rel="noreferrer" href={source.url}>{source.title}</a>)}
                      <p className="mt-1 font-mono text-[10px] text-grey-glitch">
                        {new Date(p.scheduledAt).toLocaleString(undefined, { timeZone: selectedAccount?.settings?.timezone, timeZoneName: 'short' })}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
      <>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: AI Panel + Distraction-Free Editor */}
        <div className="space-y-6 lg:col-span-7">
          {/* Pink AI Generation Panel */}
          <div className="rounded-lg border border-ink bg-cloud-pink p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-ink" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-ink">
                  AI Content Assistant
                </span>
              </div>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="rounded border border-ink bg-surface px-2.5 py-1 text-xs font-bold text-ink"
              >
                <option value="Professional">Professional</option>
                <option value="Casual">Casual</option>
                <option value="Bold">Bold</option>
                <option value="Educational">Educational</option>
              </select>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Enter a topic or instruction for AI..."
                className="input-field flex-1 border-ink"
              />
              <button
                type="button"
                onClick={handleGetSuggestions}
                disabled={isSuggesting}
                className="primary-button shrink-0"
              >
                {isSuggesting ? <Loader2 size={15} className="animate-spin" /> : <Lightbulb size={15} />}
                Generate
              </button>
            </div>

          </div>

          {/* Drag-and-Drop Thread / Post Editor */}
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={posts.map((p) => p.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-3">
                {posts.map((post, idx) => (
                  <SortableThreadCard
                    key={post.id}
                    id={post.id}
                    index={idx}
                    value={post.text}
                    canRemove={posts.length > 1}
                    onChange={(val) =>
                      setPosts((prev) =>
                        prev.map((item) => (item.id === post.id ? { ...item, text: val } : item))
                      )
                    }
                    onRemove={() =>
                      setPosts((prev) => prev.filter((item) => item.id !== post.id))
                    }
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          {contentType === 'thread' && (
            <button
              type="button"
              onClick={() =>
                setPosts((prev) => [...prev, { id: `p-${Date.now()}`, text: '' }])
              }
              className="secondary-button w-full"
            >
              <Plus size={15} /> Add Post to Thread
            </button>
          )}
        </div>

        {/* Right: Live X Preview + Yellow Scheduling Controls */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-lg border border-ink bg-surface p-5">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-grey-glitch">
              LIVE PREVIEW
            </span>
            <div className="mt-4 space-y-4">
              {posts.map((p, i) => (
                <div key={p.id} className="rounded-md border border-grey-neutral bg-canvas p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <div className="h-7 w-7 rounded-full bg-ink" />
                    <div>
                      <p className="text-xs font-bold text-ink">
                        {selectedAccount ? `@${selectedAccount.username}` : '@account'}
                      </p>
                      <p className="font-mono text-[10px] text-grey-glitch">
                        Post {i + 1}
                      </p>
                    </div>
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-ink">
                    {p.text || 'Your post preview will appear here...'}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-ink bg-yellow p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Calendar size={16} className="text-ink" />
              <span className="text-xs font-extrabold uppercase tracking-wider text-ink">
                Scheduling & Account
              </span>
            </div>

            <select
              value={selectedAccountId || ''}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="input-field border-ink"
            >
              <option value="">Select target account</option>
              {accounts.map((acc) => (
                <option key={acc._id} value={acc._id}>
                  @{acc.username}
                </option>
              ))}
            </select>

            <label className="block text-xs">Required media (manual only; file stays on your device)
              <input type="file" accept="image/*,video/*" className="input-field" onChange={e => setMediaName(e.target.files?.[0]?.name || '')} />
              {mediaName && <span>Attach in X: {mediaName}</span>}
            </label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="input-field border-ink"
            />

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase text-ink/70">
                  Posts / Day
                </label>
                <select
                  defaultValue={4}
                  onChange={async (e) => {
                    if (!selectedAccountId) return;
                    try {
                      await api.patch(`/accounts/${selectedAccountId}/scheduling`, {
                        postsPerDay: Number(e.target.value),
                        timezone: selectedAccount?.settings?.timezone || 'UTC',
                        schedulingMode: selectedAccount?.settings?.schedulingMode || 'auto',
                        preferredSlots: selectedAccount?.settings?.preferredSlots || ['09:00', '18:00'],
                      });
                      toast.success(`Updated to ${e.target.value} posts/day`);
                    } catch {
                      toast.error('Failed to update frequency');
                    }
                  }}
                  className="input-field border-ink py-2 text-xs"
                >
                  {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                    <option key={n} value={n}>{n} posts / day</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase text-ink/70">
                  Mode
                </label>
                <div className="rounded-md border border-ink bg-surface px-3 py-2 text-xs font-bold text-ink">
                  {scheduledAt ? 'Scheduled' : 'Auto-Queue'}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={mutation.isPending}
              className="primary-button w-full"
            >
              {mutation.isPending ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Send size={15} />
              )}
              {scheduledAt ? 'Schedule Post' : 'Queue Immediately'}
            </button>
          </div>
        </div>
      </form>
      </>
      )}
    </div>
  );
}
