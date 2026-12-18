import { memo } from 'react';
import { Plus } from 'lucide-react';

const FleetSwitcher = memo(({ 
  accounts, 
  selectedAccountId, 
  setSelectedAccountId, 
  setIsAddAccountModalOpen, 
  loading,
  isDark 
}) => {
  return (
    <div className={`flex-1 md:flex-none flex items-center backdrop-blur-xl border p-1 rounded-2xl shadow-inner overflow-x-auto scrollbar-hide snap-x snap-mandatory ${isDark ? 'bg-white/5 border-white/5' : 'bg-white/40 border-black/[0.05]'}`}>
      <div className="flex items-center gap-1 shrink-0 px-0.5">
        {loading ? (
          <div className="px-4 py-2 animate-pulse text-[10px] font-black uppercase text-secondary/30">Loading...</div>
        ) : (
          <>
            {accounts.map(acc => (
              <button
                key={acc._id}
                onClick={() => setSelectedAccountId(acc._id)}
                className={`px-4 py-2 rounded-xl transition-all text-[10px] font-black uppercase tracking-widest whitespace-nowrap snap-center ${selectedAccountId === acc._id ? 'bg-[#2c1810] text-white shadow-lg scale-100' : isDark ? 'text-white/40 hover:bg-white/5 scale-[0.98]' : 'text-[#6b5d56]/60 hover:bg-black/5 scale-[0.98]'}`}
              >
                @{acc.username}
              </button>
            ))}
            <button 
              onClick={() => setIsAddAccountModalOpen(true)} 
              className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all shrink-0 snap-center ${isDark ? 'text-white/20 hover:text-white hover:bg-white/5' : 'text-[#6b5d56]/40 hover:text-[#2c1810] hover:bg-black/5'}`}
            >
              <Plus size={16} />
            </button>
          </>
        )}
      </div>
    </div>
  );
});

export default FleetSwitcher;
