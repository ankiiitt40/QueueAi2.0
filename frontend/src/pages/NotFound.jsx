import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Compass, ArrowLeft } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
      <motion.div
        initial={{ rotate: -10, opacity: 0 }}
        animate={{ rotate: 0, opacity: 1 }}
        transition={{ duration: 0.5, type: 'spring' }}
        className="w-32 h-32 bg-primary/10 rounded-3xl flex items-center justify-center mb-10 border border-primary/20"
      >
        <Compass className="text-primary" size={60} />
      </motion.div>

      <h1 className="text-6xl font-black text-white mb-4 tracking-tighter">404</h1>
      <h2 className="text-2xl font-bold text-white mb-2">Lost in the Queue?</h2>
      <p className="text-secondary max-w-sm mb-12 text-lg">
        The page you are looking for has been archived, moved, or never existed in the first place.
      </p>

      <Link 
        to="/" 
        className="btn-primary flex items-center gap-3 px-8 py-4 shadow-xl shadow-primary/20 group"
      >
        <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
        Return to Dashboard
      </Link>

      <div className="mt-20 flex gap-8 opacity-40">
        <span className="text-xs font-mono text-secondary tracking-widest uppercase">System: Online</span>
        <span className="text-xs font-mono text-secondary tracking-widest uppercase">Node: Active</span>
      </div>
    </div>
  );
};

export default NotFound;
