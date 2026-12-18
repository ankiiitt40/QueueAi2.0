import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Globe, Zap, Save, Plus, X } from 'lucide-react';
import useAccountStore from '../store/useAccountStore';
import toast from 'react-hot-toast';

const SchedulerConfig = ({ account }) => {
  const { updateScheduling } = useAccountStore();
  const [loading, setLoading] = useState(false);
  
  const [config, setConfig] = useState({
    timezone: account?.settings?.timezone || 'UTC',
    schedulingMode: account?.settings?.schedulingMode || 'auto',
    preferredSlots: account?.settings?.preferredSlots || ['09:00', '13:00', '20:00']
  });

  const [newSlot, setNewSlot] = useState('');

  const handleSave = async () => {
    setLoading(true);
    const success = await updateScheduling(account._id, config);
    if (success) toast.success('Neural timeline synchronized');
    setLoading(false);
  };

  const addSlot = () => {
    if (!newSlot) return;
    if (config.preferredSlots.includes(newSlot)) return toast.error('Slot already exists');
    setConfig({ ...config, preferredSlots: [...config.preferredSlots, newSlot].sort() });
    setNewSlot('');
  };

  const removeSlot = (slot) => {
    setConfig({ ...config, preferredSlots: config.preferredSlots.filter(s => s !== slot) });
  };

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {/* Timezone Selection */}
        <div className="space-y-6">
          <label className="text-[11px] font-bold uppercase tracking-widest text-secondary/60 flex items-center gap-2">
            <Globe size={12} /> Target Timezone
          </label>
          <select 
            value={config.timezone}
            onChange={(e) => setConfig({ ...config, timezone: e.target.value })}
            className="w-full p-4 bg-sidebar/50 border border-black/5 rounded-2xl text-sm font-medium outline-none focus:border-accent-coffee/30"
          >
            <option value="UTC">UTC (Universal)</option>
            <option value="America/New_York">New York (EST)</option>
            <option value="Europe/London">London (GMT)</option>
            <option value="Asia/Kolkata">India (IST)</option>
            <option value="Asia/Tokyo">Tokyo (JST)</option>
            <option value="Australia/Sydney">Sydney (AEST)</option>
          </select>
        </div>

        {/* Mode Toggle */}
        <div className="space-y-6">
          <label className="text-[11px] font-bold uppercase tracking-widest text-secondary/60 flex items-center gap-2">
            <Zap size={12} /> Scheduling Mode
          </label>
          <div className="flex bg-sidebar/50 p-1.5 rounded-2xl border border-black/5">
            <button 
              onClick={() => setConfig({ ...config, schedulingMode: 'auto' })}
              className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all ${config.schedulingMode === 'auto' ? 'bg-white text-primary shadow-soft' : 'text-secondary'}`}
            >
              Auto (Peak)
            </button>
            <button 
              onClick={() => setConfig({ ...config, schedulingMode: 'manual' })}
              className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all ${config.schedulingMode === 'manual' ? 'bg-white text-primary shadow-soft' : 'text-secondary'}`}
            >
              Manual
            </button>
          </div>
        </div>
      </div>

      {/* Manual Slots */}
      <AnimatePresence>
        {config.schedulingMode === 'manual' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="space-y-6">
            <label className="text-[11px] font-bold uppercase tracking-widest text-secondary/60 flex items-center gap-2">
              <Clock size={12} /> Preferred Time Slots
            </label>
            <div className="flex flex-wrap gap-3">
              {config.preferredSlots.map(slot => (
                <div key={slot} className="flex items-center gap-2 px-4 py-2 bg-white border border-black/5 rounded-full text-xs font-bold text-primary shadow-sm">
                  {slot}
                  <button onClick={() => removeSlot(slot)} className="text-red-400 hover:text-red-600"><X size={12} /></button>
                </div>
              ))}
              <div className="flex items-center gap-2 pl-2 border border-dashed border-black/10 rounded-full">
                <input 
                  type="time" 
                  value={newSlot}
                  onChange={(e) => setNewSlot(e.target.value)}
                  className="bg-transparent text-xs font-bold outline-none"
                />
                <button onClick={addSlot} className="p-2 bg-primary text-white rounded-full"><Plus size={12} /></button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button 
        onClick={handleSave}
        disabled={loading}
        className="btn-dark w-full py-5 text-[11px] font-black uppercase tracking-[0.4em] flex items-center justify-center gap-4 shadow-xl shadow-primary/10"
      >
        {loading ? 'Synchronizing...' : <><Save size={16} /> Save Neural Timeline</>}
      </button>
    </div>
  );
};

export default SchedulerConfig;
