import { memo } from 'react';
import { Trash2, Activity } from 'lucide-react';

const ArchivesTable = memo(({ 
  history, 
  historyLoading, 
  activeTab, 
  setActiveTab, 
  setSelectedPost, 
  handleDeletePost, 
  isDark 
}) => {
  return (
    <section className="space-y-8 pt-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-8">
          <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-[#6b5d56]/60">Intelligence Archives</h3>
          <div className="flex items-center gap-1 p-1 bg-black/5 rounded-2xl w-full sm:w-auto">
            {['all', 'posted', 'failed'].map(tab => (
              <button 
                key={tab} 
                onClick={() => setActiveTab(tab)} 
                className={`px-6 py-2.5 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all flex-1 sm:flex-none ${activeTab === tab ? 'bg-white shadow-md text-[#2c1810]' : 'text-secondary/40 hover:text-secondary'}`}
              >
                {tab === 'posted' ? 'Live' : tab === 'failed' ? 'Interrupted' : 'All'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={`rounded-[28px] sm:rounded-[32px] border overflow-hidden ${isDark ? 'bg-white/5 border-white/5' : 'bg-white border-black/[0.03] shadow-soft'}`}>
        {/* DESKTOP TABLE */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left">
            <thead className={`border-b text-[10px] font-black uppercase tracking-[0.2em] ${isDark ? 'bg-white/5 border-white/5 text-white/40' : 'bg-[#f3f1ed]/50 border-black/5 text-[#6b5d56]/60'}`}>
              <tr>
                <th className="px-8 py-5">Status</th>
                <th className="px-8 py-5">Intelligence</th>
                <th className="px-8 py-5">Type</th>
                <th className="px-8 py-5">Timestamp</th>
                <th className="px-8 py-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-white/5' : 'divide-black/[0.03]'}`}>
              {historyLoading ? (
                Array(5).fill(0).map((_, i) => <tr key={i}><td colSpan={5} className="px-8 py-10 animate-pulse bg-black/[0.01]" /></tr>)
              ) : history.length > 0 ? history.map((post) => (
                <tr key={post._id} onClick={() => setSelectedPost(post)} className={`transition-all cursor-pointer group ${isDark ? 'hover:bg-white/5' : 'hover:bg-[#f3f1ed]/20'}`}>
                  <td className="px-8 py-6">
                    <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border shadow-sm ${
                      post.status === 'posted' ? (isDark ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-600 border-emerald-100') : 
                      post.status === 'failed' ? (isDark ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-rose-50 text-rose-600 border-rose-100') : 
                      (isDark ? 'bg-white/5 text-white/40 border-white/10' : 'bg-slate-50 text-slate-600 border-slate-100')
                    }`}>
                      {post.status}
                    </span>
                  </td>
                  <td className="px-8 py-6">
                    <p className={`text-xs font-bold line-clamp-1 max-w-sm ${isDark ? 'text-white/80' : 'text-[#2c1810]'}`}>
                      {typeof post.content === 'string' ? post.content : post.content[0]}
                    </p>
                  </td>
                  <td className={`px-8 py-6 text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-white/20' : 'text-[#6b5d56]/60'}`}>{post.type}</td>
                  <td className={`px-8 py-6 text-[10px] font-mono ${isDark ? 'text-white/10' : 'text-[#6b5d56]/40'}`}>{new Date(post.createdAt).toLocaleDateString()}</td>
                  <td className="px-8 py-6 text-right">
                    <button onClick={(e) => { e.stopPropagation(); handleDeletePost(post._id); }} className={`p-2 rounded-lg transition-all opacity-0 group-hover:opacity-100 ${isDark ? 'text-white/10 hover:text-rose-500 hover:bg-rose-500/10' : 'text-[#6b5d56]/20 hover:text-red-500 hover:bg-red-50'}`}><Trash2 size={14} /></button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={5} className="px-8 py-24 text-center opacity-20 flex flex-col items-center gap-4 justify-center">
                      <Activity size={40} className="mx-auto" />
                      <p className="text-[11px] font-black uppercase tracking-[0.2em]">No Neural Records Found</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* MOBILE STACKED CARDS */}
        <div className="lg:hidden divide-y divide-black/[0.03] dark:divide-white/5">
            {historyLoading ? (
              Array(3).fill(0).map((_, i) => <div key={i} className="p-6 animate-pulse bg-black/[0.01] h-32" />)
            ) : history.length > 0 ? history.map((post) => (
              <div key={post._id} onClick={() => setSelectedPost(post)} className={`p-6 space-y-4 transition-all ${isDark ? 'hover:bg-white/5' : 'hover:bg-[#f3f1ed]/10'}`}>
                <div className="flex justify-between items-center">
                  <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                    post.status === 'posted' ? (isDark ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-600 border-emerald-100') : 
                    post.status === 'failed' ? (isDark ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-rose-50 text-rose-600 border-rose-100') : 
                    (isDark ? 'bg-white/5 text-white/40 border-white/10' : 'bg-slate-50 text-slate-600 border-slate-100')
                  }`}>
                    {post.status}
                  </span>
                  <p className={`text-[10px] font-mono ${isDark ? 'text-white/10' : 'text-[#6b5d56]/40'}`}>{new Date(post.createdAt).toLocaleDateString()}</p>
                </div>
                <p className={`text-sm font-bold line-clamp-2 ${isDark ? 'text-white/80' : 'text-[#2c1810]'}`}>
                  "{typeof post.content === 'string' ? post.content : post.content[0]}"
                </p>
                <div className="flex justify-between items-center pt-2">
                  <span className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-white/20' : 'text-[#6b5d56]/60'}`}>{post.type}</span>
                  <button onClick={(e) => { e.stopPropagation(); handleDeletePost(post._id); }} className={`p-2 rounded-lg ${isDark ? 'text-white/10 hover:text-rose-500' : 'text-[#6b5d56]/20 hover:text-red-500'}`}><Trash2 size={14} /></button>
                </div>
              </div>
            )) : (
              <div className="py-16 text-center opacity-20">
                <p className="text-[11px] font-black uppercase tracking-[0.2em]">No records found</p>
              </div>
            )}
        </div>
      </div>
    </section>
  );
});

export default ArchivesTable;
