import { memo } from 'react';
import { motion } from 'framer-motion';

const StatCard = memo(({ label, value, icon, color, glow, onClick, isDark }) => {
  return (
    <motion.div 
      whileHover={{ y: -8, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="group relative cursor-pointer w-full max-w-full overflow-hidden"
    >
      <div className={`absolute -inset-[1px] rounded-[30px] sm:rounded-[40px] bg-gradient-to-br from-[#2c1810]/20 via-transparent to-[#2c1810]/5 opacity-40 group-hover:opacity-100 transition-opacity duration-500`} />
      
      <div className={`relative backdrop-blur-xl border rounded-[24px] sm:rounded-[28px] p-5 sm:p-7 shadow-xl transition-all duration-300 overflow-hidden min-h-[140px] sm:min-h-[160px] flex flex-col justify-between w-full ${isDark ? 'bg-white/5 border-white/5 shadow-black/20' : 'bg-[#fdfcfb]/80 border-white/60 shadow-black/5'}`}>
        <div className="flex justify-between items-center mb-4 sm:mb-6">
          <div className={`relative w-8 h-8 sm:w-10 sm:h-10 rounded-xl ${color} flex items-center justify-center text-white shadow-lg ${glow} border border-white/10 shrink-0`}>
            {icon}
          </div>
          <span className={`text-[9px] sm:text-[10px] font-black uppercase tracking-[0.2em] text-right truncate pl-2 ${isDark ? 'text-white/40' : 'text-[#2c1810]/40'}`}>{label}</span>
        </div>

        <div className="flex items-end justify-between relative z-10 w-full overflow-hidden">
          <h3 className={`serif font-medium leading-none tabular-nums tracking-tight truncate break-all ${isDark ? 'text-white' : 'text-[#2c1810]'}`} style={{ fontSize: 'clamp(2rem, 8vw, 3rem)' }}>
            {value}
          </h3>
          
          <div className="flex gap-1 mb-1 shrink-0">
            {[1, 2].map(i => (
              <div key={i} className={`h-1 w-2 rounded-full ${color} opacity-20`} />
            ))}
          </div>
        </div>

        <div className={`absolute bottom-0 left-0 right-0 h-1 w-full ${isDark ? 'bg-white/5' : 'bg-[#2c1810]/[0.03]'}`}>
          <motion.div 
            className={`h-full ${color}`}
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 1.5, ease: "easeOut" }}
          />
        </div>
      </div>
    </motion.div>
  );
});

export default StatCard;
