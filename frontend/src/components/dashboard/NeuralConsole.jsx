import { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';

const NeuralConsole = memo(({ isNeuralActive, neuralLogs }) => {
  return (
    <AnimatePresence>
      {isNeuralActive && (
        <motion.div 
          initial={{ opacity: 0, y: 50, scale: 0.95 }} 
          animate={{ opacity: 1, y: 0, scale: 1 }} 
          exit={{ opacity: 0, y: 20, scale: 0.95 }} 
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[100] w-[calc(100%-2rem)] sm:w-80 bg-[#111] rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/10 overflow-hidden font-mono text-left pointer-events-auto"
        >
          <div className="p-3.5 bg-white/5 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-accent-orange animate-pulse" />
              <span className="text-[9px] font-bold uppercase tracking-widest text-white/60">Neural Uplink</span>
            </div>
            <Sparkles size={12} className="text-accent-orange" />
          </div>
          <div className="p-5 space-y-3.5 max-h-[30vh] sm:max-h-60 overflow-y-auto scrollbar-hide">
            {neuralLogs.length > 0 ? neuralLogs.map((log, idx) => (
              <div key={idx} className="space-y-1 group">
                <div className="flex justify-between items-center text-[7px] uppercase font-bold text-white/20 group-hover:text-white/40 transition-colors">
                  <span>{log.status}</span>
                  <span>{log.timestamp ? log.timestamp.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' }) : '...'}</span>
                </div>
                <p className="text-[10px] text-white/70 leading-relaxed break-words group-hover:text-white transition-colors">
                  <span className="text-accent-orange mr-1.5 opacity-50">»</span>{log.message}
                </p>
              </div>
            )) : (
              <div className="text-[9px] text-white/20 uppercase tracking-widest text-center py-4">Awaiting Signal...</div>
            )}
          </div>
          <div className="px-5 py-2.5 bg-white/5 flex items-center gap-3">
            <div className="flex-1 h-1 bg-white/10 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-accent-orange shadow-[0_0_8px_rgba(244,155,109,0.5)]" 
                animate={{ x: ["-100%", "100%"] }} 
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }} 
              />
            </div>
            <span className="text-[8px] font-bold text-white/30 uppercase tracking-tighter">Sync Active</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
});

export default NeuralConsole;
