import { memo } from 'react';
import { Zap, Monitor, Bell } from 'lucide-react';
import FleetSwitcher from './FleetSwitcher';

const DashboardHeader = memo(({ 
  user,
  accounts,
  selectedAccountId,
  setSelectedAccountId,
  setIsAddAccountModalOpen,
  accountsLoading,
  isDark,
  setIsDark
}) => {
  return (
    <header className={`min-h-20 py-4 flex flex-col md:flex-row items-center justify-between px-4 sm:px-10 border-b transition-all duration-500 sticky top-0 backdrop-blur-md z-[100] gap-4 w-full overflow-hidden ${isDark ? 'bg-[#0f0f0f]/80 border-white/5' : 'bg-[#f9f8f6]/80 border-black/5'}`}>
      <div className="flex items-center gap-4 sm:gap-8 w-full md:w-auto overflow-hidden">
        <div className={`text-[10px] font-black uppercase tracking-[0.3em] border-r pr-4 sm:pr-8 mr-2 hidden lg:block shrink-0 ${isDark ? 'text-white/20 border-white/10' : 'text-[#2c1810]/30 border-black/10'}`}>Neural Fleet</div>
        
        <FleetSwitcher 
          accounts={accounts}
          selectedAccountId={selectedAccountId}
          setSelectedAccountId={setSelectedAccountId}
          setIsAddAccountModalOpen={setIsAddAccountModalOpen}
          loading={accountsLoading}
          isDark={isDark}
        />
      </div>

      <div className="flex items-center justify-between w-full md:w-auto gap-6">
        {/* STEALTH TOGGLE */}
        <button 
          onClick={() => setIsDark(!isDark)}
          className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all active:scale-90 ${isDark ? 'bg-white/5 border-white/10 text-accent-orange' : 'bg-white border-black/5 text-[#6b5d56]'}`}
        >
          {isDark ? <Zap size={18} className="fill-accent-orange" /> : <Monitor size={18} />}
        </button>

        <div className="flex flex-col items-end hidden sm:flex min-w-0">
          <span className={`text-[10px] font-black uppercase tracking-widest truncate max-w-[120px] ${isDark ? 'text-white' : 'text-[#2c1810]'}`}>{user?.name || 'Commander'}</span>
          <span className={`text-[8px] font-bold uppercase tracking-widest ${isDark ? 'text-white/30' : 'text-[#6b5d56]/50'}`}>Neural Rank: Elite</span>
        </div>
        
        <button className={`relative group w-10 h-10 rounded-full border flex items-center justify-center shadow-sm hover:shadow-md transition-all active:scale-90 ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-black/5'}`}>
          <Bell size={18} className={isDark ? 'text-white/40 group-hover:text-white' : 'text-[#6b5d56] group-hover:text-[#2c1810]'} />
          <div className="absolute top-2.5 right-2.5 w-1.5 h-1.5 bg-accent-orange rounded-full border-2 border-white" />
        </button>
      </div>
    </header>
  );
});

export default DashboardHeader;
