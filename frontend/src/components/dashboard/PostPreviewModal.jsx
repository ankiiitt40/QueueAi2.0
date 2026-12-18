import { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';

const PostPreviewModal = memo(({ 
  selectedPost, 
  setSelectedPost, 
  handleDeployNow 
}) => {
  if (!selectedPost) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[160] flex items-center justify-center p-6 text-left">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelectedPost(null)} className="absolute inset-0 bg-black/60 backdrop-blur-xl" />
      <motion.div initial={{ scale: 0.95, opacity: 0, y: 30 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 30 }} className="relative bg-white rounded-[42px] max-w-lg w-full p-10 sm:p-14 shadow-2xl overflow-hidden">
          <div className="flex items-center gap-5 mb-10">
            <div className="w-12 h-12 rounded-2xl bg-[#2c1810] flex items-center justify-center text-white shadow-xl rotate-3"><Sparkles size={20} /></div>
            <div><h3 className="serif text-3xl font-medium">Neural Insight</h3><p className="text-[9px] font-black uppercase tracking-widest text-secondary/40 mt-1">Intelligence Preview</p></div>
          </div>
          <div className="p-8 bg-[#f3f1ed]/60 rounded-[32px] mb-10 border border-black/[0.02] shadow-inner relative">
            <div className="absolute top-4 right-6 text-[40px] serif text-black/5 italic pointer-events-none">"</div>
            <p className="serif text-xl leading-relaxed italic text-[#2c1810]">"{typeof selectedPost.content === 'string' ? selectedPost.content : selectedPost.content[0]}"</p>
            <div className="absolute bottom-4 left-6 text-[40px] serif text-black/5 italic pointer-events-none rotate-180">"</div>
          </div>
          {selectedPost.status === 'failed' && (
             <div className="p-4 bg-red-50 border border-red-100 rounded-2xl mb-8 space-y-2">
               <p className="text-[9px] font-bold text-red-500 uppercase tracking-widest">Failure Diagnostic</p>
               <p className="text-xs text-red-700 font-medium italic">"{selectedPost.errorMessage || selectedPost.failureReason || 'Neural Sync Lost'}"</p>
             </div>
          )}
          <div className="flex flex-col sm:flex-row gap-4">
            <button onClick={() => setSelectedPost(null)} className="flex-1 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-[#6b5d56] hover:bg-black/5 rounded-2xl transition-all">Dismiss</button>
            <button onClick={() => { handleDeployNow(selectedPost._id); setSelectedPost(null); }} className="flex-1 py-5 bg-[#2c1810] text-white rounded-[24px] text-[10px] font-black uppercase tracking-[0.2em] shadow-2xl hover:scale-[1.02] transition-all">Deploy to Link</button>
          </div>
      </motion.div>
      </div>
    </AnimatePresence>
  );
});

export default PostPreviewModal;
