import { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Zap } from 'lucide-react';

const MissionModal = memo(({ 
  isMissionModalOpen, 
  setIsMissionModalOpen, 
  selectedAccount, 
  missionNiche, 
  setMissionNiche, 
  missionFreqType, 
  setMissionFreqType, 
  missionFreqValue, 
  setMissionFreqValue, 
  missionVisualEnabled, 
  setMissionVisualEnabled, 
  missionImageFreq, 
  setMissionImageFreq, 
  handleUpdateMission, 
  isDark 
}) => {
  if (!isMissionModalOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/80 backdrop-blur-2xl z-[150] flex items-end sm:items-center justify-center p-0 sm:p-6 text-left">
      <motion.div 
        initial={{ y: '100%', opacity: 0 }} 
        animate={{ y: 0, opacity: 1 }} 
        exit={{ y: '100%', opacity: 0 }} 
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        className={`rounded-t-[42px] sm:rounded-[54px] max-w-2xl w-full p-8 sm:p-14 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] border-t sm:border overflow-hidden relative ${isDark ? 'bg-[#0f0f0f] border-white/10' : 'bg-[#f9f8f6] border-white/20'}`}
      >
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-accent-orange via-[#2c1810] to-accent-orange opacity-20" />
        
        <div className="flex justify-between items-start mb-10">
          <div>
            <h3 className={`serif text-4xl font-medium mb-2 ${isDark ? 'text-white' : 'text-[#2c1810]'}`}>Synchronize Mission</h3>
            <p className={`text-[11px] font-black uppercase tracking-[0.2em] ${isDark ? 'text-white/30' : 'text-[#6b5d56]/60'}`}>Define Tactical Intelligence for @{selectedAccount?.username}</p>
          </div>
          <button onClick={() => setIsMissionModalOpen(false)} className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${isDark ? 'bg-white/5 hover:bg-white/10 text-white' : 'bg-black/5 hover:bg-black/10 text-[#2c1810]'}`}>
            <X size={20} />
          </button>
        </div>

        <div className="space-y-10">
          {/* NICHE FOCUS */}
          <div className="space-y-3">
            <label className={`text-[10px] font-black uppercase tracking-[0.2em] ${isDark ? 'text-white/20' : 'text-[#2c1810]/40'}`}>Cognitive Focus (Niche)</label>
            <textarea 
              value={missionNiche} 
              onChange={(e) => setMissionNiche(e.target.value)} 
              placeholder="e.g., decentralized finance, neural networks..."
              className={`w-full min-h-[140px] border rounded-[32px] p-8 text-sm outline-none shadow-inner transition-all resize-none ${isDark ? 'bg-white/5 border-white/5 text-white focus:border-accent-orange/30' : 'bg-white border-black/[0.03] text-[#2c1810] focus:border-accent-orange/30'}`} 
            />
          </div>
          
          {/* OPERATIONAL MODE & FREQUENCY */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-6">
              <label className={`text-[10px] font-black uppercase tracking-[0.2em] ${isDark ? 'text-white/20' : 'text-[#2c1810]/40'}`}>Deployment Protocol</label>
              <div className={`flex gap-2 p-1.5 rounded-2xl ${isDark ? 'bg-white/5' : 'bg-black/5'}`}>
                <button 
                  onClick={() => setMissionFreqType('daily')}
                  className={`flex-1 py-3 text-[9px] font-black uppercase tracking-widest rounded-xl transition-all ${missionFreqType === 'daily' ? (isDark ? 'bg-white text-[#2c1810]' : 'bg-white shadow-xl text-[#2c1810]') : 'text-[#6b5d56]/40 hover:text-[#6b5d56]'}`}
                >
                  Steady
                </button>
                <button 
                  onClick={() => setMissionFreqType('hourly')}
                  className={`flex-1 py-3 text-[9px] font-black uppercase tracking-widest rounded-xl transition-all ${missionFreqType === 'hourly' ? 'bg-[#2c1810] shadow-xl text-white' : 'text-[#6b5d56]/40 hover:text-[#6b5d56]'}`}
                >
                  Burst
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className={`text-[10px] font-bold ${isDark ? 'text-white/40' : 'text-[#6b5d56]'}`}>{missionFreqType === 'daily' ? 'Posts/Day' : 'Posts/Hour'}</span>
                  <span className={`text-[10px] font-black px-3 py-1 rounded-full ${missionFreqType === 'daily' ? 'bg-[#c5e132]/20 text-[#4a5a0d]' : 'bg-[#f49b6d]/20 text-[#8d4c2b]'}`}>
                    {missionFreqValue} Slots
                  </span>
                </div>
                <input 
                  type="range" min="1" max="24" value={missionFreqValue}
                  onChange={(e) => setMissionFreqValue(parseInt(e.target.value))}
                  className={`w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-[#2c1810] ${isDark ? 'bg-white/10' : 'bg-black/5'}`}
                />
              </div>
            </div>

            {/* VISUAL PROTOCOL */}
            <div className={`space-y-6 p-8 rounded-[42px] border shadow-sm ${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-black/[0.02]'}`}>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                   <Zap size={12} className="text-accent-orange" />
                   <label className={`text-[10px] font-black uppercase tracking-[0.2em] ${isDark ? 'text-white/20' : 'text-[#2c1810]/40'}`}>Visuals</label>
                </div>
                <button 
                  onClick={() => setMissionVisualEnabled(!missionVisualEnabled)}
                  className={`w-10 h-5 rounded-full transition-all relative ${missionVisualEnabled ? 'bg-accent-orange' : 'bg-black/10'}`}
                >
                  <motion.div animate={{ x: missionVisualEnabled ? 22 : 2 }} className="absolute top-1 left-0 w-3 h-3 bg-white rounded-full shadow-sm" />
                </button>
              </div>
              
              <div className="space-y-4">
                <input 
                  type="range" min="0" max={missionFreqValue} disabled={!missionVisualEnabled}
                  value={missionImageFreq}
                  onChange={(e) => setMissionImageFreq(parseInt(e.target.value))}
                  className={`w-full h-1 rounded-lg appearance-none cursor-pointer accent-accent-orange ${!missionVisualEnabled ? 'opacity-20' : ''} ${isDark ? 'bg-white/10' : 'bg-black/5'}`}
                />
                <div className={`flex justify-between text-[9px] font-bold uppercase tracking-tighter ${isDark ? 'text-white/20' : 'text-[#6b5d56]/40'}`}>
                  <span>Subtle</span>
                  <span>{missionImageFreq} Imagery</span>
                  <span>Max</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={`flex flex-col sm:flex-row gap-4 mt-12 pt-10 border-t ${isDark ? 'border-white/5' : 'border-black/[0.03]'}`}>
          <button onClick={() => setIsMissionModalOpen(false)} className={`flex-1 py-5 text-[11px] font-black uppercase tracking-[0.2em] transition-colors text-center ${isDark ? 'text-white/20 hover:text-white' : 'text-[#6b5d56] hover:text-[#2c1810]'}`}>Discard</button>
          <button 
            onClick={handleUpdateMission} 
            className={`flex-[2] text-white rounded-3xl py-5 text-[11px] font-black uppercase tracking-[0.2em] shadow-2xl hover:scale-[1.02] active:scale-95 transition-all text-center ${isDark ? 'bg-[#2c1810] shadow-black/40' : 'bg-[#2c1810] shadow-[#2c1810]/20'}`}
          >
            Apply Protocol
          </button>
        </div>
      </motion.div>
      </div>
    </AnimatePresence>
  );
});

export default MissionModal;
