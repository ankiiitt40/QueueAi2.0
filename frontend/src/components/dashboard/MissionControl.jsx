import { memo } from 'react';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

const MissionControl = memo(({ 
  user,
  selectedAccount,
  selectedAccountId,
  neuralHealth,
  isDark,
  setMissionNiche,
  setMissionFreqType,
  setMissionFreqValue,
  setMissionVisualEnabled,
  setMissionImageFreq,
  setIsMissionModalOpen,
  handleGenerateNow
}) => {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 0 && hour < 4) return 'Hiii !';
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 sm:gap-8">
      <div className="w-full">
        <motion.h2 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`serif font-medium ${isDark ? 'text-white' : 'text-[#2c1810]'}`} 
          style={{ fontSize: 'clamp(24px, 5vw, 42px)', lineHeight: '1.1' }}
        >
          {getGreeting()}, {selectedAccount ? `@${selectedAccount.username}` : (user?.name?.split(' ')[0] || 'Commander')}
        </motion.h2>

        <div className="flex flex-col md:flex-row items-start md:items-center gap-2 md:gap-4 mt-2 sm:mt-2 w-full">
          <p className={`${isDark ? 'text-white/40' : 'text-[#6b5d56]/70'} font-medium text-[12px] uppercase tracking-widest`}>Fleet capacity: 100%</p>
          <div className={`hidden md:block h-3 w-[1px] ${isDark ? 'bg-white/10' : 'bg-black/10'}`} />
          <div className="flex items-center gap-2">
            <span className={`text-[10px] font-black uppercase tracking-[0.15em] ${isDark ? 'text-white/20' : 'text-secondary/30'}`}>Neural Health</span>
            <div className={`w-24 sm:w-32 h-1 rounded-full overflow-hidden relative ${isDark ? 'bg-white/5' : 'bg-black/5'}`}>
              <div className={`h-full relative z-10 ${70 < neuralHealth ? 'bg-emerald-500' : 'bg-accent-orange'}`} />
              <motion.div 
                animate={{ opacity: [0, 1, 0], x: ['0%', '100%'] }} 
                transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                className="absolute inset-0 bg-white/20 z-20" 
              />
            </div>
            <span className={`text-[10px] font-black ${isDark ? 'text-white/60' : 'text-[#2c1810]'}`}>{neuralHealth}%</span>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 mt-8">
          <button 
            onClick={() => {
              setMissionNiche(selectedAccount?.context?.niche || '');
              setMissionFreqType(selectedAccount?.settings?.frequencyType || 'daily');
              setMissionFreqValue(selectedAccount?.settings?.postsPerDay || 4);
              setMissionVisualEnabled(selectedAccount?.settings?.visualEnabled ?? true);
              setMissionImageFreq(selectedAccount?.settings?.imageFrequency || 2);
              setIsMissionModalOpen(true);
            }}
            className="bg-[#2c1810] text-white rounded-full px-8 sm:px-12 py-3.5 sm:py-4 text-[10px] sm:text-[11px] font-black uppercase tracking-[0.2em] shadow-2xl shadow-black/20 hover:scale-[1.02] active:scale-95 transition-all w-full sm:w-auto border border-white/10"
          >
            Update Mission
          </button>
          <button 
            onClick={() => handleGenerateNow(selectedAccountId)}
            className={`bg-white/40 dark:bg-white/5 backdrop-blur-md border border-black/5 dark:border-white/5 rounded-full px-8 sm:px-12 py-3.5 sm:py-4 text-[10px] sm:text-[11px] font-black uppercase tracking-[0.2em] shadow-sm hover:shadow-xl hover:bg-black/5 active:scale-95 transition-all flex items-center justify-center gap-3 w-full sm:w-auto ${isDark ? 'text-white' : 'text-[#2c1810]'}`}
          >
            <Sparkles size={14} className="text-accent-orange" /> Generate Intelligence
          </button>
        </div>
      </div>
    </div>
  );
});

export default MissionControl;
