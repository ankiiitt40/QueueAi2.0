import PublicationReview from '../components/PublicationReview';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Zap, Send, CheckCircle, Clock, Trash2, 
  MessageSquare, List, RefreshCw,
  Activity, Sparkles
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import useAccountStore from '../store/useAccountStore';
import toast from 'react-hot-toast';

const ContentAudit = () => {
  const [deployingId, setDeployingId] = useState(null);
  const { selectedAccountId } = useAccountStore();
  const [selectedPost, setSelectedPost] = useState(null);

  const { data: posts = [], isLoading: loading, refetch: fetchPosts } = useQuery({
    queryKey: ['postHistory', selectedAccountId, 'audit'],
    queryFn: async ({ signal }) => (await api.get('/posts', { params: { accountId: selectedAccountId || undefined }, signal })).data.posts,
    refetchInterval: 20000,
  });

  const handleDeploy = async (postId) => {
    setDeployingId(postId);
    try {
      const { data } = await api.post(`/posts/${postId}/deploy`);
      toast.success('Queue: ' + data.queueState);
      fetchPosts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Deployment failed');
    } finally {
      setDeployingId(null);
    }
  };

  return (
    <div className="p-10 max-w-6xl w-full mx-auto space-y-10">
      {/* --- NEURAL PREVIEW MODAL --- */}
      <AnimatePresence>
        {selectedPost && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedPost(null)}
              className="absolute inset-0 bg-accent-coffee/40 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className="p-8 border-b border-black/5 flex justify-between items-center bg-sidebar/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-accent-coffee flex items-center justify-center text-white">
                    <Zap size={20} />
                  </div>
                  <div>
                    <h3 className="serif text-xl">Neural Preview</h3>
                    <p className="text-[9px] font-bold uppercase tracking-widest text-secondary/60">ID: {selectedPost._id.substring(0, 12)}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedPost(null)} className="p-2 hover:bg-black/5 rounded-full transition-colors">
                  <Trash2 size={20} className="text-secondary/40" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-10 space-y-8">
                {/* TWITTER STYLE CONTENT */}
                <div className="space-y-6">
                  {Array.isArray(selectedPost.content) ? (
                    selectedPost.content.map((tweet, idx) => (
                      <div key={idx} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 rounded-full bg-sidebar border border-black/5 flex-shrink-0 overflow-hidden">
                            <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedAccountId}`} alt="avatar" />
                          </div>
                          {idx < selectedPost.content.length - 1 && <div className="w-0.5 flex-1 bg-black/5 my-1" />}
                        </div>
                        <div className="pt-1">
                          <p className="text-sm font-bold text-primary">Neural Agent <span className="font-medium text-secondary/40">@{selectedPost.accountId?.username || 'agent'} · {idx + 1}</span></p>
                          <p className="text-base text-primary leading-relaxed mt-1 font-medium italic">"{tweet}"</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex gap-4">
                      <div className="w-10 h-10 rounded-full bg-sidebar border border-black/5 flex-shrink-0 overflow-hidden">
                        <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedAccountId}`} alt="avatar" />
                      </div>
                      <div className="pt-1">
                        <p className="text-sm font-bold text-primary">Neural Agent <span className="font-medium text-secondary/40">@{selectedPost.accountId?.username || 'agent'}</span></p>
                        <p className="text-xl serif text-primary leading-relaxed mt-2 italic">"{selectedPost.content}"</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* META DATA */}
                <div className="grid grid-cols-2 gap-4 pt-8 border-t border-black/5">
                  <div className="p-4 bg-sidebar/30 rounded-2xl border border-black/5">
                    <p className="text-[9px] font-bold text-secondary/40 uppercase tracking-widest mb-1">Status</p>
                    <p className={`text-xs font-black uppercase ${selectedPost.status === 'failed' ? 'text-red-500' : 'text-[#4a3728]'}`}>{selectedPost.status}</p>
                  </div>
                  <div className="p-4 bg-sidebar/30 rounded-2xl border border-black/5">
                    <p className="text-[9px] font-bold text-secondary/40 uppercase tracking-widest mb-1">Timestamp</p>
                    <p className="text-xs font-black text-[#4a3728] uppercase">{new Date(selectedPost.createdAt).toLocaleString()}</p>
                  </div>
                </div>

                {selectedPost.status === 'failed' && (selectedPost.failureReason || selectedPost.errorMessage) && (
                  <div className="p-6 bg-red-50 border border-red-100 rounded-2xl space-y-2">
                    <p className="text-[9px] font-bold text-red-400 uppercase tracking-widest">Failure Diagnostics</p>
                    <p className="text-xs font-medium text-red-700 leading-relaxed italic">
                      "{selectedPost.failureReason || selectedPost.errorMessage}"
                    </p>
                  </div>
                )}
              </div>

              <div className="p-8 bg-sidebar/10 border-t border-black/5 flex gap-4">
                <button 
                  onClick={() => setSelectedPost(null)}
                  className="flex-1 py-4 rounded-2xl border border-black/5 text-[11px] font-bold uppercase tracking-widest hover:bg-black/5 transition-all"
                >
                  Close Preview
                </button>
                {selectedPost.status === 'scheduled' && (
                  <button 
                    onClick={() => { handleDeploy(selectedPost._id); setSelectedPost(null); }}
                    className="flex-1 py-4 btn-dark text-[11px] flex items-center justify-center gap-2"
                  >
                    <Send size={16} /> Deploy Now
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <div className="flex justify-between items-end">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary/60 mb-2">Neural Registry</p>
          <h2 className="serif text-5xl font-medium">Core Audit</h2>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={fetchPosts} 
            className="btn-pill flex items-center gap-2"
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Sync Audit
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {[1,2,3,4].map(i => <div key={i} className="h-64 kin-card animate-pulse bg-sidebar/50" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <AnimatePresence>
            {posts.map((post) => (
              <motion.div 
                key={post._id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => setSelectedPost(post)}
                className={`kin-card p-10 flex flex-col justify-between relative overflow-hidden cursor-pointer hover:border-accent-coffee/20 transition-all active:scale-[0.98] group`}
              >
                <div className="space-y-6">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${post.type === 'thread' ? 'bg-accent-blue/10 text-accent-blue' : 'bg-accent-orange/10 text-accent-orange'}`}>
                        {post.type === 'thread' ? <List size={16} /> : <MessageSquare size={16} />}
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-secondary/60">{post.type} Intelligence</span>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${post.status === 'posted' ? 'bg-accent-green/10 text-accent-coffee border-accent-green/20' : 'bg-accent-orange/10 text-accent-orange border-accent-orange/20'}`}>
                      {post.status.replace('_', ' ')}
                    </div>
                  </div>

                  <div className="bg-sidebar/30 p-8 rounded-2xl border border-black/5 min-h-[160px] flex flex-col justify-center">
                    {post.type === 'thread' && Array.isArray(post.content) ? (
                      <div className="space-y-4">
                        {post.content.slice(0, 2).map((t, idx) => (
                          <p key={idx} className="text-sm text-primary/80 italic leading-relaxed border-b border-black/5 pb-3 last:border-0">"{t}"</p>
                        ))}
                        {post.content.length > 2 && <p className="text-[9px] font-bold text-secondary/40 text-center uppercase tracking-widest pt-2">+{post.content.length - 2} more fragments</p>}
                      </div>
                    ) : (
                      <p className="serif text-xl leading-relaxed italic text-primary">"{typeof post.content === 'string' ? post.content : post.content[0]}"</p>
                    )}
                  </div>
                  
                  {post.topic && (
                    <div className="flex items-center gap-2 text-[10px] font-bold text-secondary/40 uppercase tracking-widest">
                      <Sparkles size={10} className="text-accent-coffee" /> Topic: {post.topic}
                    </div>
                  )}
                </div>

                <div className="mt-8 pt-8 border-t border-black/5 flex justify-between items-center">
                  <div className="flex items-center gap-2 text-secondary/40 text-[10px] font-bold uppercase tracking-widest">
                    <Clock size={12} /> {new Date(post.createdAt).toLocaleTimeString()}
                  </div>
                  
                  {['manual','unknown_outcome'].includes(post.status) && <PublicationReview post={post} refresh={fetchPosts} />}
                  {post.status === 'scheduled' && (
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleDeploy(post._id); }}
                      disabled={deployingId === post._id}
                      className="btn-dark py-2.5 px-6 text-[11px] flex items-center gap-2"
                    >
                      {deployingId === post._id ? <RefreshCw size={14} className="animate-spin" /> : <><Send size={14} /> Deploy Now</>}
                    </button>
                  )}
                  {post.status === 'posted' && (
                    <div className="flex items-center gap-2 text-accent-green text-[10px] font-black uppercase tracking-widest">
                      <CheckCircle size={14} /> Neural Link Active
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {posts.length === 0 && !loading && (
        <div className="py-40 flex flex-col items-center justify-center space-y-8 text-center">
          <div className="w-24 h-24 rounded-full bg-sidebar flex items-center justify-center text-secondary/20">
            <Activity size={48} />
          </div>
          <div className="space-y-2">
            <h3 className="serif text-3xl">Zero Intelligence Detected</h3>
            <p className="text-secondary text-sm font-medium">Wait for the next autonomous cycle or check your source uplink.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContentAudit;
