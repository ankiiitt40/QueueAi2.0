import { memo } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Clock, Zap, Trash2 } from 'lucide-react';
import Countdown from './Countdown';

const TimelinePanel = memo(({ 
  upcoming, 
  setActiveStatDetail, 
  handleDeployNow, 
  handleDeletePost, 
  lockedAccounts = {},
  isDark 
}) => {
  return (
    <section className="lg:col-span-6 bg-[#f3f1ed]/50 rounded-[42px] p-6 sm:p-10 border border-black/[0.03] flex flex-col min-h-[450px] shadow-sm">
      <div className="flex items-center justify-between mb-10">
        <div>
          <p className="text-[11px] font-black text-[#2c1810]/40 uppercase tracking-[0.2em] mb-1">Upcoming Deployment Timeline</p>
          <div className="h-1 w-12 bg-[#8d5524]/20 rounded-full" />
        </div>
        {upcoming.length > 0 && (
          <button 
            onClick={() => setActiveStatDetail('Scheduled')}
            className="px-6 py-2 bg-white border border-black/5 rounded-full text-[10px] font-black uppercase text-[#2c1810] shadow-sm hover:shadow-xl transition-all flex items-center gap-2"
          >
            View All <ArrowRight size={14} />
          </button>
        )}
      </div>
      <div className="space-y-6 relative flex-1">
        {upcoming.length > 0 && <div className="absolute left-[26px] top-0 bottom-0 w-[1px] bg-gradient-to-b from-[#8d5524]/40 via-[#2c1810]/5 to-transparent" />}
        
        {upcoming.length > 0 ? upcoming.slice(0, 2).map((job, idx) => (
          <motion.div 
            key={job._id || idx} 
            initial={{ opacity: 0, x: 20 }} 
            animate={{ opacity: 1, x: 0 }} 
            transition={{ delay: idx * 0.1 }} 
            className="group relative pl-10 sm:pl-16"
          >
            <div className="absolute left-[14px] sm:left-[20px] top-6 w-3 h-3 rounded-full bg-white border-[3px] border-[#8d5524] z-10 shadow-sm" />
            <div className={`rounded-[24px] p-4 sm:p-5 shadow-soft border transition-all duration-500 flex items-stretch gap-3 sm:gap-4 ${isDark ? 'bg-white/5 border-white/5 hover:bg-white/10' : 'bg-white border-black/[0.02] hover:shadow-2xl'}`}>
              {/* CONTENT SIDE */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#2c1810] overflow-hidden shrink-0 shadow-md">
                      <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${job.accountId?.username}`} className="w-full h-full object-cover" alt="avatar" />
                    </div>
                    <p className={`text-[10px] font-black truncate max-w-[80px] sm:max-w-none ${isDark ? 'text-white' : 'text-[#2c1810]'}`}>@{job.accountId?.username || 'agent'}</p>
                  </div>
                  <div className="text-accent-orange bg-accent-orange/10 px-2 py-0.5 rounded-full text-[9px] font-black">
                    <Countdown targetDate={job.scheduledAt} />
                  </div>
                </div>
                <p className={`serif text-xs leading-relaxed italic line-clamp-3 ${isDark ? 'text-white/70' : 'text-[#2c1810]/90'}`}>
                  "{typeof job.content === 'string' ? job.content : job.content[0]}"
                </p>
              </div>

              {/* ACTION SIDE BAR */}
              <div className="flex flex-col gap-2 border-l border-black/[0.03] dark:border-white/5 pl-3 sm:pl-4 justify-center">
                <button 
                  onClick={() => handleDeployNow(job._id)}
                  disabled={lockedAccounts[job.accountId?._id]?.locked}
                  className={`w-9 h-9 sm:w-10 sm:h-10 bg-[#2c1810] text-white rounded-xl shadow-lg flex items-center justify-center transition-all group shrink-0 ${lockedAccounts[job.accountId?._id]?.locked ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:scale-110 active:scale-90'}`}
                >
                  <Zap size={14} className={`${lockedAccounts[job.accountId?._id]?.locked ? 'text-white/20' : 'text-accent-orange group-hover:fill-accent-orange'} transition-all`} />
                </button>
                <button 
                  onClick={() => handleDeletePost(job._id)}
                  className={`w-9 h-9 sm:w-10 sm:h-10 border rounded-xl flex items-center justify-center transition-all active:scale-90 shrink-0 ${isDark ? 'bg-white/5 border-white/5 text-white/20 hover:text-red-500' : 'bg-white border-black/5 text-secondary/30 hover:text-red-500 hover:bg-red-50'}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </motion.div>
        )) : (
          <div className="py-16 sm:py-24 text-center opacity-20 space-y-6 flex flex-col items-center justify-center flex-1">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-[1.5px] border-dashed border-[#2c1810] flex items-center justify-center animate-[spin_20s_linear_infinite]">
              <Clock size={28} className="text-[#2c1810]" />
            </div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em]">Silence in the Void</p>
          </div>
        )}
      </div>
    </section>
  );
});

export default TimelinePanel;
