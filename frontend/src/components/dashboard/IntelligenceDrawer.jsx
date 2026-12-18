import { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Zap, Trash2 } from 'lucide-react';
import Countdown from './Countdown';

const IntelligenceDrawer = memo(({ 
  activeStatDetail, 
  setActiveStatDetail, 
  upcoming, 
  history, 
  accounts, 
  handleDeployNow, 
  handleDeletePost, 
  isDark 
}) => {
  return (
    <AnimatePresence>
      {activeStatDetail && (
        <div className="fixed inset-0 z-[150] flex justify-end items-end sm:items-stretch">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setActiveStatDetail(null)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <motion.div 
            initial={{ x: '100%', y: 0 }} 
            animate={{ x: 0, y: 0 }} 
            exit={{ x: '100%', y: '100%' }} 
            transition={{ type: 'spring', damping: 30, stiffness: 300 }} 
            className={`relative w-full sm:max-w-md shadow-2xl flex flex-col h-[92vh] sm:h-full rounded-t-[32px] sm:rounded-t-0 sm:rounded-l-[42px] overflow-hidden ${isDark ? 'bg-[#0f0f0f] border-t sm:border-t-0 sm:border-l border-white/5' : 'bg-white'}`}
          >
            <div className={`p-6 sm:p-8 border-b flex justify-between items-center ${isDark ? 'bg-white/5 border-white/5' : 'bg-[#f3f1ed]/50 border-black/5'}`}>
              <div>
                <h3 className={`serif text-2xl sm:text-3xl ${isDark ? 'text-white' : 'text-[#2c1810]'}`}>{activeStatDetail} Intelligence</h3>
                <p className={`text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] mt-1 ${isDark ? 'text-white/40' : 'text-[#6b5d56]/60'}`}>Operational Protocol</p>
              </div>
              <button onClick={() => setActiveStatDetail(null)} className={`p-2.5 sm:p-3 rounded-full transition-all active:scale-90 ${isDark ? 'hover:bg-white/10 text-white' : 'hover:bg-black/10 text-[#2c1810]'}`}><X size={20} /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6 scrollbar-hide">
              {activeStatDetail === 'Scheduled' && (
                upcoming.length > 0 ? upcoming.map((job, idx) => (
                  <div key={job._id || idx} className={`p-5 sm:p-6 rounded-[24px] sm:rounded-[28px] border space-y-4 transition-all ${isDark ? 'bg-white/5 border-white/5' : 'bg-[#f9f8f6] border-black/5 shadow-sm hover:shadow-md'}`}>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-accent-orange animate-pulse" />
                        <span className={`text-[10px] font-black tracking-widest ${isDark ? 'text-white/40' : 'text-secondary/40'}`}>@{job.accountId?.username}</span>
                      </div>
                      <span className="text-accent-orange text-[10px] font-black"><Countdown targetDate={job.scheduledAt} /></span>
                    </div>
                    <p className={`serif text-sm italic leading-relaxed ${isDark ? 'text-white/80' : 'text-[#2c1810]'}`}>"{typeof job.content === 'string' ? job.content : job.content[0]}"</p>
                    
                    <div className={`flex items-center gap-2 pt-3 border-t ${isDark ? 'border-white/5' : 'border-black/[0.03]'}`}>
                      <button onClick={() => handleDeployNow(job._id)} className="flex-1 py-3 bg-[#2c1810] text-white rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-2 active:scale-[0.98] transition-all"><Zap size={10} className="text-accent-orange fill-accent-orange" /> Deploy</button>
                      <button onClick={() => handleDeletePost(job._id)} className={`p-3 rounded-xl transition-all active:scale-90 ${isDark ? 'text-white/20 hover:text-red-500 hover:bg-white/5' : 'text-secondary/30 hover:text-red-500 hover:bg-red-50'}`}><Trash2 size={14} /></button>
                    </div>
                  </div>
                )) : <div className="py-20 text-center opacity-20 text-[10px] font-black uppercase tracking-widest">No upcoming missions</div>
              )}

              {activeStatDetail === 'Deployed' && (
                history.filter(p => p.status === 'posted').length > 0 ? history.filter(p => p.status === 'posted').map((post, idx) => (
                  <div key={post._id || idx} className={`p-5 rounded-[24px] border space-y-3 ${isDark ? 'bg-white/5 border-white/5' : 'bg-[#f9f8f6] border-black/5'}`}>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-emerald-500">LIVE FEED</span>
                      <span className={`text-[9px] font-mono ${isDark ? 'text-white/20' : 'text-secondary/40'}`}>{new Date(post.createdAt).toLocaleTimeString()}</span>
                    </div>
                    <p className={`text-sm italic ${isDark ? 'text-white/80' : 'text-[#2c1810]'}`}>"{typeof post.content === 'string' ? post.content : post.content[0]}"</p>
                  </div>
                )) : <div className="py-20 text-center opacity-20 text-[10px] font-black uppercase tracking-widest">Live feed empty</div>
              )}

              {activeStatDetail === 'Interrupted' && (
                history.filter(p => p.status === 'failed').length > 0 ? history.filter(p => p.status === 'failed').map((post, idx) => (
                  <div key={post._id || idx} className={`p-5 rounded-[24px] border space-y-3 ${isDark ? 'bg-rose-500/5 border-rose-500/20' : 'bg-red-50/30 border-red-100'}`}>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">Diagnostic Terminal</span>
                      <button onClick={() => handleDeployNow(post._id)} className={`text-[9px] font-black uppercase px-3 py-1.5 rounded-lg shadow-sm active:scale-95 transition-all ${isDark ? 'bg-white/10 text-white' : 'bg-white text-[#2c1810]'}`}>Retry</button>
                    </div>
                    <p className={`text-sm italic ${isDark ? 'text-red-400' : 'text-red-900/80'}`}>"{typeof post.content === 'string' ? post.content : post.content[0]}"</p>
                    <div className={`pt-2 border-t ${isDark ? 'border-white/5' : 'border-red-100/50'}`}>
                      <p className="text-[9px] font-bold text-red-500 uppercase">{post.failureReason || 'Neural Sync Lost'}</p>
                    </div>
                  </div>
                )) : <div className="py-20 text-center opacity-20 text-[10px] font-black uppercase tracking-widest">Health 100% nominal</div>
              )}

              {activeStatDetail === 'Fleet' && (
                accounts.map((acc, idx) => (
                  <div key={acc._id || idx} className={`p-5 rounded-[24px] border flex items-center justify-between mb-4 ${isDark ? 'bg-white/5 border-white/5' : 'bg-[#f9f8f6] border-black/5'}`}>
                    <div className="flex items-center gap-3">
                       <div className="w-10 h-10 rounded-xl bg-[#2c1810] overflow-hidden shadow-inner">
                         <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${acc.username}`} className="w-full h-full" alt="agent" />
                       </div>
                       <div className="min-w-0">
                         <p className={`text-sm font-black truncate ${isDark ? 'text-white' : 'text-[#2c1810]'}`}>@{acc.username}</p>
                         <p className={`text-[9px] font-bold uppercase tracking-widest truncate ${isDark ? 'text-white/20' : 'text-secondary/40'}`}>{acc.context?.niche || 'General Agent'}</p>
                       </div>
                    </div>
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981] shrink-0" />
                  </div>
                ))
              )}
            </div>
            <div className={`p-6 sm:p-8 border-t ${isDark ? 'bg-white/5 border-white/5' : 'bg-[#f9f8f6] border-black/5'}`}>
              <button onClick={() => setActiveStatDetail(null)} className="w-full py-4.5 bg-[#2c1810] text-white rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] shadow-xl active:scale-[0.98] transition-all">Close Terminal</button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
});

export default IntelligenceDrawer;
