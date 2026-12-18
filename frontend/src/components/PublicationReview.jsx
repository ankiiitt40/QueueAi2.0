import { useState } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function PublicationReview({ post, refresh }) {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const parts = [post.content].flat();
  const media = post.mediaName || post.imagePath?.split(/[\\/]/).pop() || post.imagePrompt;
  const uncertain = post.status === 'unknown_outcome';
  async function verify(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const externalIds = event.currentTarget.elements.ids.value.trim().split(/[,\s]+/);
      await api.post('/posts/' + post._id + '/reconcile', { externalIds });
      setOpen(false);
      refresh();
    } catch { toast.error('Could not verify every post. Do not resubmit.'); }
    finally { setBusy(false); }
  }
  return <>
    <button className="secondary-button" onClick={event => { event.stopPropagation(); setOpen(true); }}>{uncertain ? 'Verify IDs' : 'Review on X'}</button>
    {open && createPortal(<div className="fixed inset-0 z-[200] grid place-items-center bg-black/50 p-4">
      <section role="dialog" onClick={event => event.stopPropagation()} aria-label="Publication review" className="max-h-[85vh] w-full max-w-xl space-y-4 overflow-auto rounded-lg border border-ink bg-canvas p-6 text-ink">
        <h2 className="font-bold">{uncertain ? 'Check existing publication, do not post again' : 'Manual publication'}</h2>
        {parts.map((text,i) => <div className="rounded border border-ink p-3" key={i}>
          <p className="whitespace-pre-wrap">{i+1}/{parts.length} - {text}</p>
          {!uncertain && <button onClick={async () => {
            try { await navigator.clipboard.writeText(text); toast.success('Copied'); }
            catch { toast.error('Select and copy the text manually'); }
          }}>Copy part {i+1}</button>}
        </div>)}
        {post.evidence && <p>Check this claim before publishing: {post.evidence.claim}</p>}
        {post.evidence?.sources?.map(source => <a className="block underline" key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}</a>)}
        {uncertain ? <form onSubmit={verify}>
          <input className="input-field" required name="ids" placeholder="X post IDs in thread order, comma separated" />
          <button disabled={busy} className="primary-button">Verify with X</button>
        </form> : <>
          {parts.length > 1 && <p>Only part 1 opens in X. Add each remaining part in order to the same thread before sending.</p>}
          {media && <label className="block"><input type="checkbox" checked={ready} onChange={e => setReady(e.target.checked)} /> I have the required file: {media}. It is not uploaded. I will attach it in X before sending.</label>}
          {(!media || ready) && <a className="primary-button" target="_blank" rel="noreferrer" href={'https://twitter.com/intent/tweet?text=' + encodeURIComponent(parts[0])}>Open X composer</a>}
        </>}
        <button className="secondary-button" onClick={() => { setOpen(false); setReady(false); }}>Close</button>
      </section>
    </div>, document.body)}
  </>;
}
