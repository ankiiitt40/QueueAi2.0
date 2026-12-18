import { useEffect } from 'react';
import { X, ExternalLink, Copy, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function PostDetailsDrawer({ post, account, onClose, onPostNow, onReviewX, onVerify }) {
  useEffect(() => {
    if (!post) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [post, onClose]);

  if (!post) return null;
  const parts = Array.isArray(post.content) ? post.content : [post.content];
  const tweetIds = Array.isArray(post.externalIds) ? post.externalIds : [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40 backdrop-blur-xs" onClick={onClose} role="dialog" aria-modal="true" aria-label="Post Details">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-ink bg-surface p-6 shadow-2xl overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-ink/15 pb-4">
          <div>
            <span className="inline-block rounded bg-yellow px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-ink">{post.status}</span>
            <h2 className="mt-1 text-lg font-black text-ink">Post Details</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded border border-ink p-1.5 hover:bg-black/5" aria-label="Close drawer">
            <X size={16} />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-2 rounded border border-ink/20 bg-paper p-3 font-mono">
            <div><span className="text-grey-glitch">Account:</span> @{account?.username || 'unknown'}</div>
            <div><span className="text-grey-glitch">Scheduled:</span> {post.scheduledAt ? new Date(post.scheduledAt).toLocaleString() : '—'}</div>
            <div><span className="text-grey-glitch">Post ID:</span> {post._id}</div>
            <div><span className="text-grey-glitch">Mode:</span> {post.executionMode || 'official'}</div>
          </div>

          {post.lastError && (
            <div className="rounded border border-red-400 bg-red-50 p-3 text-red-900">
              <div className="flex items-center gap-1.5 font-bold uppercase"><AlertTriangle size={14} /> {post.lastError}</div>
              {post.lastError === 'X_API_CREDITS_REQUIRED' && (
                <p className="mt-1 text-[11px]">X Developer Console has $0.00 credits. Add X API credits or configure your own X App in Settings.</p>
              )}
              {post.lastError === 'REAUTHORIZE_X' && (
                <p className="mt-1 text-[11px]">X authorization expired. Reconnect your account in Settings.</p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <div className="font-bold uppercase tracking-wider text-grey-glitch">Content ({parts.length} {parts.length === 1 ? 'part' : 'parts'})</div>
            {parts.map((text, idx) => (
              <div key={idx} className="rounded border border-ink bg-paper p-3 text-sm leading-relaxed text-ink">
                {parts.length > 1 && <div className="mb-1 font-mono text-[10px] font-bold text-grey-glitch">Part {idx + 1}/{parts.length}</div>}
                {text}
              </div>
            ))}
          </div>

          {tweetIds.length > 0 && (
            <div className="space-y-1">
              <div className="font-bold uppercase tracking-wider text-grey-glitch">Published X Links</div>
              {tweetIds.map((id) => (
                <a key={id} href={`https://x.com/i/web/status/${id}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 font-mono text-xs font-bold text-blue-600 hover:underline">
                  https://x.com/i/web/status/{id} <ExternalLink size={12} />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="mt-auto flex flex-wrap gap-2 border-t border-ink/15 pt-4">
          <button type="button" onClick={() => { navigator.clipboard.writeText(parts.join('\n\n')); toast.success('Copied'); }} className="secondary-button flex items-center gap-1.5 text-xs">
            <Copy size={14} /> Copy
          </button>
          {post.status === 'scheduled' && onPostNow && (
            <button type="button" onClick={() => { onPostNow(post._id); onClose(); }} className="primary-button text-xs">Post Now</button>
          )}
          {post.status === 'manual' && onReviewX && (
            <button type="button" onClick={() => onReviewX(post)} className="primary-button text-xs">Review on X</button>
          )}
          {post.status === 'unknown_outcome' && onVerify && (
            <button type="button" onClick={() => onVerify(post)} className="primary-button text-xs">Verify IDs</button>
          )}
        </div>
      </div>
    </div>
  );
}
