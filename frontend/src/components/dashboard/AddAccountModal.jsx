export default function AddAccountModal({ isAddAccountModalOpen, setIsAddAccountModalOpen, api, toast }) {
  if (!isAddAccountModalOpen) return null;
  async function connect() {
    try { window.location.assign((await api.get('/accounts/auth/url')).data.url); }
    catch { toast.error('Could not start X authorization'); }
  }
  return <div role="dialog" aria-label="Connect X" className="fixed inset-0 z-50 grid place-items-center bg-black/40">
    <div className="space-x-4 rounded-lg border border-ink bg-canvas p-8">
      <button className="primary-button" onClick={connect}>Authorize with X</button>
      <button className="secondary-button" onClick={() => setIsAddAccountModalOpen(false)}>Cancel</button>
    </div>
  </div>;
}
